import * as T from 'three'
import { random } from './rig.js'

// In the ordinary human rig the last joint is finger 26. Five unused
// matrices carry the head's bind frame and a small list of shape weights.
// Shadow proxies already receive that exact palette. Special sculptures,
// animals and the heroes have an affine matrix (last element 1) in slot 31.
export function individuality(actor) {
  const { b, body, u, v, id, pose } = actor
  const choose = (k) => 2 * random(u * 0.41 + v * 1.12 + (pose === 'ride' ? id : 0), k) - 1
  const face = body.face
  // Keep the cast deterministic across both detail settings. Fine lines,
  // greying at the temples and a slightly longer lower face age together.
  const maturity = T.MathUtils.smoothstep(choose(560) + (actor.k === 5 ? 0.51 : 0), -0.26, 0.93)
  const breadth = choose(561)
  b[27].fromArray([
    maturity,
    breadth,
    choose(562),
    choose(563),
    ...Array.from({ length: 12 }, (_, i) => choose(564 + i)),
  ])
  b[28].copy(face.frame).scale(new T.Vector3().setScalar(face.h))
  b[29].copy(b[28]).invert()
  // Parameters are packed by GLSL column, not row.
  b[30].fromArray(Array.from({ length: 16 }, (_, i) => choose(501 + i)))
  // At the strawberry the head turns towards the viewer. Broad,
  // softly lit temples, level brows, a short chin and a narrow mouth.
  if (u === 1020 && v === 950) {
    b[27].elements[0] = 0.06
    b[27].elements[1] = 0.16
    b[30].elements.splice(0, 8, 0.34, 0.21, -0.31, -0.43, 0.03, -0.34, -0.52, 0.19)
    b[30].elements[11] = 0.41
  }
  b[31].fromArray([
    ...Array.from({ length: 7 }, (_, i) => choose(540 + i)),
    0, // Air in the rib cage, signed. Updated by act().
    body.pelvis,
    body.hips,
    body.theta,
    body.yaw,
    pose === 'guard' ? 0 : 1,
    !body.feminine && [1, 4, 5].includes(actor.k) ? 1 : 0,
    body.dip,
    -1,
  ])
}

export const individualVertex = `
#ifdef ARTICULATED
  // Painted planes travel with the sculpt. The shadow program uses
  // individualShape too and drops the unused pigment computation.
  vec3 wash=vec3(1.);
  float stroke(float d, float halfWidth){
    return 1.-smoothstep(0.,halfWidth,abs(d));
  }
  // Subdivision stores the strongest influence first. A bone can
  // therefore swap columns halfway around a single joint.
  float influence(float joint){
    return mix(float(joints.x==joint),float(joints.y==joint),joints.z/255.);
  }
  vec3 individualShape(vec3 p){
    #ifdef FEAST
      // Fold the cornea and its flecks into the tilted plane of the
      // prince's eyelid. A vertical squash alone leaves a dark shelf
      // projecting through the shut lid when seen from the pit.
      if(joints.y==20.){
        float rim=.711+.054*(p.x+.157);
        float depth=max(0.,abs(p.z)-rim);
        p.z-=sign(p.z)*depth*(1.-smoothstep(.015,.81,bones[20][1].y));
      }
    #endif
    if(bones[31][3].w>=0.)return p;
    float bone=joints.x;
    vec4 build=bones[27][0];
    vec4 face=bones[30][0], detail=bones[30][1];
    if(bone>=3. && bone<=12.) {
      // Apply the same smooth displacement to the skull, lids, irises,
      // lips, ears and hair before the expression and glance transforms.
      vec3 a=(bones[29]*vec4(p,1.)).xyz;
      float x=abs(a.x), y=a.y, front=smoothstep(.23,.6,a.z);
      float jaw=smoothstep(.21,.81,-y);
      float age=build.x;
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
      float eyeZone=temple*(1.-smoothstep(.02,.12,abs(y-.043)));
      a.y-=(y-.04)*eyeZone*(.13*age+.16*bones[27][1].y);
      a.y-=age*(.035*jaw+.022*nose);
      a.y+=.025*bones[27][1].z*mouth;
      a.x*=1.+.058*bones[27][1].x*cap+.089*jaw*build.y;
      // Zygomatic arch, under-cheek hollow and the pad of the chin.
      // Work in head space so profiles change together with the lips.
      float arch=1.-smoothstep(.035,.235,abs(x-.374));
      float malar=1.-smoothstep(.015,.165,abs(y+.148+.22*(x-.35)));
      float hollow=1.-smoothstep(.035,.21,abs(y+.356));
      float chinPad=(1.-smoothstep(.02,.162,abs(y+.70)))*(1.-smoothstep(.03,.29,x));
      a.z+=front*(arch*(.021*malar-(.009+.012*age)*hollow)+(.022+.013*detail.z)*chinPad);
      if(bones[27][2].w < -1.5 && hair==0.){
        float flinch=bones[27][2].z;
        // The choir and bettors have a second set of form weights in place of a clasp.
        // The cheekbone turns into the arch over the jaw hinge, the
        // pressure immediately below it increases as the mouth tightens.
        if(bones[27][3].w>2.5){
          vec2 profile=bones[27][3].xy;
          float plane=front*arch*(malar-.67*hollow);
          float hinge=stroke(x-.435,.205)*stroke(y+.473,.208)*smoothstep(-.12,.38,a.z);
          float bite=profile.y+.42*flinch;
          if(bones[27][3].w>6.5){
            // The cheek bunches along a curved fold beside the nose.
            // Carry the dark glaze around the fold into the jaw plane.
            float t=clamp((-y-.23)*3.1,0.,1.);
            float groove=x-.116-.123*t-.037*t*(1.-t)-.018*profile.y;
            float fold=front*stroke(y+.386,.212)*(.42+.29*age+.39*flinch);
            float lip=stroke(groove,.046), pad=stroke(groove-.068,.083);
            a.z+=fold*(.036*pad-.025*lip);
            if(bone==3.)wash+=fold*(vec3(.11,.055,.028)*pad-vec3(.14,.156,.127)*lip);
          }
          a.x+=sign(a.x)*(.046*plane*profile.x+.047*hinge*bite);
          a.z+=.059*plane*profile.x+front*chinPad*.039*profile.y;
          a.y-=.023*jaw*profile.y;
          if(bone==3.)wash+=(.061+.052*profile.x)*plane*vec3(1.,.79,.55)
                             -(.083+.043*bite)*hinge*vec3(.69,1.,.91);
        }
        float lean=.76+.24*age-.19*build.y;
        float socket=stroke(y+.045+.18*(x-.24),.113)*stroke(x-.273,.185);
        float crest=stroke(y-.149-.34*(.33-x),.10)*stroke(x-.257,.257);
        float hollowSide=stroke(x-.516,.185)*stroke(y-.128,.276);
        float philtrum=stroke(y+.39,.105)*(stroke(x-.049,.039)-.68*stroke(x,.043));
        float under=stroke(y+.593,.072)*stroke(x,.189);
        float strain=stroke(x-.088,.094)*stroke(y-.167,.147)*flinch;
        a.z+=front*(lean*(.024*crest-.028*hollowSide-.019*socket)
                    +.018*strain+.014*philtrum-.017*under);
        if(bone==3.){
          wash+=front*(vec3(.078,.061,.041)*(crest+.52*philtrum)
            -vec3(.121,.093,.052)*lean*(socket+.86*hollowSide)
            -vec3(.089,.117,.106)*(strain+under));
        }
      }
      // Recover the lip motion in units of head height, removing the
      // head turn first. Sample each corner on its own side of the face.
      // The chin travels with the lower lip and the cheek rises towards
      // the eye, leaving the actual lid, lip contours and hair independent.
      if(bone==3. && hair==0. && front>0.){
        vec3 up=mat3(bones[3])*bones[28][1].xyz;
        vec3 axis=up/max(dot(up,up),.00001);
        vec4 corner=bones[28][3]+clamp(a.x,-.22,.22)*bones[28][0];
        float lift=clamp(dot(((bones[10]-bones[3])*corner).xyz,axis),-.046,.054);
        float drop=clamp(dot(bones[11][3].xyz-bones[3][3].xyz,axis),-.045,0.);
        float lower=smoothstep(.515,.706,-y)*(1.-smoothstep(.24,.59,x));
        float pad=arch*(.64*malar+.36*hollow);
        a.y+=front*(.91*drop*lower+.54*lift*pad);
        a.z+=front*(.22*drop*lower+.33*lift*pad);
      }
      a.z+=front*age*(.028*nose-.021*cheeks+.018*jaw);
      a.x+=.022*nose*detail.w+.031*hair*cap*bones[30][2].x;
      a.y+=.51*locks*bones[30][2].y*smoothstep(.32,1.15,-y);
      a.x+=locks*bones[30][2].w*.052*sin(y*10.+a.z*2.);
      a.x*=1.+locks*.082*bones[30][2].x;
      float fringe=hair*front*smoothstep(.12,.53,y)*(1.-smoothstep(.62,.91,y));
      a.y+=fringe*(.039*bones[30][2].w+.05*age);
      a.z+=cap*hair*(.026*bones[30][2].z+.018);
      a.z+=.22*locks*bones[27][1].w*smoothstep(.45,1.55,-y);
      return (bones[28]*vec4(a,1.)).xyz;
    }
    // Model the rib cage and waist independently. Keep the shoulder
    // sockets, limb ends and the saddle on their original anchors.
    float limb=bone<=2.?joints.y:bone;
    bool longBone=limb>=13. && limb<=24.;
    float trunk=longBone?mix(float(bone<=2.),float(joints.y<=2.),joints.z/255.):float(bone<=2.);
    if(trunk>0.){
      vec3 rest=p;
      vec4 spine=bones[31][2], shape=bones[31][0];
      float c=cos(spine.z), s=sin(spine.z), q=p.y-spine.x;
      float h=c*q+s*p.z-p.x*bones[31][3].z;
      float z=c*p.z-s*q+p.x*sin(spine.w);
      float waist=1.-smoothstep(.0,.195,abs(h-.207));
      float ribs=1.-smoothstep(.0,.144,abs(h-.357));
      float gut=1.-smoothstep(.0,.182,abs(h-.151));
      float fit=1.-smoothstep(.137,.217,abs(p.x));
      float dz=fit*(ribs*(.123*shape.x+.086*build.y)*z+
        gut*(.019*shape.y+.02*build.y+.011*build.x)*smoothstep(.02,.103,z));
      // The flank between the last rib and the iliac crest has a minimum
      // thickness. Two independent slenderness weights used to accumulate
      // into a pinched waist, especially when viewed from behind.
      float girth=.107*shape.z+.088*build.y+.032*build.x;
      girth+=.093*(1.-smoothstep(-.17,.017,girth));
      float width=waist*girth+.077*ribs*shape.w;
      float flank=stroke(h-.192,.132)*smoothstep(.064,.136,abs(p.x-spine.y));
      width+=flank*(.024+.023*build.y);
      // Move in the local rib plane even in a deep bend. The lateral
      // expansion dies out at the axilla and the back hardly moves.
      float air=bones[31][1].w;
      float sternum=fit*(1.-smoothstep(.018,.18,abs(h-.31)));
      float front=smoothstep(-.08,.106,z);
      float inhale=air*sternum;
      width+=.029*inhale;
      dz+=inhale*(.009*front-.0018)+air*.0038*gut*fit*front;
      if(bones[27][2].w < -1.5 && bone>0. && h>.105 && h<.59){
        vec4 tension=bones[27][2];
        float side=sign(p.x);
        float x=abs(p.x), flex=tension.z*(.84+.16*side*tension.y);
        float lean=clamp(.78+.22*build.x-.27*build.y,.47,1.25);
        float shift=.008*air+.012*flex;
        float mask=fit*smoothstep(.021,.085,abs(z))*smoothstep(.105,.165,h)
                   *(1.-smoothstep(.54,.59,h));
        float ridge, recess;
        if(z>0.){
          // The paired S-curves rise at the outer ends. Preserve the
          // small dip between them as the upper chest expands.
          float collar=h-.49-.192*x-.012*stroke(x-.072,.064)-shift;
          float arc=h-.302+.53*x-.006*air;
          float flank=stroke(x-.091,.068);
          ridge=stroke(collar,.029)*smoothstep(.004,.04,x)+.68*flank*stroke(arc,.047);
          recess=.72*stroke(collar+.027,.023)+stroke(h-.503-shift,.032)*stroke(x,.037)
                 +.64*flank*stroke(arc+.042,.036);
        }else{
          // Lower angle and inner border of each scapula. The loaded
          // shoulder slides out over the ribs on each recoil.
          float y=h-.405-shift-side*.009*tension.y;
          float edge=x-.069-.224*y-.013*flex;
          float blade=stroke(y,.115);
          float column=stroke(h-.304,.19);
          ridge=blade*stroke(edge-.021,.047)+.52*column*stroke(x-.029,.029);
          recess=.79*blade*stroke(edge+.013,.023)+.54*column*stroke(x,.017);
          mask*=1.-.42*smoothstep(.43,1.,spine.z);
        }
        if(bones[27][3].w>2.5){
          // The hollow above the clavicle deepens at the intake. Behind
          // it the spine of the scapula slides towards the loaded arm.
          vec2 relief=bones[27][3].zw-vec2(0.,bones[27][3].w>6.5?8.:4.);
          float tendon=stroke(x-.061+.42*(h-.5),.021)*stroke(h-.531-shift,.058);
          float crest=stroke(h-.433-.33*x-shift,.023)*stroke(x-.115,.083);
          float trap=stroke(h-.475+.43*x-shift,.052)*stroke(x-.051,.051);
          if(z>0.){
            ridge=ridge*(1.+.52*relief.x)+tendon*(.47+.32*flex+.25*air);
            recess+=.67*stroke(h-.523-shift,.024)*stroke(x-.115,.058);
          }else{
            ridge=ridge*(1.+.62*relief.y)+crest*(.68+.28*flex)+.47*trap;
            recess+=.68*stroke(h-.396-.33*x-shift,.024)*stroke(x-.131,.087);
          }
          wash+=mask*vec3(.033,-.013,-.018)*flex*stroke(h-.43,.153);
        }
        mask*=lean;
        dz+=mask*sign(z)*((.0065+.002*flex)*ridge-.0049*recess);
        wash+=mask*(ridge*vec3(.094,.077,.05)-recess*vec3(.132,.142,.112));
      }
      float rise=.0027*inhale*front;
      p.y+=c*rise; p.z+=s*rise;
      if(bones[27][2].w>1.5 && bones[27][2].w<2.5 && bone>0.){
        // Folds converge at the belt. Keep the neck and arms free.
        float fold=sin(62.*p.x+8.*h+2.*sin(17.*h+p.x*6.));
        float hem=smoothstep(.01,.14,.56-h);
        dz+=hem*sign(z)*smoothstep(.04,.11,abs(z))*(.011+.007*fold-.008*waist);
        width+=hem*(.044+.013*fold);
      }
      p.x+=(p.x-spine.y)*fit*width;
      p.y-=s*dz; p.z+=c*dz;
      p=mix(rest,p,trunk);
    }
    // Use the rest normals to vary the volume around each long bone.
    // Fade to zero at the wrist, heel and deltoid seams.
    if(longBone && bones[31][3].x>0.){
      bool arm=limb<19.;
      float root=limb-mod(limb-13.,3.);
      float upperWeight=influence(root), lowerWeight=influence(root+1.);
      if(upperWeight+lowerWeight>0.){
        float spread=arm?build.z:build.w;
        float radius=arm?.006:.008;
        // Carry volume across elbow and knee, then taper only where
        // the hand or foot actually takes over from the lower segment.
        float endWeight=influence(root+2.);
        float mask=endWeight>0.?1.-smoothstep(.07,.85,endWeight):.72*upperWeight+lowerWeight;
        // Avoid a discontinuity where a flexed thigh changes its
        // dominant joint from pelvis to femur.
        if (!arm) {
          vec3 hip=p-vec3(bones[31][2].yx,0.);
          // The thigh joins a common saddle. Avoid inflating the two
          // inner walls against one another when the leg becomes wider.
          mask*=smoothstep(.112,.208,length(hip))*smoothstep(.006,.067,abs(hip.x));
          if(bones[31][2].z>.8)mask*=1.-smoothstep(-.245,-.09,hip.y);
        }
        p+=normal*radius*mask*(.79*build.y+.63*spread);
        if(arm && bones[27][2].w < -1.5 && bones[27][3].w>6.5){
          // Follow the change of skin weights along raised, folded and
          // hanging arms. The warmer elbow separates two cooler planes.
          float force=bones[27][2].z;
          float turn=normal.x*sign(p.x)+.31*normal.z;
          float swell=stroke(turn-.48,.72)*mask;
          float dip=stroke(turn+.38,.38)*mask;
          float strain=.51+.28*build.z+.46*force;
          p+=normal*radius*strain*(swell-.38*dip);
          wash+=strain*(swell*vec3(.09,.068,.033)-dip*vec3(.091,.072,.045));
          wash+=stroke(min(upperWeight,lowerWeight)-.48,.29)*vec3(.078,-.052,-.043);
        }
        // Procession and lake. Keep the painted highlights on the
        // contracting muscle bellies and away from the planted joints.
        if(bones[27][3].w < -2.5){
          vec3 load=bones[27][3].xyz;
          float drive=arm?max(0.,limb<16.?-load.z:load.z):(limb<22.?load.x:load.y);
          if(arm && bones[27][3].w < -4.5)drive=load.z;
          float front=clamp(.5+.5*normal.z,0.,1.);
          float upper=arm?stroke(p.y-1.215,.116):stroke(p.y-.645,.174);
          float lower=arm?stroke(p.y-1.008,.105):stroke(p.y-.335,.123);
          float ridge=upper*front+lower*(1.-front);
          float hollow=upper*(1.-front)+lower*front;
          float relief=(.43+.57*drive)*mask*(ridge-.26*hollow);
          if(bones[27][3].w < -3.5){
            // Cool half-tones near a straining knee, a narrow warm
            // rim at the elbow. Both are painted in the bind frame.
            float bent=smoothstep(.72,1.28,bones[31][2].z);
            float height=arm?mix(1.10,.78,bent):mix(.474,.4,bent);
            float flush=stroke(p.y-height,arm?.084:.098);
            wash+=flush*(.68+.32*drive)*vec3(.08,-.069,-.06);
            wash+=ridge*vec3(-.036,.007,.046);
          }
          p+=normal*radius*relief;
          wash+=vec3(.073,.060,.043)*relief;
        }
      }
    }
    return p;
  }
  vec3 individualDye(vec3 c,float code){
    if(bones[31][3].w>=0.)return c;
    float age=bones[27][0].x;
    if(joints.x==3. && joints.y==2.){
      vec3 dye=bones[30][3].xyz;
      vec3 a=(bones[29]*vec4(position,1.)).xyz;
      float temple=smoothstep(.42,.75,abs(a.x))*(1.-smoothstep(.1,.54,abs(a.y)));
      float grey=smoothstep(.39,1.,age)*(.37+.24*temple+.15*dye.z);
      vec3 pigment=c*(1.+dye.x*.39)*vec3(1.+.124*dye.y,1.-.072*dye.y,1.-.163*dye.y);
      return mix(pigment,vec3(.65,.60,.52)*(.79+c.g),grey);
    }
    if(bones[27][2].w>1.5 && code>=0.){
      float j=joints.x;
      bool torso=j==1.||j==2.;
      bool sleeve=j==13.||j==16.;
      if(torso||sleeve||j==19.||j==22.){
        vec4 spine=bones[31][2];
        float y=position.y-spine.x;
        float h=cos(spine.z)*y+sin(spine.z)*position.z-position.x*bones[31][3].z;
        float fold=sin(62.*position.x+8.*h+2.*sin(17.*h+position.x*6.));
        float thread=sin(170.*h+fold*3.);
        vec3 cloth=bones[27][2].rgb*(.97+.117*fold+.044*thread);
        if(!torso)return cloth*(sleeve?.86:.73);
        float belt=abs(h-.187-.004*fold);
        cloth=mix(cloth,vec3(.145,.103,.078)+.11*thread,1.-smoothstep(.017,.026,belt));
        float gorget=smoothstep(.46,.502,h);
        if(bones[31][3].x==0.)cloth=mix(cloth,c*(1.+.18*thread),.7*gorget+.23);
        return mix(cloth,c,smoothstep(.546,.593,h));
      }
    }
    if(bones[31][3].x==0. && (joints.x<3.||joints.x>12.))return c;
    if(joints.x==3.){
      vec3 q=(bones[29]*vec4(position,1.)).xyz;
      float u=abs(q.x);
      float fold=abs(u-.15+.47*(q.y+.29));
      float crease=(1.-smoothstep(.0,.045,fold))*(1.-smoothstep(.04,.18,abs(q.y+.39)));
      float eye=(1.-smoothstep(.02,.11,abs(q.y+.079)))*(1.-smoothstep(.04,.23,abs(u-.26)));
      float jaw=(1.-smoothstep(.02,.2,abs(q.y+.48)))*smoothstep(.23,.48,u);
      // Thin red lake below the cheekbone, cooler reflected light
      // directly beneath the orbital rim. Keep hair and eyes separate.
      float flush=(1.-smoothstep(.03,.23,abs(u-.365)))*(1.-smoothstep(.02,.177,abs(q.y+.209)));
      float wing=(1.-smoothstep(.018,.13,abs(u-.094)))*(1.-smoothstep(.01,.092,abs(q.y+.25)));
      float glaze=smoothstep(.18,.55,q.z)*(.84+.32*bones[31][1].z);
      c*=1.+glaze*((flush+.62*wing)*vec3(.065,-.072,-.058)+eye*vec3(-.064,-.028,.024));
      c*=1.-smoothstep(.22,.59,q.z)*age*(.118*crease+.093*eye+.061*jaw);
    }
    if(joints.x==3. && bones[31][3].y>0.){
      vec3 a=(bones[29]*vec4(position,1.)).xyz;
      float chin=smoothstep(.48,.71,-a.y)*(1.-smoothstep(.81,.95,-a.y));
      float temple=smoothstep(.31,.53,abs(a.x))*smoothstep(.125,.512,-a.y);
      float beard=max(chin,temple)*smoothstep(.12,.35,a.z)*smoothstep(.09,.81,bones[30][3].w);
      c*=1.-beard*vec3(.29,.222,.128);
    }
    vec3 skin=bones[31][1].xyz;
    return c*wash*(1.+.086*skin.x)*vec3(1.+.024*skin.z,1.+.041*skin.y,1.+.068*skin.y);
  }
#endif
`
