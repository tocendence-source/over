import {
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  ShaderMaterial,
  type IUniform,
} from "three";

// One draw call for the tumbling fragments. Each fragment keeps its own
// inclination, orbital velocity and spin as the ring moves through the light.
export function debris(uniforms: Record<string, IUniform>) {
  const stone = new IcosahedronGeometry(1);
  const points = stone.getAttribute("position");
  const vertices = [],
    orbits = [];
  const random = MathUtils.seededRandom;
  random(41);
  for (let i = 0; i < 136; i++) {
    const radius = 0.7 + random() * 0.57;
    const height = (random() - 0.5) * 1.28;
    const angle = random() * Math.PI * 2;
    const size = 0.002 + 0.037 * random() ** 6;
    const velocity = 0.047 + random() * 0.113;
    for (let j = 0; j < points.count; j++) {
      const x = points.getX(j),
        y = points.getY(j),
        z = points.getZ(j);
      const scale = size * (1 + 0.25 * Math.sin(75 * x + 56 * y + 31 * z + i));
      vertices.push(x * scale, y * scale * 0.47, z * scale * 0.67);
      orbits.push(angle, radius, height, velocity);
    }
  }
  stone.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("orbit", new Float32BufferAttribute(orbits, 4));
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: `
      attribute vec4 orbit;
      uniform float uTime, uEnergy;
      varying vec3 point;
      mat2 spin(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
      void main() {
        float a = orbit.x + orbit.w*uTime;
        vec3 p = position;
        p.xy *= spin(orbit.x - a*4.);
        p.xz *= spin(a*3.);
        p += vec3(cos(a)*orbit.y,orbit.z,sin(a)*orbit.y)*(1.+.16*uEnergy);
        point = (modelMatrix * vec4(p,1.)).xyz;
        gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
      fragmentShader: `
      varying vec3 point;
      uniform vec3 uLight;
      void main(){
        vec3 N = normalize(cross(dFdx(point),dFdy(point)));
        float brightness = max(dot(N,normalize(uLight-point)),0.);
        float spec = pow(brightness,7.);
        gl_FragColor = vec4(vec3(.02+.09*brightness)+vec3(1.,.83,.07)*spec,1.);
      }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
