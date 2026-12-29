// Both jets and swimmers place a ring at impact. Stretch the crest into
// short strokes in world space so successive rings cross the same ripples.
export const rippleFragment = `
 varying vec2 p, place;
 varying float amp;
 void main(){
   vec2 a=vec2(dot(place,vec2(6.,19.)),dot(place,vec2(-10.,27.)));
   float broken=.55+.26*sin(a.x)+.19*sin(a.y);
   float r=length(p)+.012*sin(a.x+.8*sin(a.y))+.007*cos(a.y);
   float w=.009+min(.045,.46*fwidth(r));
   float lip=1.-smoothstep(.0,w*1.62,abs(r-.436));
   float second=1.-smoothstep(.0,w*1.14,abs(r-.354));
   float trench=1.-smoothstep(.0,w*2.3,abs(r-.403));
   float crest=(lip+.5*second)*(.36+.64*broken);
   float shade=trench*(1.-lip)*.41;
   vec3 c=mix(vec3(.047,.129,.143),vec3(.89,.96,.812),crest/(.001+shade+crest));
   gl_FragColor=vec4(c,amp*(crest+shade)*min(1.,.018/w));
   #include <colorspace_fragment>
 }`
