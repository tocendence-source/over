varying vec3 vWorld, vPoint, vNormal;
#ifdef HAND
  attribute vec3 extended, extendedNormal;
  uniform float uReach;
#endif

void main(){
  vec3 p = position;
  vec3 n = normal;
  #ifdef HAND
    p = mix(p, extended, uReach);
    n = normalize(mix(n, extendedNormal, uReach));
  #endif
  vNormal = n;
  vPoint = position;
  vWorld = (modelMatrix * vec4(p, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
