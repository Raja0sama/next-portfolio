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
uniform float t,build,fogD,mat,lit;
uniform vec3 fogC;
varying vec3 vW;
varying float vD;
void main(){
 vec2 q=vW.xz;
 float r=length(q-vec2(0.,-120.));
 float front=build*420.;
 vec2 gq=abs(fract(q/6.)-.5);
 float line=1.-smoothstep(.0,.04,min(gq.x,gq.y));
 vec3 c=mix(vec3(.004,.008,.018),vec3(.03,.033,.045),mat);
 float rdA=step(abs(q.x),10.)*step(-175.,q.y);
 float rdB=step(abs(q.y+150.),11.)*step(-10.,q.x);
 float road=max(rdA,rdB);
 c=mix(c,c*.6+vec3(.01),road*mat);
 float dashA=rdA*step(abs(q.x),.15)*step(.5,fract(q.y/6.));
 float dashB=rdB*step(abs(q.y+150.),.15)*step(.5,fract(q.x/6.));
 float edge=rdA*step(9.6,abs(q.x))+rdB*step(10.6,abs(q.y+150.));
 c+=vec3(.9,.9,.8)*(dashA+dashB)*.35*mat+vec3(.6,.7,.9)*edge*.2*mat;
 c+=vec3(.45,.75,1.)*line*.28*step(r,front)*(1.-mat*.75);
 c+=vec3(1.,.75,.3)*exp(-abs(r-front)*.06)*(1.-smoothstep(.9,1.,build))*1.4;
 c+=vec3(.5,.65,1.)*line*.025*mat*(1.-road);
 float m1=mod(q.y+8.,20.);m1=min(m1,20.-m1);
 float m2=mod(q.y-2.,20.);m2=min(m2,20.-m2);
 float inA=step(-140.,q.y)*step(q.y,4.);
 float pl=exp(-(pow(q.x+7.9,2.)+m1*m1)*.06)+exp(-(pow(q.x-7.9,2.)+m2*m2)*.06);
 pl*=inA;
 float n1=mod(q.x-14.,16.);n1=min(n1,16.-n1);
 float n2=mod(q.x-22.,16.);n2=min(n2,16.-n2);
 float inB=step(10.,q.x)*step(q.x,130.);
 pl+=(exp(-(pow(q.y+158.9,2.)+n1*n1)*.06)+exp(-(pow(q.y+141.1,2.)+n2*n2)*.06))*inB;
 c+=vec3(.7,.78,1.)*pl*.35*lit;
 float fg=1.-exp(-fogD*fogD*vD*vD);
 gl_FragColor=vec4(mix(c,fogC,clamp(fg,0.,1.)),1.);
}`;
