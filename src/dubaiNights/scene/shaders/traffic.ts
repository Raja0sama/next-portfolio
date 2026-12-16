export const avenueTrafficVertexShader = `
uniform float t;
attribute float sp,k;
varying float vK;
void main(){
 vec3 p=position;
 p.z=-mod(p.z+t*sp,520.)+90.;
 vK=k;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

export const avenueTrafficFragmentShader = `
varying float vK;
void main(){
 gl_FragColor=vec4(mix(vec3(1.,.93,.8),vec3(1.,.25,.15),vK)*1.3,1.);
}`;

export const crossTrafficVertexShader = `
uniform float t;
attribute float sp,k;
varying float vK;
void main(){
 vec3 p=position;
 p.x=mod(p.x+t*sp,420.)-210.;
 vK=k;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

export const crossTrafficFragmentShader = `
varying float vK;
void main(){
 gl_FragColor=vec4(mix(vec3(1.,.93,.8),vec3(1.,.25,.15),vK)*1.1,1.);
}`;
