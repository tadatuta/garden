// The painting leaves the supply of captives unseen. Condense the next
// one from soot at full scale, starting at the talons. Use the same cut
// in the local light and colour passes so no invisible body casts a shadow.
export const arrivalVertex = `
#ifdef FEAST
  varying vec4 offering;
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
