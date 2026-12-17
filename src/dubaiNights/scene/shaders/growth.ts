// How much of the city is built at a ground position: 1 inside `reach` of the route
// travelled so far (`head` is the distance along it), fading to 0 over the compile band.
// Needs `uniform float mat` declared by the shader that includes it.
export const growthChunk = `
uniform float head,reach;
float pathDist(vec2 p){
 float a=clamp(head,0.,190.);
 float dA=length(p-vec2(0.,clamp(p.y,40.-a,40.)));
 float b=clamp(head-190.,0.,90.);
 float dB=length(p-vec2(clamp(p.x,0.,b),-150.));
 return head>190.?min(dA,dB):dA;
}
float grown(vec2 p){return mat*clamp((reach-pathDist(p))/36.,0.,1.);}
`;
