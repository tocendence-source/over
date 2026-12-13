import * as T from "three";
import type { ArtState } from "./gallery";
import { chain } from "./links";
import { mask } from "./mask";
import surface from "./surface.frag?raw";
import particleShader from "./embers.vert?raw";

export function buildWork(scene: T.Scene, id: string, state: ArtState) {
  if (id === "over-adapter") return chain(scene, state);
  const defines = id === "cislog" ? { MASK: 1 } : id === "shkolodrive" ? { EYE: 1 } : { PRINT: 1 };
  const material = new T.ShaderMaterial({
    uniforms: state,
    defines,
    vertexShader: `
      varying vec2 coord;
      varying vec3 world;
      varying float wall;
      void main(){
        coord = uv;
        wall = 1.-abs(normal.z);
        world=(modelMatrix * vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: surface,
  });
  const animate = id === "cislog" ? mask(scene, material, state) : null;
  if (!animate) scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  const particles = new T.BufferGeometry();
  const seed = T.MathUtils.seededRandom;
  seed(386);
  particles.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 5200 }, () => seed()),
      3,
    ),
  );
  const dust = new T.Points(
    particles,
    new T.ShaderMaterial({
      defines,
      uniforms: state,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: particleShader,
      fragmentShader: `
      varying float lum;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.8,.08,lum*(1.-smoothstep(.05,.5,d)));
      }`,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  return () => animate?.();
}
