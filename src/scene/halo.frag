varying vec2 vUv;
uniform float uEnergy, uTime;
uniform vec2 uOffset;
void main(){
  vec2 p = (vUv-.5)*3.8;
  vec3 gold = vec3(1.,.78,.025);
  #ifdef FLARE
    float r = length(p);
    float a = atan(p.y,p.x);
    float rays = pow(abs(sin(a*6.+.31+uTime*.16)),22.);
    rays += pow(abs(sin(a*10.+uTime*.22)),32.)*.5;
    rays += pow(abs(sin(a*21.-uTime*.09)),8.)*.32;
    float star = exp(-abs(p.y*45.+p.x*5.))*exp(-abs(p.x)*2.75);
    float core = (.043+rays*.033)/(.013+r*r*3.6);
    vec3 c = gold*(star+.48*exp(-r*3.)+core) + vec3(1.,.98,.78)*exp(-r*14.)*2.;
    c *= (.89+.09*sin(uTime*3.)+uEnergy*.85)*(1.-smoothstep(1.,1.88,r));
  #else
    float rim = max(0.,length(p)-1.);
    float shade = max(0.,dot(normalize(p),normalize(uOffset))+.08);
    vec3 c = gold * (shade+.008) * (.94*exp(-rim*82.)+.33*exp(-rim*16.)+.06*exp(-rim*5.));
    c *= 1.+uEnergy*.8;
  #endif
  gl_FragColor = vec4(c,1.);
}
