export const wallArtVertexShader = `
varying vec2 vU;
void main(){
 vU=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const wallArtFragmentShader = `
uniform float t;
varying vec2 vU;
void main(){
 vec2 u=vU;
 vec3 c;
 float hz=.42;
 if(u.y>hz){
  float y=(u.y-hz)/(1.-hz);
  c=mix(vec3(1.,.42,.28),vec3(.14,.04,.3),y);
  float d=length((u-vec2(.5,.62))*vec2(1.7,1.));
  float sun=smoothstep(.2,.19,d);
  if(u.y<.62)sun*=step(.35,fract(u.y*30.-t*.5));
  c=mix(c,mix(vec3(1.,.3,.5),vec3(1.,.85,.3),(u.y-.42)*2.5),sun);
  float m=hz+.07*abs(sin(u.x*9.+1.))*(.6+.4*sin(u.x*23.+t*.05));
  c=mix(c,vec3(.08,.02,.15),step(u.y,m));
 }
 else{
  float y=(hz-u.y)/hz;
  float z=1./(y+.04);
  float gx=abs(fract((u.x-.5)*z*1.5)-.5);
  float gz=abs(fract(z*.4+t*.9)-.5);
  float g=max(step(.46,gx),step(.44,gz));
  c=vec3(.05,0.,.1)+vec3(1.,.2,.8)*g*smoothstep(0.,.12,y)+vec3(.5,.1,.4)*(1.-smoothstep(0.,.08,y));
 }
 c*=.82+.18*sin(u.y*420.);
 c*=.94+.06*sin(t*31.);
 vec2 q=u-.5;
 c*=1.-dot(q,q)*1.2;
 gl_FragColor=vec4(c,1.);
}`;
