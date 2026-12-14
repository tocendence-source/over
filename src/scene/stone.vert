varying vec3 vWorld, vPoint, vNormal;
#ifdef HAND
  attribute vec3 extended, extendedNormal;
  attribute vec4 sculpt;
  varying vec3 vSculpt;
  uniform float uReach;
#else
  uniform sampler2D uRelief;
  varying vec2 vUv;
#endif

void main(){
  vec3 p = position;
  vec3 n = normal;
  #ifdef HAND
    p = mix(p, extended, uReach);
    n = normalize(mix(n, extendedNormal, uReach));
    vSculpt = vec3(mix(sculpt.x, sculpt.y, uReach), sculpt.zw);
  #else
    vUv = uv;
    // A lower mip keeps silhouette displacement stable between adjacent triangles.
    p += n * (textureLod(uRelief,uv,2.).r-.48) * .026;
  #endif
  vNormal = n;
  vPoint = position;
  vWorld = (modelMatrix * vec4(p, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
