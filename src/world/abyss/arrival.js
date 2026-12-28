// The painting leaves the supply of captives unseen. Fade in far above
// the wrist on the approach, already at full scale. Use the same cut
// in the local light and colour passes so no invisible body casts a shadow.
export const arrivalVertex = `
#ifdef FEAST
  varying vec4 offering;
  uniform float secondCaptive;
  // Match the darker locks of the feet-first figure and the warmer
  // umber of the one reaching down. Both changes happen behind the cut.
  vec3 captiveGlaze(vec3 dye){
    if(offering.w<.5)return dye;
    float lock=1.-smoothstep(.24,.48,dye.r);
    vec3 first=mix(vec3(.998,.957,.879),vec3(.646,.649,.692),lock);
    vec3 second=mix(vec3(1.024,1.03,1.07),vec3(1.),lock);
    return dye*mix(first,second,secondCaptive);
  }
  void markOffering(){
    float j=joints.x;
    offering=vec4(position,float(j==16.||j==18.||(j>=22.&&j<=30.)));
  }
#endif
`
export const arrivalFragment = `
#ifdef FEAST
  uniform float arrival;
  varying vec4 offering;
  float cinder(){
    if(offering.w<.5||arrival>=1.) return 1.;
    vec3 p=offering.xyz;
    float d=length(vec3((p.x+2.37)*.33,p.y*.46,(p.z-.17)*.55));
    float grain=fract(52.982*fract(dot(floor(p*vec3(64.,141.,101.)),vec3(.06711,.00584,.0462))));
    float ash=arrival*1.24-d-.16*grain-.056*sin(29.*p.x+61.*p.y+8.*p.z)-.071;
    if(ash<=0.) discard;
    return smoothstep(.0,.26,ash);
  }
#endif
`
