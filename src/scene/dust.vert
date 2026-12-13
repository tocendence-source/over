attribute float size;
uniform float uTime, uEnergy, uWidth;
varying float intensity;
void main(){
  float a = position.x+uTime*(.09+size*.042);
  float r = position.y + uEnergy * (.11+.07*sin(position.x*35.));
  vec3 p = vec3(r*cos(a),position.z*(1.+3.*uEnergy),r*sin(a));
  intensity = (.68+.32*sin(a*13.+uTime)) * (.73+.28*sin(a));
  gl_PointSize = max(1.,size*(1.3+.38*sin(a))*uWidth/800.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
}
