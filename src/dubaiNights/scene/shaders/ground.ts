import { growthChunk } from "./growth";

export const groundVertexShader = `
varying vec3 vW;
varying float vD;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 vW=w.xyz;
 vec4 mv=viewMatrix*w;
 vD=-mv.z;
 gl_Position=projectionMatrix*mv;
}`;

export const groundFragmentShader = `
uniform float t,build,fogD,mat,lit,dusk,rain;
uniform vec3 fogC;
varying vec3 vW;
varying float vD;
${growthChunk}
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// The lit windows of a street wall, for the wet road to mirror. p is (along the street, height).
vec3 winLight(vec2 p,float s){
 float b=floor(p.x/9.);
 float gap=step(.12,hh(vec2(b,s)));
 vec2 c2=vec2(p.x/2.2,p.y/3.2);
 vec2 cell=floor(c2);
 vec2 f=fract(c2);
 float wm=step(.15,f.x)*step(f.x,.85)*step(.2,f.y)*step(f.y,.8);
 float r=hh(cell+s+b);
 float top=step(p.y,24.+hh(vec2(b,s+3.))*80.)*step(0.,p.y);
 vec3 wl=r<.86?vec3(1.,.82,.58):vec3(.75,.88,1.);
 return wl*wm*step(.58,r)*gap*top;
}
void main(){
 vec2 q=vW.xz;
 float m=grown(q);
 float r=length(q-vec2(0.,-120.));
 float front=build*420.;
 vec2 gq=abs(fract(q/6.)-.5);
 float line=1.-smoothstep(.0,.04,min(gq.x,gq.y));
 vec3 c=mix(vec3(.004,.008,.018),vec3(.03,.033,.045),m);
 float rdA=step(abs(q.x),10.)*step(-175.,q.y);
 float rdB=step(abs(q.y+150.),11.)*step(-10.,q.x);
 float road=max(rdA,rdB);
 c=mix(c,c*.6+vec3(.01),road*m);
 float dashA=rdA*step(abs(q.x),.15)*step(.5,fract(q.y/6.));
 float dashB=rdB*step(abs(q.y+150.),.15)*step(.5,fract(q.x/6.));
 float edge=rdA*step(9.6,abs(q.x))+rdB*step(10.6,abs(q.y+150.));
 c+=vec3(.9,.9,.8)*(dashA+dashB)*.35*m+vec3(.6,.7,.9)*edge*.2*m;
 c+=vec3(.45,.75,1.)*line*.28*step(r,front)*(1.-m*.75)*mix(1.,.5,mat);
 c+=vec3(1.,.75,.3)*exp(-abs(r-front)*.06)*(1.-smoothstep(.9,1.,build))*1.4;
 c+=vec3(.5,.65,1.)*line*.025*m*(1.-road);
 float m1=mod(q.y+8.,20.);m1=min(m1,20.-m1);
 float m2=mod(q.y-2.,20.);m2=min(m2,20.-m2);
 float inA=step(-140.,q.y)*step(q.y,4.);
 float pl=exp(-(pow(q.x+7.9,2.)+m1*m1)*.06)+exp(-(pow(q.x-7.9,2.)+m2*m2)*.06);
 pl*=inA;
 float n1=mod(q.x-14.,16.);n1=min(n1,16.-n1);
 float n2=mod(q.x-22.,16.);n2=min(n2,16.-n2);
 float inB=step(10.,q.x)*step(q.x,130.);
 pl+=(exp(-(pow(q.y+158.9,2.)+n1*n1)*.06)+exp(-(pow(q.y+141.1,2.)+n2*n2)*.06))*inB;
 c+=vec3(.7,.78,1.)*pl*.35*lit*m;
 vec3 V=normalize(vW-cameraPosition);
 vec2 rc=floor(q*vec2(3.,.7));
 vec2 rip=vec2(hh(rc),hh(rc+7.3))-.5;
 vec3 N=normalize(vec3(rip.x*.05,1.,rip.y*.05));
 vec3 R=reflect(V,N);
 float F=pow(1.-max(dot(-V,N),0.),3.);
 vec3 wet=vec3(0.);
 if(rdA>0.&&abs(R.x)>.001){
  float tH=(sign(R.x)*13.5-q.x)/R.x;
  vec3 hp=vW+R*tH;
  wet=winLight(vec2(hp.z,hp.y),sign(R.x)*17.)*grown(hp.xz)*step(0.,tH);
 }else if(rdB>0.&&abs(R.z)>.001){
  float tH=(sign(R.z)*14.5-(q.y+150.))/R.z;
  vec3 hp=vW+R*tH;
  wet=winLight(vec2(hp.x,hp.y),sign(R.z)*23.)*grown(hp.xz)*step(0.,tH);
 }
 c+=wet*lit*m*(.12+.88*F)*.75*(1.+1.3*rain);
 c+=vec3(1.,.42,.16)*dusk*road*m*F*pow(max(-R.z,0.),10.)*.4;
 c+=vec3(.35,.45,.7)*road*m*F*.05;
 float fg=1.-exp(-fogD*fogD*vD*vD);
 gl_FragColor=vec4(mix(c,fogC,clamp(fg,0.,1.)),1.);
}`;
