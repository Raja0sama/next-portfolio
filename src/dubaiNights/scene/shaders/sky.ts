export const skyVertexShader = `
varying vec3 vP;
void main(){
 vP=normalize(position);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const skyFragmentShader = `
uniform float t,alt,mat,dusk,dawn;
varying vec3 vP;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n3(p);p*=2.07;a*=.5;}return v;}
void main(){
 vec3 d=normalize(vP);
 float y=d.y;
 vec3 c=mix(vec3(.10,.11,.19),vec3(.035,.045,.09),smoothstep(-.02,.18,y));
 c=mix(c,vec3(.006,.009,.022),smoothstep(.15,.7,y));
 c+=vec3(.16,.13,.2)*exp(-max(y,0.)*18.)*.8;
 c=mix(c,vec3(.03,.03,.05),smoothstep(0.,-.15,y));
 float band=exp(-pow(dot(d,normalize(vec3(.5,.6,-.6))),2.)*7.);
 float mw=fbm(d*5.+3.)*band;
 c+=vec3(.35,.4,.6)*pow(mw,2.)*.35*smoothstep(.05,.4,y);
 vec2 q=d.xz/(max(y,0.)+.1);
 float cl=fbm(vec3(q*1.2+vec2(t*.004,0.),t*.008));
 float cm=smoothstep(.55,.8,cl)*smoothstep(-.01,.08,y)*(1.-smoothstep(.35,.7,y));
 c=mix(c,vec3(.12,.12,.17)+vec3(.12,.08,.1)*(1.-smoothstep(0.,.2,y)),cm*.55);
 vec2 hd=normalize(d.xz+vec2(0.,1e-4));
 float west=pow(max(-hd.y,0.),3.);
 float east=pow(max(hd.y,0.),3.);
 float low=exp(-abs(y)*11.);
 float wide=exp(-abs(y)*4.5);
 c=mix(c,vec3(.1,.055,.13),dusk*.5*(1.-smoothstep(0.,.7,y)));
 c+=(vec3(1.,.4,.15)*low*.34+vec3(.6,.14,.28)*wide*.12)*west*dusk;
 c=mix(c,vec3(.06,.085,.16),dawn*.55*(1.-smoothstep(0.,.8,y)));
 c+=(vec3(1.,.58,.3)*low*.4+vec3(.8,.36,.4)*wide*.13)*east*dawn;
 float night=1.-.75*max(dusk,dawn);
 vec3 g=floor(d*320.);
 float st=step(.9955,h(g))*smoothstep(.04,.35,y)*(1.-cm)*night;
 vec3 g2=floor(d*900.);
 float st2=step(.998,h(g2))*smoothstep(.1,.5,y);
 c+=vec3(.85,.9,1.)*(st*(.5+.5*sin(t*2.+h(g)*40.))+st2*.45);
 vec3 dark=vec3(.004,.007,.016);
 vec3 fin=mix(dark+st*.6,c,mat);
 gl_FragColor=vec4(fin,1.);
}`;

export const planetVertexShader = `
varying vec3 vN;
varying vec3 vO;
void main(){
 vN=normalize(normalMatrix*normal);
 vO=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const planetFragmentShader = `
uniform float t,mat;
varying vec3 vN;
varying vec3 vO;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 float m=n3(vO*.05)*.6+n3(vO*.13)*.3+n3(vO*.4)*.1;
 vec3 c=mix(vec3(.78,.8,.9),vec3(.98,.95,.9),m);
 float rim=pow(1.-abs(vN.z),2.);
 c+=vec3(.6,.7,1.)*rim*.5;
 gl_FragColor=vec4(c*(.75+.35*m),mat);
}`;

export const cloudVertexShader = `
uniform float t;
attribute float r;
varying float vR;
void main(){
 vec3 p=position;
 p.x+=sin(t*.05+r*20.)*20.;
 vR=r;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp(9000./-mv.z,0.,900.);
 gl_Position=projectionMatrix*mv;
}`;

export const cloudFragmentShader = `
varying float vR;
void main(){
 float d=length(gl_PointCoord-.5);
 float a=smoothstep(.5,.0,d)*.12;
 gl_FragColor=vec4(mix(vec3(.2,.22,.3),vec3(.28,.24,.32),vR),a);
}`;

export const moteVertexShader = `
uniform float t;
uniform vec3 cam;
attribute float c;
varying float vC;
void main(){
 vec3 p=position;
 p.y=mod(p.y+t*(1.5+c*3.),60.)+cam.y-30.;
 p.x+=sin(t*.5+c*20.)*1.5;
 p.x=cam.x+mod(p.x-cam.x+45.,90.)-45.;
 p.z=cam.z+mod(p.z-cam.z+45.,90.)-45.;
 vC=c;
 vec4 mv=viewMatrix*vec4(p,1.);
 gl_PointSize=min(14.,90./-mv.z);
 gl_Position=projectionMatrix*mv;
}`;

export const moteFragmentShader = `
varying float vC;
void main(){
 float a=smoothstep(.5,0.,length(gl_PointCoord-.5));
 vec3 c=mix(vec3(.6,.7,1.),vec3(.9,.95,1.),vC)*.5;
 gl_FragColor=vec4(c*a,a*.8);
}`;
