import * as T from "three";
import type { ArtState } from "./gallery";

// Polylines follow the gold seams of the 627px mask. Each shared edge is
// walked in opposite directions on the two castings that meet there.
const brow = [344, 54, 353, 81, 359, 91, 379, 108, 389, 132];
const bridge = [
  389, 132, 373, 143, 364, 158, 343, 165, 322, 185, 307, 175, 286, 174, 262, 205, 240, 235, 226, 254, 204,
  272, 200, 305, 215, 327,
];
const temple = [389, 132, 419, 141, 444, 151, 478, 159, 498, 146];
const eye = [322, 185, 326, 213, 331, 240, 346, 261, 366, 277, 386, 296];
const cheek = [386, 296, 371, 344, 341, 361, 321, 365, 289, 422];
const mouth = [215, 327, 245, 340, 267, 374, 282, 415, 289, 422];
const jaw = [289, 422, 266, 425, 244, 437, 218, 446, 204, 492, 183, 508, 178, 547];
const chin = [289, 422, 298, 454, 309, 501];
const ear = [386, 296, 418, 307, 449, 301, 471, 300, 488, 269, 513, 253];
const lower = [371, 344, 382, 367, 388, 401, 394, 439];
function reverse(points: number[]) {
  const result = [];
  for (let i = points.length - 2; i >= 0; i -= 2) result.push(points[i], points[i + 1]);
  return result;
}
const regions = [
  [
    344,
    54,
    338,
    34,
    291,
    28,
    253,
    33,
    214,
    55,
    171,
    113,
    144,
    165,
    99,
    212,
    80,
    282,
    85,
    371,
    102,
    445,
    133,
    514,
    178,
    547,
    ...reverse(jaw).slice(2),
    ...reverse(mouth).slice(2),
    ...reverse(bridge).slice(2),
    ...reverse(brow).slice(2),
  ],
  [...brow, ...temple.slice(2), 509, 128, 438, 63, 350, 40],
  [
    ...temple,
    515,
    142,
    541,
    193,
    530,
    230,
    513,
    253,
    ...reverse(ear).slice(2),
    ...reverse(eye).slice(2),
    ...reverse(bridge.slice(0, 10)).slice(2),
  ],
  [...bridge.slice(8), ...mouth.slice(2), ...reverse(cheek).slice(2), ...reverse(eye).slice(2)],
  [...ear, 521, 253, 476, 349, 469, 380, 436, 423, 394, 439, ...reverse(lower).slice(2)],
  [...lower, 384, 458, 350, 485, 309, 501, ...reverse(chin).slice(2), ...reverse(cheek).slice(2, -2)],
  [...jaw, 219, 552, 278, 531, 314, 510, 309, 501, ...reverse(chin).slice(2)],
  // The detached flecks around the face.
  [94, 109, 119, 75, 151, 100, 108, 167, 82, 156],
  [42, 247, 76, 230, 88, 257, 45, 284],
  [507, 334, 555, 313, 538, 371, 506, 369],
  [411, 471, 496, 415, 482, 514, 411, 492],
  [325, 561, 375, 537, 362, 582, 325, 584],
];
function cast(outline: number[]) {
  const points: T.Vector2[] = [];
  for (let i = 0; i < outline.length; i += 2) {
    points.push(new T.Vector2(outline[i] / 313.5 - 1, 1 - outline[i + 1] / 313.5));
  }
  const pivot = new T.Box2().setFromPoints(points).getCenter(new T.Vector2());
  const mesh = new T.ExtrudeGeometry(new T.Shape(points), { depth: 0.061, bevelEnabled: false });
  const { position, uv } = mesh.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    uv.setXY(i, 0.5 + x * 0.5, 0.5 + y * 0.5);
    position.setXYZ(i, x - pivot.x, y - pivot.y, position.getZ(i));
  }
  return { mesh, pivot };
}

export function mask(scene: T.Scene, material: T.ShaderMaterial, state: ArtState) {
  const group = new T.Group();
  scene.add(group);
  const parts = regions.map((outline, i) => {
    const { mesh, pivot } = cast(outline);
    const piece = new T.Mesh(mesh, material);
    const axis = new T.Vector3(pivot.x, pivot.y, Math.sin(i * 43) * 0.24).normalize();
    group.add(piece);
    return { piece, pivot, axis };
  });
  return () => {
    const pointer = state.uMouse.value;
    const tilt = state.uTilt.value;
    group.position.set(tilt.x * 0.022, tilt.y * 0.018, 0);
    group.rotation.set(-tilt.y * 0.16, tilt.x * 0.19, tilt.x * 0.03, "ZXY");
    const tiltSplit = 0.16 * T.MathUtils.smoothstep(tilt.length(), 0.06, 0.95);
    const power = state.uPower.value;
    const time = state.uTime.value;
    parts.forEach(({ piece, pivot, axis }, i) => {
      const distance = pivot.distanceTo(pointer);
      const proximity = state.uHover.value * Math.exp(-distance * distance * 4);
      const split =
        0.18 * Math.exp(-time * 4) + 0.07 * proximity + tiltSplit + power * (0.72 + 0.15 * Math.sin(i * 47 + time * 2));
      const travel = split * (i > 6 ? 0.21 : 0.16);
      piece.position.set(pivot.x + axis.x * travel, pivot.y + axis.y * travel, axis.z * split * 0.56);
      piece.rotation.set(
        split * (pointer.y * 0.32 + axis.y * 0.45),
        split * (pointer.x * 0.33 - axis.x * 0.48),
        Math.sin(i * 79) * split * 0.17,
      );
    });
  };
}
