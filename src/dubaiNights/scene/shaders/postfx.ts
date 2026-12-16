export const fxVertexShader = `
varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`;

// g: glitch, rv: rave, wp: warp (radial blur while flying fast at altitude)
export const fxFragmentShader = `
uniform sampler2D tDiffuse;
uniform float t,g,rv,wp;
uniform vec2 res;
varying vec2 vUv;
vec3 hue(vec3 c,float a){const vec3 k=vec3(.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec2 uv=vUv;
 vec2 d=uv-.5;
 float ca=.0006+length(d)*.002+g*.004;
 vec3 c=vec3(texture2D(tDiffuse,uv+d*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d*ca).b);
 if(wp>.01){vec3 acc=c;for(int i=1;i<8;i++){acc+=texture2D(tDiffuse,uv-d*float(i)*wp*.018).rgb;}c=acc/8.;}
 c+=(h(uv*res+t)-.5)*.025;
 c*=1.-dot(d,d)*.85;
 c*=vec3(.97,1.,1.04);
 c=pow(c,vec3(.95));
 c=mix(c,hue(c,t*3.+uv.y*4.)*1.25,rv);
 c*=1.+rv*.25*sin(t*15.);
 gl_FragColor=vec4(c,1.);
}`;
