uniform sampler2D uArt;
uniform vec2 uMouse, uTilt;
uniform float uTime, uPhase, uPower, uWidth, uHover;
varying float lum;
void main(){
  float seed=position.z;
  vec2 uv=position.xy;
  #ifdef EYE
    uv.y=.71+(uv.x-.44)*.21+(uv.y-.5)*.14;
  #endif
  vec3 stone=texture2D(uArt,uv).rgb;
  float source=smoothstep(.21,.83,stone.r-stone.b);
  vec2 p=uv*2.-1.;
  float age=fract(seed+uTime*(.33+.35*position.x));
  float a=seed*93.+p.x*57.;
  vec3 v=vec3(cos(a),sin(a),.5-.4*sin(a*3.));
  float lit=uPower;
  #ifdef PRINT
    float front=fract(uPhase*.77)*1.95-.135;
    float d=length((p-uMouse*.64-uTilt*.48)*vec2(1.,.84));
    lit*=exp(-abs(d-front+.14)*5.);
    v.xy*=.28;
  #endif
  #ifdef EYE
    v.xy=vec2(.55+v.x*.41,.17+v.y*.65);
    lit*=.73;
  #endif
  #ifdef MASK
    v.xy=normalize(p+.01)*.44+.56*v.xy;
  #endif
  vec3 pt=vec3(p,.35)+v*age*lit;
  pt.xy+=uMouse*pt.z*age*.08;
  lum=source*lit*(1.-age)*1.65;
  #ifdef EYE
    vec2 q=pt.xy-vec2(-.126,.445);
    q.y-=q.x*.197;
    lum*=smoothstep(.16,.33,length(q*vec2(.57,1.)));
  #endif
  gl_PointSize=max(1., uWidth/500.*(1.+2.2*seed*seed)*(.5+lum));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
}
