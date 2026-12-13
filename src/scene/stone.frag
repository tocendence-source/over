uniform sampler2D uBasalt;
uniform vec3 uLight;
uniform float uEnergy;
uniform mat3 normalMatrix;
varying vec3 vWorld, vPoint, vNormal;
const vec3 gold = vec3(1.,.847,.01);
float sat(float x){return clamp(x,0.,1.);}

// Triplanar mapping keeps the fault lines continuous around joints and poles.
vec4 rock(vec3 p, vec3 n){
  vec3 w = pow(abs(n),vec3(6.));
  w /= dot(w,vec3(1.));
  vec3 x = texture2D(uBasalt,p.zy).rgb;
  vec3 y = texture2D(uBasalt,p.xz).rgb;
  vec3 z = texture2D(uBasalt,p.xy).rgb;
  vec3 bump = vec3(0.,x.g-.5,x.r-.5)*w.x +
              vec3(y.r-.5,0.,y.g-.5)*w.y +
              vec3(z.r-.5,z.g-.5,0.)*w.z;
  return vec4(bump, dot(vec3(x.b,y.b,z.b),w));
}

void main(){
  vec3 n = normalize(vNormal);
  #ifdef HAND
    vec3 p = vPoint * .92;
  #else
    vec3 p = vPoint * .66;
  #endif
  vec4 s = rock(p,n);
  vec4 detail = rock(p*3.17+.41,n);
  vec3 grain = texture2D(uBasalt, (p.xy+p.z*.71)*4.94, -2.).rgb;
  vec3 N = normalize(normalMatrix*n);
  vec3 B = normalize(normalMatrix * (n + (grain-.5)*.36 + (s.xyz + .59*detail.xyz)*2.55));
  vec3 V = vec3(0.,0.,1.);
  vec3 L = uLight - vWorld;
  float d = length(L);
  L = normalize(L);
  float edge = 1. - sat(N.z);
  float veins = s.w+.24*detail.w;
  float rough = .22 + grain.r*.54+1.15*length(s.xyz)+.58*length(detail.xyz);
  float spot = .065/(.013+d*d);
  #ifdef HAND
    // Key light at the touch point, cool reflection below, narrow gold edges.
    float key = sat(dot(N,L)*.72+.28);
    float diffuse = sat(dot(B,L)) * key;
    float specular = pow(sat(dot(B,normalize(L+V))),17.)*key;
    float fill = sat(dot(B, normalize(vec3(.65,.9,.43))));
    float rim = pow(edge,3.) * (.28+key);
    float hot = min(spot,2.)*(1.+uEnergy);
    vec3 c = vec3(.017+.29*fill*fill*fill)*rough + vec3(.48)*specular;
    c += gold*(.33*diffuse*rough+.062*key+.34*specular)*(.59+hot);
    c += gold*(rim*1.24+pow(veins,3.)*(.55+uEnergy*3.));
    c += vec3(1.,.93,.55)*hot*(.17*diffuse*rough+.57*rim);
    c *= 1.-smoothstep(.5,1.36,-vPoint.y);
  #else
    vec3 sun = normalize(vec3(-.81,-.55,-.25));
    float light = sat(dot(N,sun)+.12);
    float diff = sat(dot(B,sun));
    float rim = pow(edge,4.)*light;
    float fissures = pow(veins,3.65)*(2.65+uEnergy*6.)*(.32+light+spot);
    float reflection = pow(sat(dot(B,normalize(vec3(.3,.89,.25)))),7.);
    vec3 c = vec3(.002+reflection*.1+.015*rough*rough);
    c += gold*(diff*diff*light*1.17*rough + fissures + rim*1.7);
    c += vec3(1.,.98,.48)*(pow(edge,16.)*light*1.25+spot*(diff*.28+.051));
    c += gold*uEnergy*(.07*light+rim+.015);
  #endif
  gl_FragColor = vec4(c,1.);
}
