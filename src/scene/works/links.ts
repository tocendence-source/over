import * as T from "three";
import type { ArtState } from "./gallery";
import surface from "./links.frag?raw";

// Two capsule-shaped loops in perpendicular planes share the same long axis.
class LinkPath extends T.Curve<T.Vector3> {
  constructor() {
    super();
  }
  getPoint(t: number, target = new T.Vector3()) {
    const r = 0.337,
      half = 0.19,
      arc = Math.PI * r;
    const d = t * (2 * arc + 4 * half);
    if (d < 2 * half) return target.set(-half + d, r, 0);
    if (d < 2 * half + arc) {
      const a = (d - 2 * half) / r;
      return target.set(half + r * Math.sin(a), r * Math.cos(a), 0);
    }
    if (d < 4 * half + arc) return target.set(3 * half + arc - d, -r, 0);
    const a = (d - 4 * half - arc) / r;
    return target.set(-half - r * Math.sin(a), -r * Math.cos(a), 0);
  }
}

export function chain(scene: T.Scene, state: ArtState) {
  const group = new T.Group();
  const geometry = new T.TubeGeometry(new LinkPath(), 164, 0.151, 56, true);
  const links = [-1, 1].map((side) => {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: { ...state, side: { value: side } },
        vertexShader: `
        varying vec3 n, p, local;
        varying vec2 coord;
        void main(){
          n=normalMatrix*normal;
          local=position;
          coord=uv;
          p=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
        fragmentShader: surface,
      }),
    );
    mesh.position.x = side * 0.36;
    mesh.rotation.x = (side * Math.PI) / 4;
    group.add(mesh);
    return mesh;
  });
  scene.add(group);
  return (spin: number) => {
    const { x, y } = state.uMouse.value;
    const tilt = state.uTilt.value;
    group.position.set(tilt.x * 0.034, tilt.y * 0.024, 0);
    const time = state.uTime.value;
    const power = state.uPower.value;
    group.rotation.set(
      0.13 - y * 0.48 - tilt.y * 0.24,
      0.07 + x * 0.59 + spin - 0.62 * Math.exp(-4 * time) + tilt.x * 0.32,
      -0.82 + x * 0.12 + tilt.x * 0.05,
      "ZXY",
    );
    group.scale.setScalar(0.99 - 0.06 * power);
    const twist = power * 0.26 * Math.sin(4 * time);
    links[0].rotation.x = -Math.PI / 4 + twist;
    links[1].rotation.x = Math.PI / 4 + twist;
  };
}
