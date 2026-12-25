import * as T from 'three'
import { random } from './rig.js'

// In the ordinary human rig the last joint is finger 26. Four unused
// matrices carry the head's bind frame and a small list of shape weights.
// Shadow proxies already receive that exact palette. Special sculptures,
// animals and the heroes have an affine matrix (last element 1) in slot 31.
export function individuality(actor) {
  const { b, body, u, v, id, pose } = actor
  const choose = (k) => 2 * random(u * 0.41 + v * 1.12 + (pose === 'ride' ? id : 0), k) - 1
  const face = body.face
  b[28].copy(face.frame).scale(new T.Vector3().setScalar(face.h))
  b[29].copy(b[28]).invert()
  // Parameters are packed by GLSL column, not row.
  b[30].fromArray(Array.from({ length: 16 }, (_, i) => choose(501 + i)))
  b[31].fromArray([
    ...Array.from({ length: 8 }, (_, i) => choose(540 + i)),
    body.pelvis,
    body.hips,
    body.theta,
    body.yaw,
    pose === 'guard' ? 0 : 1,
    [1, 4, 5].includes(actor.k) ? 1 : 0,
    body.dip,
    -1,
  ])
}

export const individualVertex = `
#ifdef ARTICULATED
  vec3 individualShape(vec3 p){
    if(bones[31][3].w>=0.)return p;
    float bone=joints.x;
    vec4 face=bones[30][0], detail=bones[30][1];
    if(bone>=3. && bone<=12.) {
      // Apply the same smooth displacement to the skull, lids, irises,
      // lips, ears and hair before the expression and glance transforms.
      vec3 a=(bones[29]*vec4(p,1.)).xyz;
      float x=abs(a.x), y=a.y, front=smoothstep(.23,.6,a.z);
      float jaw=smoothstep(.21,.81,-y);
      float nose=(1.-smoothstep(.054,.17,x))*(1.-smoothstep(.07,.317,abs(y+.18)))*front;
      float cheeks=(1.-smoothstep(.0,.29,abs(y+.16)))*smoothstep(.12,.46,x);
      float mouth=(1.-smoothstep(.079,.195,abs(y+.495)))*(1.-smoothstep(.18,.32,x))*front;
      float cap=smoothstep(.26,.88,y);
      float hair=bone==3. && joints.y==2. ? bones[31][3].x : 0.;
      float locks=hair*smoothstep(.06,.59,-y);
      float brow=front*(1.-smoothstep(.03,.139,abs(y-.18)));
      float temple=front*(1.-smoothstep(.045,.16,abs(y-.03)))*(1.-smoothstep(.08,.243,abs(x-.251)));
      a.x+=temple*sign(a.x)*bones[30][3].w*.019;
      a.y+=brow*(.028*bones[30][2].w+.043*(x-.16)*detail.x)
          +.034*mouth*detail.w*smoothstep(.017,.19,x);
      a.x*=1.+.069*face.x+.134*jaw*face.y+.064*cheeks*face.z+.093*mouth*detail.z;
      a.y+=.063*y*face.w-.046*jaw*detail.y+.021*a.x*detail.w+.032*nose*detail.x;
      a.z+=.049*nose*detail.y+.041*jaw*front*face.x+.046*cheeks*front*detail.x;
      a.x+=.022*nose*detail.w+.104*hair*cap*bones[30][2].x;
      a.y+=.37*locks*bones[30][2].y;
      a.x+=locks*bones[30][2].w*.052*sin(y*10.+a.z*2.);
      a.x*=1.+locks*.082*bones[30][2].x;
      a.y+=.107*hair*bones[30][2].w*front*smoothstep(.19,.56,y);
      a.z+=.071*cap*hair*bones[30][2].z;
      return (bones[28]*vec4(a,1.)).xyz;
    }
    // Model the rib cage and waist independently. Keep the shoulder
    // sockets, limb ends and the saddle on their original anchors.
    if(bone<=2.){
      vec4 spine=bones[31][2], shape=bones[31][0];
      float c=cos(spine.z), s=sin(spine.z), q=p.y-spine.x;
      float h=c*q+s*p.z-p.x*bones[31][3].z;
      float z=c*p.z-s*q+p.x*sin(spine.w);
      float waist=1.-smoothstep(.0,.195,abs(h-.207));
      float ribs=1.-smoothstep(.0,.144,abs(h-.357));
      float gut=1.-smoothstep(.0,.182,abs(h-.151));
      float fit=1.-smoothstep(.137,.217,abs(p.x));
      float dz=fit*(.196*ribs*shape.x*z+.028*gut*shape.y*smoothstep(.02,.103,z));
      p.x+=(p.x-spine.y)*fit*(.14*waist*shape.z+.071*ribs*shape.w);
      p.y-=s*dz; p.z+=c*dz;
    }
    return p;
  }
  vec3 individualDye(vec3 c){
    if(bones[31][3].w>=0.)return c;
    if(joints.x==3. && joints.y==2.){
      vec3 dye=bones[30][3].xyz;
      float grey=smoothstep(.61,.98,dye.z)*.43;
      vec3 pigment=c*(1.+dye.x*.51)*vec3(1.+.124*dye.y,1.-.072*dye.y,1.-.163*dye.y);
      return mix(pigment,vec3(.48,.394,.284)*(1.17+c.g),grey);
    }
    if(bones[31][3].x==0. && (joints.x<3.||joints.x>12.))return c;
    if(joints.x==3. && bones[31][3].y>0.){
      vec3 a=(bones[29]*vec4(position,1.)).xyz;
      float chin=smoothstep(.48,.71,-a.y)*(1.-smoothstep(.81,.95,-a.y));
      float temple=smoothstep(.31,.53,abs(a.x))*smoothstep(.125,.512,-a.y);
      float beard=max(chin,temple)*smoothstep(.12,.35,a.z)*smoothstep(.09,.81,bones[30][3].w);
      c*=1.-beard*vec3(.29,.222,.128);
    }
    vec3 skin=bones[31][1].xyz;
    return c*(1.+.073*skin.x)*vec3(1.+.024*skin.z,1.+.041*skin.y,1.+.068*skin.y);
  }
#endif
`
