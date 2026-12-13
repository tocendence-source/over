uniform sampler2D uArt;
uniform vec2 uMouse, uTilt;
uniform float uPower, uHover, uTime, uPhase;
varying vec2 coord;
varying vec3 world;
varying float wall;
const vec3 gold=vec3(1.,.81,.014);
const vec3 hot=vec3(1.,.97,.66);

float hash(float n) { return fract(sin(n)*43758.54); }
float band(float d,float w) { return 1.-smoothstep(0.,w,abs(d)); }

#ifdef EYE
// An engraved aperture sits on the diagonal of the yellow brush stroke.
vec3 eye(vec3 c,vec2 p) {
  vec2 q=p-vec2(-.126,.445);
  q=mat2(.981,-.193,.193,.981)*q;
  float opened=max(uPower,.74*smoothstep(.035,.43,length(uTilt)));
  float aperture=opened*(1.-.1*cos(uTime*3.));
  float arch=max(0.,1.-pow(abs(q.x)/.408,1.78));
  float lid=abs(q.y)-.163*aperture*arch;
  float cut=1.-smoothstep(.0,.018,lid);
  float extent=1.-smoothstep(.355,.433,abs(q.x));
  vec2 focus=clamp(uMouse-p,vec2(-1.),vec2(1.));
  vec2 gaze=clamp(focus*vec2(.072,.046)+uTilt*vec2(.095,.050),vec2(-.118,-.064),vec2(.118,.064));
  vec2 iris=q-gaze;
  float r=length(iris), a=atan(iris.y,iris.x);
  float rays=hash(floor((a+3.142)*78.));
  rays*=.55+.45*sin(r*97.+a*7.+sin(a*40.)*3.);
  float pupil=.052+.008*sin(uTime*3.);
  float radial=smoothstep(pupil,pupil+.013,r)*(1.-smoothstep(.11,.15,r));
  float ring=band(r-.135,.007)+band(r-pupil,.006);
  vec3 inner=vec3(.014)+gold*((.23+1.16*rays)*radial+ring);
  inner+=hot*(1.-smoothstep(.008,.021,length(iris-vec2(-.034,.043))));
  inner+=vec3(.65)*band(length(iris-vec2(-.064,.028)),.008);
  inner+=gold*.28*exp(-abs(lid)*29.);
  c=mix(c,inner,cut*extent*opened);
  c+=extent*opened*(gold*(.82*band(lid,.014)+.18*band(lid-.031,.005))+hot*band(lid,.005));
  return c;
}
#endif
void main(){
  vec2 artCoord=coord;
  #if defined(EYE) || defined(PRINT)
    // Overscan only as far as the tilt moves the art, to avoid exposed edges.
    vec2 travel=uTilt*vec2(.033,.024);
    artCoord=(coord-.5)*(1.-2.*abs(travel))+.5-travel;
  #endif
  vec3 c=texture2D(uArt,artCoord).rgb;
  vec2 p=artCoord*2.-1.;
  float grain=clamp(c.r-c.b,0.,1.);
  float proximity=length(uMouse-world.xy);
  c*=1.+uHover*.54*exp(-proximity*4.);
  #ifdef PRINT
    float d=length((p-uMouse*.64-uTilt*.48)*vec2(1.,.84));
    c+=gold*grain*.23*smoothstep(.035,.45,length(uTilt))*exp(-length(p-uTilt*.68)*2.7);
    float wave=fract(uPhase*.77);
    float path=d-wave*1.95+.135;
    float track=exp(-abs(path)*10.);
    float crest=band(path,.043);
    c+=uPower*(hot*(crest*.75+track*1.32)*grain+gold*(track*.19*(1.-smoothstep(.77,1.,length(p)))+grain*.25));
    c+=gold*uPower*exp(-abs(path+.19)*40.)*.6*grain;
  #endif
  #ifdef EYE
    c+=gold*grain*(.3*uHover+uPower*.22)*exp(-abs(p.x-uMouse.x)*6.);
    c=eye(c,p);
  #endif
  #ifdef MASK
    if(c.r<.026 && c.g<.026)discard;
    float heat=uPower*(.83+.17*sin(uTime*5.))+uHover*exp(-proximity*3.);
    heat+=.17*smoothstep(.04,.55,length(uTilt))*exp(-length(world.xy-uTilt*.64)*1.8);
    if(wall>.5){
      c=mix(c*.18, gold, heat*.6)*smoothstep(.12,.65,c.r);
    }else{
      c+=grain*heat*(hot*.8+gold*.31);
      c+=gold*heat*.28*smoothstep(.18,.75,c.r);
    }
  #endif
  gl_FragColor=vec4(c,1.);
}
