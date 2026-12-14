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

#ifdef HAND
  varying vec3 vSculpt;
#else
  uniform sampler2D uRelief;
  varying vec2 vUv;

  // Recover slopes in metres along longitude and latitude from the height atlas.
  vec3 terrain(vec3 n){
    vec2 texel = 1./vec2(2048.,1024.);
    float east = texture2D(uRelief,vUv+vec2(texel.x,0.)).r - texture2D(uRelief,vUv-vec2(texel.x,0.)).r;
    float north = texture2D(uRelief,vUv+vec2(0.,texel.y)).r - texture2D(uRelief,vUv-vec2(0.,texel.y)).r;
    vec3 tangent = vec3(n.z,0.,-n.x)/max(.001,length(n.xz));
    return n-7.7*(east*tangent/max(.19,length(n.xz))+north*cross(n,tangent));
  }
#endif

void main(){
  vec3 n = normalize(vNormal);
  #ifdef HAND
    vec3 p = vPoint * .92;
  #else
    vec3 p = vPoint * .66;
  #endif
  vec4 s = rock(p,n);
  vec4 detail = rock(p*3.17+.41,n);
  vec3 grain = texture2D(uBasalt, (p.xy+p.z*.71)*4.94, -1.).rgb;
  vec3 N = normalize(normalMatrix*n);
  vec3 V = vec3(0.,0.,1.);
  vec3 L = uLight - vWorld;
  float d = length(L);
  L = normalize(L);
  float edge = 1. - sat(N.z);
  float veins = s.w+.20*detail.w;
  float spot = .065/(.013+d*d);
  vec3 grit = (grain-.5)*.19 + (s.xyz + .69*detail.xyz);
  vec3 sky = vec3(.70,.79,.97);
  vec3 whiteGold = vec3(1.,.925,.68);
  #ifdef HAND
    float ao = pow(vSculpt.x,1.85)*(1.-vSculpt.z*.51);
    float nail = smoothstep(.19,.9,vSculpt.y);
    vec3 B = normalize(normalMatrix*(n+grit*mix(1.09,.17,nail)));
    float key = sat(dot(N,L)*.72+.28);
    float diffuse = sat(dot(B,L))*key;
    float spec = pow(sat(dot(B,normalize(L+V))),mix(23.,55.,nail))*key;
    vec3 fill = normalize(vec3(.70,.37,.68));
    float reflected = pow(sat(dot(B,normalize(fill+V))),21.);
    float rim = pow(edge,3.) * (.2+key);
    float hot = min(spot,1.9)*(1.+uEnergy*.65);
    float albedo = .61+grain.r*.52+.17*nail;
    vec3 c = vec3(.024) + sky*(.22*pow(sat(dot(B,fill)),2.)+.23*reflected);
    c *= albedo;
    c += whiteGold*(.49*diffuse*albedo+.053*key+.79*spec)*(.55+hot);
    c += gold*(rim*1.1+.32*diffuse+.046*key);
    c += whiteGold*hot*(.20*diffuse+.54*rim);
    // A broad, low bounce reveals the knuckles under the extended index.
    float bounce = sat(dot(B,normalize(vec3(-.39,-.21,.91))));
    float glaze = pow(sat(dot(B,normalize(vec3(-.35,.53,.88)))),9.);
    c += vec3(.81,.78,.69)*(.148*bounce*bounce*albedo+.11*glaze);
    c += whiteGold*nail*(.096+.32*glaze+.055*edge);
    c *= ao;
    c += gold*pow(veins,3.35)*(.40+uEnergy*1.69)*(.35+.65*ao)*(1.-nail);
    c *= 1.-smoothstep(.48,1.22,-vPoint.y);
  #else
    vec3 sun = normalize(vec3(-.91,.31,-.40));
    vec3 B = normalize(normalMatrix*(terrain(n)+grit*1.19));
    float elevation = texture2D(uRelief,vUv).r;
    float albedo = (.25+smoothstep(.21,.69,elevation)*.69)*(.75+grain.r*.48);
    float key = sat(dot(N,sun)+.17);
    float facing = sat(dot(B,sun));
    float rim = pow(edge,3.7);
    float reflected = sat(dot(B,normalize(vec3(.65,.85,-.36))));
    float touch = sat(dot(B,L)*.84+.16);
    float fissures = pow(veins,3.52)*(1.6+uEnergy*4.9)*(.41+key+spot);
    vec3 c = sky*(.012+.29*reflected*reflected+.072*rim)*albedo;
    c += whiteGold*(facing*.77+.033)*smoothstep(0.,.55,key)*albedo;
    c += gold*(facing*key*.52+fissures+rim*(key+sat(dot(N,L)))*1.42);
    c += gold*spot*(.14+touch*albedo*.72)*(1.+uEnergy);
    c += vec3(1.,.98,.48)*pow(edge,14.)*key*1.32;
    c += gold*uEnergy*(.08*key+rim+.012);
  #endif
  gl_FragColor = vec4(c,1.);
}
