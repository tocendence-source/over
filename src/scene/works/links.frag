varying vec3 n, p, local;
varying vec2 coord;
uniform sampler2D uArt;
uniform float side, uTime, uPower, uHover;
uniform vec2 uMouse, uTilt;

void main(){
  vec2 tile = coord * vec2(2.,1.);
  vec3 field = texture2D(uArt,tile).rgb;
  vec3 grit = texture2D(uArt,tile*4.).rgb;
  vec3 N = normalize(n);
  vec3 B = normalize(N + (field-.5)*.57 + (grit-.5)*.23);
  vec3 light = normalize(vec3(-.55, .86,.42) + vec3(uMouse*.54+uTilt*.23,0.));
  float key=max(dot(light,B),0.);
  float spec=pow(max(dot(B,normalize(light+vec3(0.,0.,1.))),0.),15.);
  float rim=pow(1.-max(N.z,0.),3.);
  float gloss=pow(max(dot(B,normalize(vec3(.77,.83,.4))),0.),8.);
  float fleck=clamp(1.12-2.35*length(grit.rg-.5),.32,1.);
  float shadow=.31+.69*smoothstep(.02,.58,length(p.xy)+p.z*.7);
  float veins=pow(field.b,3.);
  float bands=abs(fract(coord.x-uTime*.67*side)-.5);
  float pulse= uPower*exp(-bands*26.);
  vec3 gold=vec3(1.,.81,.02);
  vec3 rock=vec3(.024+.22*key*key+.28*gloss+.31*spec)*fleck;
  rock+=gold*(veins*(.42+key*3.)+pow(key,5.)*.53+rim*(.08+key));
  vec3 metal=gold*(.29+.93*key+.46*gloss)*(.78+fleck*.24);
  metal+=vec3(1.,.97,.71)*(.48*spec+rim*.21);
  metal*=1.-.87*smoothstep(.22,.68,field.b+grit.b*.28);
  vec3 c=side>0.?metal:rock;
  c=c*shadow+gold*rim*(.13+.56*key);
  c+=vec3(1.,.89,.29)*pulse*(1.6+veins*5.);
  c+=gold*uPower*(rim*.59+veins*1.7);
  gl_FragColor=vec4(c,1.);
}
