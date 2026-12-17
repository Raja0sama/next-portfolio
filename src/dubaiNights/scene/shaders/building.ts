import { growthChunk } from "./growth";

interface BuildingShaderSource {
  origin: string;
  height: string;
  distanceFromOrigin: string;
  worldMatrix: string;
  normalMatrix: string;
  id: string;
}

const INSTANCED: BuildingShaderSource = {
  origin: "instanceMatrix[3].xz",
  height: "length(instanceMatrix[1].xyz)",
  distanceFromOrigin: "length(instanceMatrix[3].xz-vec2(0.,-120.))",
  worldMatrix: "modelMatrix*instanceMatrix",
  normalMatrix: "mat3(modelMatrix*instanceMatrix)",
  id: "instanceMatrix[3].x*1.37+instanceMatrix[3].z*.71",
};

const SINGLE: BuildingShaderSource = {
  origin: "modelMatrix[3].xz",
  height: "60.",
  distanceFromOrigin: "200.",
  worldMatrix: "modelMatrix",
  normalMatrix: "mat3(modelMatrix)",
  id: "3.7",
};

export function buildingVertexShader(instanced: boolean): string {
  const src = instanced ? INSTANCED : SINGLE;
  return `
varying vec3 vW;varying vec3 vN;varying float vD;varying float vId;varying vec3 vL;varying float vH;varying float vG;varying float vM;
uniform float build,mat;
${growthChunk}
void main(){
 vM=grown(${src.origin});
 vL=position;
 vH=${src.height};
 vec3 ps=position;
 float dd=${src.distanceFromOrigin}/260.;
 float g=clamp((build*1.45-dd)*2.2,0.,1.);
 g=g*g*(3.-2.*g);
 ps.y*=max(g,.002);
 vG=g;
 vec4 w=${src.worldMatrix}*vec4(ps,1.);
 vW=w.xyz;
 vN=normalize(${src.normalMatrix}*normal);
 vId=${src.id};
 vec4 mv=viewMatrix*w;
 vD=-mv.z;
 gl_Position=projectionMatrix*mv;
}`;
}

export const buildingFragmentShader = `
uniform float t,mat,lit,dusk,dawn;uniform vec3 fogC;uniform float fogD;
varying vec3 vW;varying vec3 vN;varying float vD;varying float vId;varying vec3 vL;varying float vH;varying float vG;varying float vM;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 bool side=abs(vN.y)<.5;
 float u=abs(vN.x)>.5?vW.z:vW.x;
 float ex=side?step(.94,(abs(vN.x)>.5?abs(vL.z):abs(vL.x))*2.):max(step(.94,abs(vL.x)*2.),step(.94,abs(vL.z)*2.));
 float fl=side?(1.-step(.05,fract(vW.y/4.))):0.;
 float mu=side?(1.-step(.04,fract(u/3.5))):0.;
 float wire=max(ex,max(fl*.55,mu*.3));
 float H=vM*300.-20.;
 float bh=h(vec2(vId,3.1));
 vec3 col;
 if(vW.y>H){
  if(wire<.01)discard;
  col=vec3(.55,.8,1.)*wire*(.5+.6*vG)*mix(1.,.38,mat)+vec3(1.,.8,.45)*smoothstep(.97,1.,vL.y)*(1.-vG)*3.;
  col+=vec3(.75,.9,1.)*exp(-abs(vW.y-H)*.25)*wire*3.;
 }
 else{
  vec3 sunD=normalize(vec3(.45,.8,.35));
  vec3 stone=mix(vec3(.17,.18,.22),vec3(.26,.27,.31),h(vec2(vId,9.)));
  vec3 glass=mix(vec3(.035,.045,.07),vec3(.06,.065,.09),h(vec2(vId,5.)));
  float isG=step(.45,bh);
  vec3 base=mix(stone,glass,isG);
  float dif=max(dot(vN,sunD),0.);
  float amb=.28+.25*max(vN.y,0.);
  col=base*(amb+dif*vec3(.55,.65,.95)*.7)+base*vec3(.25,.18,.2)*(1.-smoothstep(0.,40.,vW.y))*.6;
  col+=base*vec3(1.,.5,.26)*max(dot(vN,normalize(vec3(0.,.2,-1.))),0.)*dusk*1.6;
  col+=base*vec3(1.,.72,.5)*max(dot(vN,normalize(vec3(0.,.25,1.))),0.)*dawn*2.2;
  col*=1.+dawn*.5;
  if(side){
   vec2 c=vec2(u/2.2,vW.y/3.2);
   vec2 cell=floor(c);
   vec2 f=fract(c);
   float wm=step(.15,f.x)*step(f.x,.85)*step(.2,f.y)*step(f.y,.8);
   float r=h(cell+vId);
   vec3 refl=mix(vec3(.16,.14,.22),vec3(.03,.04,.08),smoothstep(0.,180.,vW.y));
   float fres=pow(1.-abs(dot(vN,normalize(cameraPosition-vW))),2.);
   col=mix(col,refl*(.35+.6*fres),wm*mix(.25,.85,isG));
   vec3 wl=r<.86?vec3(1.,.82,.58):vec3(.75,.88,1.);
   col+=wl*wm*step(.58,r)*lit*smoothstep(.75,1.,vM)*(1.-.4*dawn)*(.8+.2*sin(t*.5+r*30.))*(r>.985?step(.5,fract(t*.3+r*7.)):1.)*1.15;
  }
  col+=vec3(.6,.75,1.)*ex*.06;
  col+=vec3(.7,.85,1.)*exp(-abs(vW.y-H)*.3)*2.5*step(vM,.999);
 }
 float fg=1.-exp(-fogD*fogD*vD*vD);
 gl_FragColor=vec4(mix(col,fogC,clamp(fg,0.,1.)),1.);
}`;

export const rooftopBeaconVertexShader = `
uniform float t,mat;
${growthChunk}
varying float vB;
void main(){
 vB=step(.55,fract(t*.6+position.x*.13))*step(.9,grown(position.xz));
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_PointSize=min(18.,1400./-mv.z);
 gl_Position=projectionMatrix*mv;
}`;

export const rooftopBeaconFragmentShader = `
uniform float lit;
varying float vB;
void main(){
 float a=smoothstep(.5,0.,length(gl_PointCoord-.5))*vB*lit;
 gl_FragColor=vec4(vec3(1.,.15,.1)*a*1.6,a);
}`;

export const lampGlowVertexShader = `
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_PointSize=min(160.,2600./-mv.z);
 gl_Position=projectionMatrix*mv;
}`;

export const lampGlowFragmentShader = `
uniform float lit;
void main(){
 float d=length(gl_PointCoord-.5);
 float a=(smoothstep(.5,0.,d)*.25+smoothstep(.08,0.,d))*lit;
 gl_FragColor=vec4(vec3(.85,.9,1.)*a,a);
}`;
