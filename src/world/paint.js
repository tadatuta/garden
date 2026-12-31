import { firelight } from './firelight.js'
import { arrivalFragment, arrivalVertex } from './abyss/arrival.js'
import { coveInk, coveVertex } from '../cove/ink.js'
import { individualVertex } from './individuality.js'
import { localSun } from './contact.js'
import { creationSlots, skin, vertexRig } from './rig.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { paper } from '../paint.js'
const textures = {}
// TextureLoader returns the texture synchronously. Materials can reference it
// during construction, but rendering must wait for all the images.
export function startPanels(handheld = false) {
  if (textures[handheld]) return textures[handheld]
  const loader = new T.TextureLoader()
  const panels = []
  const files = [
    'world/panel0',
    'world/panel1',
    'world/panel2',
    'brushwork',
    'world/pigment',
    'plumage',
    'world/varnish',
    'world/glazes',
    'world/skin',
    'world/cauldron',
    'world/ewer',
    'world/incarnation',
  ]
  const ready = Promise.all(
    files.map(
      (file, i) =>
        new Promise((resolve, reject) => {
          // Never decode desktop originals on a phone.
          const path =
            handheld && [0, 1, 2, 3, 5, 9, 10].includes(i) ? 'world/phone/' + file.split('/').pop() : file
          const a = loader.load('./' + path + '.webp', resolve, undefined, () =>
            reject(new Error('Failed to load ' + path))
          )
          if (i === 3 || i === 4 || (i >= 6 && i < 9)) a.wrapS = a.wrapT = T.RepeatWrapping
          a.anisotropy = handheld ? 1 : i < 3 ? 4 : 2
          panels[i] = a
        })
    )
  )
  return (textures[handheld] = { panels, ready })
}
export function loadPanels(handheld = false) {
  return startPanels(handheld).ready
}
const atmosphere = `
 uniform sampler2D grain;
 uniform float time;
 float hell(float x){return smoothstep(34.,42.,x);}
 float day(float x){return 1.-smoothstep(-44.,-32.,x);}
 float cloud(vec2 p){return texture2D(grain,p).b*.55+texture2D(grain,p*2.45).b*.29+texture2D(grain,p*6.3).b*.16;}
 vec3 horizon(float x){
   return mix(mix(vec3(.94,.854,.64),vec3(.81,.913,.81),day(x)),vec3(.28,.153,.113),hell(x));
 }
 // Average the exponential height profile along the segment to the eye.
 // A low bank seen from a hill only occupies the last part of that ray.
 float lowAir(float a,float b){
   float dy=abs(b-a)*.176;
   float mean=dy<.01?1.-.5*dy:(1.-exp(-dy))/dy;
   return exp(-.176*min(a,b))*mean;
 }
 vec4 valleyAir(vec3 p,float d,float night,float gold){
   float a=max(0.,cameraPosition.y), b=max(0.,p.y);
   vec2 wind=time*vec2(.0034,-.0012);
   // Weight the two samples towards the lower end of the line of sight.
   // Drift is in world coordinates, so turning does not move a fog bank.
   vec2 low=mix(cameraPosition.xz,p.xz,.5+.28*clamp((a-b)*.14,-1.,1.));
   float wisp=texture2D(grain,low*vec2(.021,.034)-wind).b;
   float curl=texture2D(grain,p.xz*vec2(.051,.076)-wind*1.71+.13*wisp).b;
   float bank=smoothstep(.31,.68,.71*wisp+.29*curl);
   float vapour=lowAir(a,b)*mix(.0024,.0082,bank);
   float path=max(0.,d-4.);
   float depth=pow(path*.00643,1.63)+vapour*path*smoothstep(2.,22.,path);
   float amount=(1.-exp(-depth))*mix(.95,.72,night);
   vec3 tint=mix(vec3(.401,.661,.727),vec3(.794,.846,.762),.25+.46*pow(gold,3.4));
   tint+=bank*vec3(.047,.033,.014);
   vec3 ash=mix(vec3(.37,.191,.12),vec3(.103,.114,.104),1.-smoothstep(-11.,31.,p.z));
   return vec4(mix(tint,ash,night),amount);
 }
 vec3 grainy(vec3 c){return c+.017*(texture2D(grain,gl_FragCoord.xy/512.).r-.5);}
`
export function light(w, panels) {
  const { scene, cpu } = w
  const size = w.handheld ? 1024 : cpu ? 1536 : 3072
  const map = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  const sun = new T.Vector3(-0.794, 0.871, 0.324).normalize()
  const u = (w.uniforms = {
    time: { value: 0 },
    hearthMap: { value: null },
    soulHem: { value: 0 },
    soulSeat: { value: 0 },
    arrival: { value: 1 },
    secondCaptive: { value: 0 },
    candle: { value: new T.Vector4(0, -50, 0, 0) },
    processionLights: { value: [new T.Vector3(0, -50, 0), new T.Vector3(0, -50, 0)] },
    sink: { value: new T.Vector3() },
    grain: { value: paper() },
    sun: { value: sun },
    shadowMapTex: { value: map.depthTexture },
    sm: { value: new T.Matrix4() },
    strokes: { value: panels?.[3] },
    wakes: { value: null },
    bankTexture: { value: null },
    bankCoord: { value: new T.Vector4() },
    riderShadow: { value: null },
    footShadow: { value: null },
    oil: { value: panels?.[4] },
    plumage: { value: panels?.[5] },
    varnish: { value: panels?.[6] },
    glazes: { value: panels?.[7] },
    incarnate: { value: panels?.[8] },
  })
  u.t = u.time
  const disposeSun = localSun(w)
  const sky = new T.Mesh(
    new T.SphereGeometry(285, 48, 32),
    new T.ShaderMaterial({
      uniforms: { ...u, westSky: { value: panels?.[0] } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader:
        atmosphere +
        `
   uniform sampler2D westSky;
   uniform vec3 sun; varying vec3 dir;void main(){
    vec3 d=normalize(dir);float x=cameraPosition.x+44.*d.x;
    float night=mix(smoothstep(24.,56.,x),hell(cameraPosition.x),.60+.38*hell(cameraPosition.x));
    // Above the burning town smoke spreads into the shared sky. Its
    // direction stays tied to the east bank as the observer descends.
    vec3 city=vec3(52.,4.,-42.)-cameraPosition;
    float lift=smoothstep(5.,36.,cameraPosition.y);
    vec2 bearing=normalize(city.xz+vec2(.0001));
    float toward=smoothstep(.52,.83,dot(d.xz,bearing));
    float downwind=dot(d.xz,vec2(-bearing.y,bearing.x));
    float rise=smoothstep(-.13,.35,d.y);
    vec2 path=vec2(downwind-.21*rise,d.y-time*.0021);
    float rolls=cloud(path*.53+vec2(.231,.706));
    float drift=cloud(path*1.68+vec2(.22*rolls,.227));
    float tuft=cloud(path*4.53+vec2(.08*drift,-time*.0016));
    float billows=(rolls-.5)*.91+(drift-.5)*.51+(tuft-.5)*.26;
    float plume=(downwind-.314*rise-.055+.66*billows)/(.134+.281*rise);
    float density=exp(-plume*plume)*toward*lift;
    float ashCover=smoothstep(.196,.756,.44+billows+.15*density);
    night=max(night,density*(.318+.599*ashCover)*(1.-smoothstep(.016,.389,d.y)*.72));
    vec2 q=d.xz/(.29+max(0.,d.y))*vec2(.155,.27)+time*.00084;
    float h=smoothstep(-.117,.635,d.y), c=cloud(q);
    // Thin green-blue washes of the sky, with an unpainted, light ground
    // showing through near the horizon. No hard solar disc.
    float haze=cloud(vec2(d.x+d.z*.35,d.y*2.)*.064+vec2(.1,c*.035));
    // Stretched nacre along the lower edge of the cloud, split into
    // smaller brush marks in the direction of the prevailing wind.
    vec2 wind=q*vec2(1.62,3.94)+vec2(.14*haze,.073*c);
    float scud=texture2D(grain,wind+vec2(-.0038,.00073)*time).b-.5;
    float wash=c+.18*(haze-.5)+.23*scud;
    float clouds=smoothstep(.37,.663,wash);
    float lining=smoothstep(.414,.554,wash)*(1.-smoothstep(.56,.72,wash));
    float fibre=texture2D(grain,vec2(d.y*1.27,d.x*.97+d.z*.43)).g-.5;
    vec3 base=mix(vec3(.928,.909,.776),vec3(.201,.467,.579),pow(h,.514));
    base+=vec3(.049,.047,.028)*day(x)+.075*(haze-.5)+.026*fibre;
    base=mix(base,vec3(.97,.955,.852),clouds*(.25+.285*h));
    base+=vec3(.061,.053,.037)*lining*clamp(.5+scud+fibre,0.,1.);
    base-=vec3(.038,.034,.016)*smoothstep(.5,.71,wash)*(.5-scud);
    float a=max(0.,dot(d,sun));
    base+=vec3(.98,.937,.854)*(.155*pow(a,6.)+.125*pow(a,32.));
    // Two strips of open sky on the left panel, clear of the flock
    // and of the golden shoots. The brushwork stays on the sphere
    // through head turns. Fade the blue into warm lead white below.
    float eden=day(cameraPosition.x)*(1.-smoothstep(-.46,.09,d.z));
    if(eden>0.){
      float level=smoothstep(.024,.364,d.y+.027*(haze-.5));
      vec2 flow=vec2(d.x+.29*d.z,d.y);
      float veil=texture2D(grain,flow*vec2(.79,1.47)).b-.5;
      float grainLine=texture2D(grain,flow*vec2(2.93,1.91)).g-.5;
      vec2 place=flow*vec2(3.72,2.25)+vec2(.185*veil,.03*c);
      float bend=abs(fract(place.x)-.5)*2.;
      float turn=abs(fract(place.x*.71+place.y*.28+.32)-.5)*2.;
      // Sample away from the black frame and from the pale seed-heads.
      // Mirror the edges of the sampled strip. A clamped row would
      // stretch the last stroke vertically over the lower sky.
      float arc=abs(fract((d.y-.024)*1.41+.021*veil+.5)-.5)*2.;
      float row=.913+.062*mix(arc,level,.16+.54*smoothstep(.38,.61,d.y))+.0025*veil;
      vec3 skyPaint=texture2D(westSky,vec2(.323+.062*bend,row)).rgb;
      vec3 second=texture2D(westSky,vec2(.54+.076*turn,row+.003*grainLine)).rgb;
      vec3 stain=mix(skyPaint,second,.46+.27*veil);
      vec3 paper=mix(vec3(.803,.784,.647),vec3(.391,.575,.652),level);
      paper=mix(paper,stain,.49+.15*level)+.066*veil+.043*grainLine+.023*scud;
      base=mix(base,paper,eden*.93);
    }
    // Reflected light in the plume sits above the actual town, so the
    // glow stays on the right bank when seen from the other wings.
    float fireline=exp(-pow(abs(d.y-.078-.15*billows)*6.2,2.));
    float pall=smoothstep(.26,.88,.501+billows+.41*(c-.44));
    vec3 smoke=mix(vec3(.214,.118,.087),vec3(.021,.034,.044),pow(h,.393));
    smoke+=vec3(.137,.169,.169)*(.86*pall+.34*clouds+.38*fibre);
    smoke+=vec3(.114,.143,.122)*lining*toward*(.48+scud);
    smoke*=1.-.31*smoothstep(.57,.83,wash+.36*billows);
    smoke+=vec3(.374,.141,.041)*fireline*(.31+.69*toward)*(.87-.76*pall);
    smoke+=vec3(.201,.256,.215)*exp(-2.66*abs(plume))*(.63+.63*ashCover)*toward;
    smoke=mix(smoke,vec3(.027,.033,.035),smoothstep(.38,.67,cloud(q*2.31+vec2(.1*drift,time*.0017)))*.48);
    gl_FragColor=vec4(grainy(mix(base,smoke,night)),1.);
   }`,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = 6
  function pigment(index) {
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      uniforms: { ...u, panel: { value: panels?.[index] } },
      vertexShader:
        vertexRig +
        arrivalVertex +
        individualVertex +
        coveVertex +
        `attribute vec3 art;attribute float wind;uniform float time;uniform mat4 sm;uniform float soulSeat;
      varying vec3 wp,norm,tint,uvInk,lightCoord,objectPoint,restAxis;
      #if defined(FIGURE) && defined(ARTICULATED)
        varying vec4 embroidery;
        varying vec4 flexion;
      #endif

      #ifdef FLIGHT
        attribute vec2 stroke;
        mat2 bend(float angle){
          float c=cos(angle), s=sin(angle);
          return mat2(c,s,-s,c);
        }
      #endif
      void main(){
       #ifdef COVE
         pigment=dye;materialUV=brush;paintUV=uv;
       #endif
       mat4 transform=modelMatrix;
       float gust=wind;
       #ifdef USE_INSTANCING
         transform=modelMatrix*instanceMatrix;
         float h=length(transform[1].xyz);
         gust*=h;
         #ifdef FLIGHT
           // Fold the hand first, then rotate the whole span at the shoulder.
           float side=sign(position.x);
           mat2 wrist=bend(side*stroke.y*step(.235,abs(position.x)));
           mat2 elbow=bend(side*stroke.x*step(.038,abs(position.x)));
           vec2 pivot=vec2(side*.235,.019);
           vec2 shift=elbow*(pivot-wrist*pivot);
           shift.x+=side*.038;
           shift-=elbow*vec2(side*.038,0.);
           transform[3]+=transform*vec4(shift,0.,0.);
           mat2 rot=elbow*wrist;
           transform*=mat4(vec4(rot[0],0.,0.),vec4(rot[1],0.,0.),vec4(0.,0.,1.,0.),vec4(0.,0.,0.,1.));
         #elif !defined(HILLS)
         float shrink=1.-smoothstep(13.,20.,distance(transform[3].xyz,cameraPosition));
         transform[0]*=shrink;transform[1]*=shrink;transform[2]*=shrink;
         #endif
       #endif
       #ifdef FEAST
         markOffering();
       #endif
       vec3 form=position;
       tint=color;
       #if defined(FLIGHT) && defined(USE_INSTANCING_COLOR)
         tint*=instanceColor;
       #endif
       #ifdef ARTICULATED
         transform*=deformation();
         form=individualShape(position);
         tint=individualDye(color,art.z);
         #ifdef FEAST
           tint=captiveGlaze(tint);
         #endif
       #endif
       vec4 p=transform*vec4(form,1.);
       #ifdef SOUL
         p.y=min(p.y,soulSeat);
       #endif
       p.x+=gust*(.68*sin(time*1.4+p.x*.64+p.z*.33)+.32*cos(time*2.18+p.z));
       restAxis=normal;
       objectPoint=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
       // The coat, torso and architectural volumes use non-uniform
       // scale. Transform normals by the inverse transpose of each axis.
       mat3 axes=mat3(transform);
       vec3 len2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
       wp=p.xyz;norm=axes*(normal/max(len2,vec3(.00000001)));uvInk=art;
       #if defined(FIGURE) && defined(ARTICULATED)
         embroidery=vec4(0.);
         flexion=vec4(0.);
         // Offset the original paint sample once per sitter, even when
         // neighbouring faces share a mesh. The palette is in bind space.
         if (bones[31][3].w<0.) flexion.zw=bones[31][1].xy*.47;
         // Local paint scale follows the sitter, including on enlarged
         // foreground figures. Only the backs of the bent hips and thighs
         // use the extra paint sample from the group with black birds.
         if(bones[31][3].w<0. && bones[31][2].z>.8) {
            float h=position.y-bones[31][2].x;
            float waist=smoothstep(-.39,-.21,h)*(1.-smoothstep(.21,.46,h));
            float rear=1.-smoothstep(-.021,.171,position.z-.46*h);
            flexion.xy=vec2(waist*rear,1./length(modelMatrix[1].xyz));
         }
         if(bones[31][3].w<0. && bones[27][2].w>1.5 && bones[27][2].w<2.5 && art.z==0.){
            float j=joints.x;
            if(j==1.||j==2.||j==13.||j==16.||j==19.||j==22.) {
              uvInk.z=-.38;
              vec4 spine=bones[31][2];
              float h=cos(spine.z)*(position.y-spine.x)+sin(spine.z)*position.z-position.x*bones[31][3].z;
              uvInk.xy=vec2(position.x-spine.y+.47*position.z,h);
              if(j==1.||j==2.)embroidery=bones[27][3];
            }
         }
       #endif
       lightCoord=(sm*p).xyz*.5+.5;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:
        atmosphere +
        firelight +
        `
    #ifdef CREATION
     uniform sampler2D incarnation;
    #endif
    #ifdef FEAST
     uniform sampler2D cauldron;
    #endif
    varying vec3 wp,norm,tint,uvInk,lightCoord,objectPoint,restAxis;
      #if defined(FIGURE) && defined(ARTICULATED)
        varying vec4 embroidery;
        varying vec4 flexion;
      #endif
      uniform vec3 sun;
    uniform sampler2D incarnate,glazes,varnish,panel,strokes,shadowMapTex,oil,bankTexture,riderShadow,footShadow;
    ${coveInk}
    uniform vec4 bankCoord;
    ${arrivalFragment}
    uniform float soulHem, soulSeat;
    uniform vec3 sink;
    uniform vec3 processionLights[2];
    uniform vec4 candle;
    uniform sampler2D nearShadow;
    uniform mat4 localMatrix;
    // Filtered depth comparison. The blocker distance broadens the penumbra
    // with separation, retaining contact at a foot or the edge of a lip.
    float penumbra(sampler2D field,vec3 uv,float bias,float width,float range){
      vec2 cell=1./vec2(textureSize(field,0));
      float gap=max(0.,uv.z-texture2D(field,uv.xy).r-bias);
      float scale=width*(.81+1.94*smoothstep(.0,.79,gap*range));
      float shade=0.;
      vec2 offset=vec2(.36,-.17);
      for(int i=0;i<12;i++){
        float z=texture2D(field,uv.xy+offset*cell*scale).x;
        shade+=smoothstep(bias,bias*1.56+.024/range,uv.z-z);
        offset=mat2(-.73737,.67549,-.67549,-.73737)*offset*1.142;
      }
      return shade/12.;
    }
    void main(){
     #ifdef FEAST
       float fleshValue=cinder();
     #endif
     // Long ridges cross all three wings. Use the same continuous wash
     // across each crest and let the low boundary mist stay in the valleys.
     float ridge=smoothstep(54.,78.,max(abs(wp.x),abs(wp.z-17.)));
     float bankX=wp.x+2.9*sin(.067*wp.z)+1.6*sin(.192*wp.z+.12*wp.x);
     float night=mix(hell(wp.x),smoothstep(20.,54.,bankX),ridge);
     float morning=mix(day(wp.x),1.-smoothstep(-54.,-21.,bankX),ridge);
     if(uvInk.z<-.5&&uvInk.z> -1.5&&distance(wp.xz,sink.xy)<sink.z)discard;
     vec3 view=cameraPosition-wp;
     float d=length(view);view/=d;vec3 n=normalize(norm);if(dot(n,view)<0.)n=-n;
     vec2 coord=uvInk.z<-.5?wp.xz:vec2(objectPoint.x+objectPoint.z*.67,objectPoint.y-objectPoint.z*.71);
     // Cross the first brush direction with a second glaze, fixed to the object.
     vec2 brush=coord*(uvInk.z<-.5?vec2(.078,.129):vec2(.46,.267));
     vec3 oil1=texture2D(oil,brush).rgb-.5;
     vec3 oil2=texture2D(oil,mat2(.81,.58,-.58,.81)*brush*.36+.27).rgb-.5;
     vec3 relief=oil1+oil2*.62;
     vec3 tangent=normalize(vec3(n.y,-n.x,0.)+vec3(.0001,0.,0.));
     vec3 slope=tangent*relief.x+cross(n,tangent)*relief.y;
     n=normalize(n+slope*(uvInk.z<-.5?.25:.156));

     // Three independent paint samples. Blend in the rest pose so a
     // turning head never slides under the grain. Mip filtering removes
     // the relief before a ridge falls below the size of a pixel.
     vec3 tile=objectPoint*.66;
     #ifdef FIGURE
       tile*=2.31;
     #elif defined(COAT)
       tile*=vec3(.83,2.1,1.43);
     #elif defined(COVE)
       tile*=1.56;
     #endif
     if(uvInk.z<-.5)tile*=.42;
     vec3 weights=restAxis*restAxis;
     weights*=weights;
     weights/=max(.00001,weights.x+weights.y+weights.z);
     vec3 fine=texture2D(varnish,tile.yz+.37).rgb*weights.x
              +texture2D(varnish,tile.xz+.16).rgb*weights.y
              +texture2D(varnish,tile.xy).rgb*weights.z;
     fine-=vec3(.532,.467,.5);
     float imprint=mix(fine.r,fine.b,uvInk.z<-.5?.91:.24);
     float raised=.0013;
     #ifdef FIGURE
       imprint=.65*fine.g+.35*fine.r;
       raised=.00028;
     #elif defined(COVE) || defined(COAT)
       imprint=fine.g*.68+fine.b*.32;
       raised=.00069;
     #endif
     #if defined(FIGURE) || defined(COAT)
       // Paint follows the rest pose across an elbow or a moving cheek.
       // Offset the brush by the underpainting to break the repeating tile.
       vec3 under=tile*vec3(.83,.72,.91)+.065*oil2;
       #ifdef LIGHTWEIGHT
         vec3 strokeTone=texture2D(glazes,under.xy+under.z*vec2(.51,-.71)).rgb-.5;
       #else
         vec3 strokeTone=texture2D(glazes,under.yz+.237).rgb*weights.x
            +texture2D(glazes,under.zx+.692).rgb*weights.y
            +texture2D(glazes,under.xy).rgb*weights.z-.5;
       #endif
       #ifdef COAT
         imprint=mix(imprint,strokeTone.b,.66);
       #else
         imprint=mix(imprint,mix(strokeTone.r,strokeTone.g,.5+.34*restAxis.x),.81);
       #endif
     #endif
     #ifdef FIGURE
       // Skin studies from the two sitters on the Eden panel. The
       // network of fissures, tonal scumble and red/ochre variation
       // are separate channels. Follow the resting surface at joints.
       // Broken strokes turn around the planes of the sitter. The
       // displacement comes from the ground layer, never from time or
       // screen position. Reuse the same samples in both detail modes.
       vec3 slip=vec3(flexion.zw,flexion.z-flexion.w);
       vec3 skinUV=objectPoint*vec3(5.58,4.74,5.29)+slip+.046*strokeTone;
       vec3 distemper=texture2D(incarnate,skinUV.xy+.11).rgb*weights.z
         +texture2D(incarnate,skinUV.zy+.33).rgb*weights.x
         +texture2D(incarnate,skinUV.xz+.71).rgb*weights.y-.502;
       #ifndef CREATION
         // Keep the crackle below the value of the brush strokes. Break
         // up the vertical repeat across a long thigh with a broader wash
         // that stays attached to the resting skin during articulation.
         vec2 lay=mat2(.86,.51,-.51,.86)*vec2(skinUV.x+.49*skinUV.z,skinUV.y-.64*skinUV.z);
         vec3 groundLake=texture2D(incarnate,lay*.327+.042*strokeTone.xy).rgb-.502;
         // Scumble crosses the long diagonal stroke. Break the yellow
         // ground with short red strokes without darkening the eyebrows.
         vec2 hatch=vec2(lay.x+.31*lay.y,lay.y-.19*lay.x)*vec2(.84,1.79);
         vec3 drag=texture2D(incarnate,hatch+.063*groundLake.bg).rgb-.502;
         distemper=distemper*vec3(.52,.59,.63)+groundLake*vec3(.18,.32,.46)
                     +drag*vec3(.08,.19,.23);
       #endif
       #ifdef CREATION
         // One field for paint in the large planes, one for the much
         // finer crackle. A muted fissure never replaces a feature of a face.
         float hairMask=1.-smoothstep(.01,.03,abs(uvInk.z+.22));
         float roseMask=smoothstep(.11,.32,tint.r-tint.g)*
                        (1.-smoothstep(.09,.19,tint.g-tint.b))*(1.-hairMask);
         // The old grain was scaled with the pedestal: one sheet of cracks
         // was repeated several times across a single cheek. Keep the size
         // of a brush stroke proportional to a head, including on the arms.
         vec3 small=skinUV*.38+vec3(.398,.193,.663);
         vec3 broken=texture2D(incarnate,small.zy).rgb*weights.x
                    +texture2D(incarnate,small.xz).rgb*weights.y
                    +texture2D(incarnate,small.xy).rgb*weights.z-.5;
         distemper=vec3(.74*broken.r,.26*distemper.g+.36*broken.g,.38*distemper.b+.62*broken.b);
         // Portrait coverage uses -.01 ... -.16. The hair marker is
         // -.22, embroidered cloth -.38 and terrain starts below -.5.
         float study=smoothstep(.01,.16,-uvInk.z)*step(-.17,uvInk.z);
         vec3 glaze=texture2D(incarnation,uvInk.xy).rgb-.502;
         distemper=mix(distemper,glaze,study*.84);
         raised=.000142;
       #endif
       if (flexion.y>0.) {
          // Blend pigment, not coordinates. The scales remain fixed
          // through the transition at the waist and down the legs.
          vec3 bentUV=objectPoint*flexion.y*vec3(2.18,1.97,2.07)+slip;
          float grain=texture2D(incarnate,bentUV.xy+.11).a*weights.z
             +texture2D(incarnate,bentUV.zy+.33).a*weights.x
             +texture2D(incarnate,bentUV.xz+.71).a*weights.y-.502;
          distemper.r=mix(distemper.r,grain,.89*flexion.x);
       }
       float flesh=smoothstep(.048,.217,tint.r)*(1.-smoothstep(.008,.132,tint.b-tint.r));
       // Remove the fabric weave only on exposed skin.
       flesh*=smoothstep(.036,.11,abs(uvInk.z+.38));
       #ifdef CREATION
         flesh*=(1.-hairMask)*(1.-roseMask);
       #endif
       imprint=mix(imprint,distemper.r+.16*distemper.g,.51*flesh);
     #endif
     // Recover the slope in world units from screen derivatives. No
     // precomputed tangents or discontinuity at a projection seam.
     vec3 dx=dFdx(wp),dy=dFdy(wp);
     vec3 r1=cross(dy,n),r2=cross(n,dx);
     float det=dot(dx,r1);
     vec3 grad=(r1*dFdx(imprint)+r2*dFdy(imprint))*sign(det)*raised;
     float detail=1.-smoothstep(3.,17.,d);
     n=normalize(n-grad*detail/max(max(abs(det),.000000001),length(grad)*5.));
     vec3 mark=texture2D(strokes,coord*vec2(.39,.31)).rgb-.5;
     #ifdef COVE
     vec3 tint0=coveColor(n,coord);
     #else
     vec3 tint0=tint;
     if(uvInk.z>0.){
       vec3 layer=texture2D(panel,uvInk.xy).rgb;
       #ifdef CREATION
         // Suppress greens from the meadow near painted contours.
         float cover=1.-smoothstep(.24,.64,length(tint-layer));
         tint0=mix(tint,layer,cover*uvInk.z*mix(.38,.68,roseMask));
       #else
         tint0=mix(tint,layer,uvInk.z);
       #endif
     }
     #endif
     float streak=texture2D(grain,coord*vec2(.28,.58)).g-.5;
     float facing=max(0.,dot(n,sun));
     vec3 local=(localMatrix*vec4(wp,1.)).xyz*.5+.5;
     vec3 diff=abs(local-.5);
     float blend=1.-smoothstep(.356,.482,max(max(diff.x,diff.y),diff.z));
     float grazing=1.-facing;
     float globalShade=0.,nearShade=0.;
     if(blend<1.)globalShade=penumbra(shadowMapTex,lightCoord,.00016+.00039*grazing,.79,354.);
     #ifdef FIGURE
       // Bias by one anatomical surface texel to avoid alternating between
       // front and back of a moving eyelid or hand. Keep the brush texture.
       float texel=22./float(textureSize(nearShadow,0).x);
       vec3 delta=(localMatrix*vec4(n*texel*(.72+.43*grazing),0.)).xyz*.5;
       if(blend>0.)nearShade=penumbra(nearShadow,local+delta,.00020+.00039*grazing,1.24,72.);
     #else
       if(blend>0.)nearShade=penumbra(nearShadow,local,.00012+.00029*grazing,1.52,72.);
     #endif
     float shade=mix(globalShade,nearShade,blend);
     #ifdef ARTICULATED
       // The far atlas is a static exposure. Keep only broad occlusion
       // from it as a figure walks out of the live shadow frustum.
       shade=mix(globalShade*.52,nearShade,blend);
     #endif
     float edge=clamp(1.-abs(dot(n,view)),0.,1.);
     float skyLight=.5+.5*n.y;
     float goldLight=max(0.,dot(-view,sun));
     float foliage=smoothstep(.07,.27,tint0.g-tint0.b)*smoothstep(-.035,.08,tint0.g-tint0.r);
     // Overcast skylight above and a weaker, warm reflection from the
     // meadow below. Diffuse wrap gives the shared day palette a soft edge.
     float direct=clamp((dot(n,sun)+.278)/1.278,0.,1.);
     float shadowCloud=smoothstep(.28,.73,cloud((wp.xz+vec2(1.1,.44)*wp.y)*.013+time*.0017));
     float lit=pow(direct,.85)*(1.-shade*.81)*(.78+.265*shadowCloud);
     vec3 ambient=mix(vec3(.548,.449,.359),vec3(.781,.862,.925),skyLight);
     ambient+=vec3(.04,.031,.019)*(1.-facing);
     vec3 light=ambient+vec3(.471,.411,.326)*lit;
     light+=morning*vec3(.027,.036,.029);
     light-=vec3(.096,.079,.057)*shade;
     vec3 heatRay=normalize(vec3(.14,.14,-1.));
     float heat=pow(max(0.,dot(n,heatRay)),1.46);
     float flames=.89+.092*sin(wp.x+time*2.6)+.061*sin(time*5.38+wp.z*3.);
     float city=1.-smoothstep(-47.,-12.,wp.z);
     vec3 fire=vec3(1.34,.54,.133)*(heat+.074)*flames*(.74+.55*city);
     light=mix(light,vec3(.38,.426,.51)+.38*lit+.104*n.y+fire,night);
     // Warm glints on the jug, the low bevel and the faces behind it.
     // The wick follows the hand and wax. Its fourth component is the
     // live strength, locked to simulation time even when the camera moves.
     vec3 taper=candle.xyz-wp;
     float range2=dot(taper,taper);
     if(range2<12.25){
       vec3 ray=taper*inversesqrt(max(range2,.0001));
       float directWax=max(0.,dot(n,ray));
       float roll=(1.-smoothstep(2.25,6.25,range2))/(.87+1.47*range2);
       float reflected=pow(max(dot(reflect(-ray,n),view),0.),22.)*directWax;
       vec3 warm=vec3(1.,.552,.219)*candle.w*roll;
       // Light reflected by the oak reaches the gambler and the white
       // hood without blowing out the fingers next to the flame.
       float wash=1.-smoothstep(1.25,12.25,range2);
       light+=vec3(.271,.183,.098)*wash*(.62+.38*n.z);
       light+=warm*(.173+.926*directWax+.18*max(0.,-n.y));
       tint0+=vec3(1.,.846,.471)*.125*reflected*candle.w/(.48+range2);
     }
     // In the narrow tier behind the hands only the upper faces catch
     // the fire. Fade the reflected light into the dark timber below.
     vec3 tier=wp-vec3(40.67,3.48,40.414);
     if(abs(tier.x)<4.3 && abs(tier.z)<3.7 && abs(tier.y)<3.25){
       vec2 board=mat2(.994,.1098,-.1098,.994)*tier.xz;
       float row=(1.-smoothstep(2.59,3.56,abs(board.x+.68)))*
          (1.-smoothstep(1.08,2.56,abs(board.y-.55)))*
          (1.-smoothstep(2.18,3.17,abs(tier.y)));
       float heightInRow=tier.y+.21*board.y;
       float upper=smoothstep(1.24,1.98,heightInRow+.075*streak);
       float lip=smoothstep(.23,.93,dot(n,vec3(.61,.52,.59)));
       float depth=1.-smoothstep(.34,2.01,board.y);
       light*=1.-row*(.49+.13*depth-.21*upper);
       light+=row*upper*(.21+.79*lip)*vec3(.47,.28,.118)*(.94+.06*flames);
     }
     // The bank beneath the mirror has a diagonal edge of warm ochre.
     // Keep the legs in its shadow and pick out the ivory faces and mail.
     vec3 pack=wp-vec3(57.52,.91,36.12);
     if(abs(pack.x)<4. && abs(pack.z)<3.8 && pack.y<3.55){
       float pool=1.-smoothstep(5.,14.,dot(pack.xz,pack.xz));
       float bank=pack.z-.47*pack.x+.13*streak;
       if(abs(uvInk.z+1.)<.002){
         float edge=smoothstep(.25,.74,bank);
         vec3 earth=mix(vec3(.096,.031,.014),vec3(.369,.205,.054),edge);
         float under=1.-smoothstep(.08,.91,abs(pack.z));
         tint0=mix(tint0,earth*(1.+.32*mark.r+.15*streak-.42*under),.87*pool);
       }
       vec3 fromHead=pack-vec3(1.22,.48,0.);
       float glow=1.-smoothstep(.04,2.36,dot(fromHead,fromHead));
       float fall=1.-smoothstep(.17,1.43,bank-.85*pack.y);
       light*=1.-.33*pool*(1.-fall)*(1.-smoothstep(.53,1.17,pack.y));
       light+=vec3(.41,.262,.128)*glow*(.69+.19*n.x+.12*n.y);
       float high=pow(max(dot(n,normalize(view+vec3(.61,.82,.31))),0.),12.);
       light+=vec3(.284,.259,.207)*high*pool*smoothstep(.64,1.28,pack.y)*(1.-smoothstep(2.65,3.55,pack.y));
     }
     // Reflected colour of the ivory drumhead and the two maple cases.
     // Local pools taper off before the ice and leave the skyline black.
     if(wp.x>40. && wp.x<64. && wp.z>12. && wp.z<26. && wp.y>1.){
       vec3 harp=(wp-vec3(44.9,7.36,16.65))*vec3(.93,.66,1.13);
       vec3 wheel=(wp-vec3(51.3,9.7,21.33))*vec3(.93,.57,1.07);
       vec3 skin=wp-vec3(55.83,2.66,21.38);
       float maple=max(1.-smoothstep(2.,15.,dot(harp,harp)),1.-smoothstep(3.,18.,dot(wheel,wheel)));
       float drum=1.-smoothstep(1.,6.8,dot(skin,skin));
       light+=vec3(.31,.183,.081)*maple*(.67+.34*n.z-.21*n.x);
       light+=vec3(.149,.194,.239)*drum*(.7+.31*n.z-.19*n.y);
     }
     // Two moving flames, shared by the ivory, the masks and the
     // uncovered figures. Keep the pool of light on the upper plate.
     if(wp.y>11.12 && wp.y<16.6 && abs(wp.x-53.03)<8.2 && abs(wp.z+7.92)<8.2){
       for(int i=0;i<2;i++){
         vec3 ray=processionLights[i]-wp;
         float d2=dot(ray,ray);
         float wick=.98+.064*sin(time*15.+float(i))+.033*cos(time*21.);
         float wrap=max(0.,.12+dot(ray,n)*inversesqrt(.001+d2));
         float amber=wick*wrap*(1.-smoothstep(2.87,8.2,d2))/(.23+d2);
         light+=amber*(i==0?vec3(.92,.475,.119):vec3(.36,.158,.046));
       }
     }
     // The two short tallow flames are in front of the faces. Their
     // reflected amber also washes the cups and the umber half-shell.
     vec3 alcove=wp-vec3(51.48,7.11,-3.08);
     if(dot(alcove,alcove)<8.41){
       float amber=0.;
       for(int k=0;k<2;k++){
         float i=float(k);
         vec3 ray=vec3(-.706+i*1.482,.058-.081*i,.022-.052*i)-alcove;
         float d2=dot(ray,ray);
         float wick=.96+.085*cos(time*8.1+i)+.05*sin(time*4.27);
         amber+=wick*(.16+max(.0,dot(n,ray)*inversesqrt(.001+d2)))/(.42+d2);
       }
       amber*=1.-smoothstep(3.61,8.41,dot(alcove,alcove));
       // Light falls off under the overhanging shell. Keep the candle
       // bright relative to the wall, with a narrow pool on the tabletop.
       float inside=(1.-smoothstep(1.97,2.87,abs(alcove.x)))*
         (1.-smoothstep(.54,1.26,alcove.z))*(1.-smoothstep(1.06,1.97,abs(alcove.y)));
       light*=1.-inside*(.47+.24*smoothstep(-.21,1.1,-alcove.z));
       light+=vec3(.54,.208,.061)*amber;
     }
     #ifndef FIGURE
     // Fine occlusion where the crockery meets the boards. The local
     // coordinates match the drawn floor, shelf and table in the egg.
     if(abs(alcove.y+.665)<.39 && abs(alcove.z+.75)<1.64 && abs(alcove.x+1.92)<3.76 && n.y>.62){
       vec3 q=(wp-vec3(52.08,0.,-7.92))/.95;
       float stain=0.;
       if(abs(q.y-6.6985)<.004){
         vec2 jug=(q.xz-vec2(-4.25,3.62))*vec2(7.1,9.6);
         vec2 knees=(q.xz-vec2(-5.32,3.42))*vec2(1.5,1.87);
         vec2 barrel=(q.xz-vec2(-3.54,3.32))*vec2(1.19,2.31);
         stain=.58*exp(-dot(jug,jug))+.62*exp(-dot(knees,knees))+.68*exp(-dot(barrel,barrel));
       } else if(abs(q.y-7.1685)<.004){
         float x=clamp(floor((q.x+1.88)/.843+.5),0.,3.);
         vec2 foot=(q.xz-vec2(-1.88+.843*x,5.106))*vec2(9.,13.);
         vec2 dish=(q.xz-(q.x<-.6?vec2(-1.375,5.118):vec2(.185,5.063)))*7.;
         stain=.72*exp(-dot(foot,foot))+.64*exp(-dot(dish,dish));
       } else if(abs(q.y-6.412)<.004){
         float dx=clamp(floor((q.x+1.88)/.843+.5),0.,3.);
         vec2 seat=(q.xz-vec2(-1.88+.843*dx,4.006))*vec2(2.7,3.6);
         stain=.53*exp(-dot(seat,seat))+.32*(1.-smoothstep(.19,.67,abs(q.z-5.07)));
       }
       light*=1.-min(.82,stain);
     }
     #endif
     float tooth=mark.b*.51+mark.g*.33+streak*.12+relief.z*.26;
     #ifdef COVE
       // The scan carries fine brush marks and painted midtones. Keep the
       // same incident light and shadow maps, with less surface grain.
       float glaze=abs(pigment.a);
       tooth*=mix(.56,.24,glaze);
       light+=glaze*vec3(.054,.036,.019)*(1.-lit)*(.94-.62*shade);
       light+=vec3(.076,.054,.027)*pow(edge,2.)*(1.-shade);
     #endif
     #ifdef COAT
       // Short broken strokes along the lay of the hair. Use bind space
       // so that the coat follows the moving animal and stays put at rest.
       vec2 fur=vec2(objectPoint.x+.47*objectPoint.z,objectPoint.y-.38*objectPoint.z);
       fur.y+=.081*sin(fur.x*5.+fur.y*3.)+.015*oil1.r;
       vec2 fibre=texture2D(grain,fur*vec2(.189,1.67)).rg-.5;
       tooth=.086*mark.b+.062*mark.g+.036*streak+relief.z*.091+fibre.x*.244+fibre.y*.131;
       light+=vec3(.089,.061,.047)*pow(edge,2.)*(1.-shade);
       light+=vec3(.047,.039,.025)*(1.-lit)*skyLight;
     #endif
     #ifdef FIGURE
       // A soft warm terminator, with a cooler glaze in the reflected sky.
       float diffuseWrap=clamp((dot(n,sun)+.395)/1.395,0.,1.);
       float scatter=max(0.,diffuseWrap-facing)*(1.-shade*.52);
       light+=vec3(.36,.177,.106)*scatter;
       light+=vec3(.049,.061,.073)*max(0.,dot(n,normalize(vec3(.6,.51,.7))))*(1.-lit);
       tooth=mark.b*.066+streak*.042+relief.z*.09;
       light+=vec3(.027,.018,.015)*pow(max(0.,dot(n,view)),2.);
       light-=vec3(.012,.016,.02)*grazing;
       light+=vec3(.085,.061,.044)*(1.-lit)*(.71+.29*skyLight);
       // Roll off highlights on the lime-white ground before display clipping.
       light-=max(vec3(0.),light-vec3(.951,.929,.943))*vec3(.52,.368,.229)*(1.-night);
       light*=mix(vec3(.982,.995,1.007),vec3(1.),night);
     #endif
     #if defined(FIGURE) || defined(COVE) || defined(SOUL)
       // Signed bending of the original, unbumped sculpture. A concave
       // fold carries a warm earth glaze, a raised plane catches chalk.
       // Use the rest frame so the marks follow a moving cheek or hip.
       vec3 ex=dFdx(objectPoint), ey=dFdy(objectPoint);
       vec3 axis=restAxis*inversesqrt(max(.00001,dot(restAxis,restAxis)));
       float footprint=dot(ex,ex)+dot(ey,ey);
       float bend=(dot(ex,dFdx(axis))+dot(ey,dFdy(axis)))/max(1.e-10,footprint);
       float bodyPaint=detail*(1.-smoothstep(.00014,.0014,footprint));
       #if defined(FIGURE)
         bodyPaint*=flesh;
       #elif defined(COVE)
         bodyPaint*=smoothstep(4.5,4.99,materialUV.z);
       #endif
       float turning=bend/(18.+abs(bend));
       light+=bodyPaint*(vec3(.061,.052,.035)*max(0.,turning)*(.4+.6*lit)
                          +vec3(.121,.158,.143)*min(0.,turning));
     #endif
     #ifdef FIGURE
       // Pale lead-white scumbling on lit planes, a trace of umber and
       // lake pigment underneath. Modulate the warm and cool layers separately.
       float scumble=strokeTone.r-strokeTone.g;
       light+=detail*scumble*mix(vec3(.029,-.016,-.045),vec3(.055,.022,-.011),lit);
       tooth+=imprint*.164*detail;
       // Narrow umber fissures register most on the lead-white ground.
       // Let the pale planes stay cool and the hollows catch red lake.
       float fineMask=detail*flesh;
       float crack=max(0.,-distemper.r-.105);
       tooth=mix(tooth,.074*imprint+.116*distemper.g+.031*streak-.259*crack,fineMask);
       // Translucent red lake on the turning planes and thin, cooler
       // dry-brush marks over the highlights. Retain the ochre underneath.
       vec3 lake=mix(vec3(.118,.012,-.074),vec3(.063,.018,-.041),lit);
       vec3 chalk=mix(vec3(.031,.019,.008),vec3(.057,.057,.048),lit);
       light+=fineMask*(lake*distemper.b+chalk*distemper.g);
       light-=fineMask*crack*vec3(.014,.049,.061);
       #ifdef CREATION
         // Cool, thin lead white across the plane facing the sky; a
         // warmer ground showing through beside the turning contour.
         float soft=1.-smoothstep(.18,.92,lit);
         float stroke=strokeTone.g-.53*strokeTone.r;
         float brokenEdge=clamp(soft*.73+.28*edge+.26*stroke,0.,1.);
         vec3 undercoat=mix(vec3(.014,.026,.04),vec3(.031,-.012,-.021),brokenEdge);
         light+=fineMask*(undercoat+.06*stroke+.028*oil2.g);
         // Lead white softens sharp planes without flattening the mouth
         // or painting a second eye over the articulated lids.
         float veil=study*detail;
         light=mix(light,vec3(.96,.96,.91),veil*.205);
         tooth+=veil*(.61*glaze.r+.18*glaze.g);
         light+=veil*glaze.b*vec3(.195,-.067,-.109);
         light+=fineMask*vec3(.004,.023,.038);
         light-=fineMask*shade*vec3(.046,.081,.103);
         // Hair has a fine light combed through a broader lock. Fade
         // each frequency independently as its strokes become subpixel.
         float across=uvInk.x*6.2831853;
         float along=uvInk.y;
         float lockTurn=across*62.+2.7*sin(5.*along+7.*across);
         float filament=across*283.+3.6*sin(7.*along+4.*across);
         float stria=sin(lockTurn)*(1.-smoothstep(.6,3.14,fwidth(lockTurn)));
         float gold=pow(.5+.5*cos(filament),4.)*(1.-smoothstep(.5,3.14,fwidth(filament)));
         float sheenBand=pow(.5+.5*sin(24.*along+3.*sin(lockTurn*.22)),3.);
         float strand=hairMask*detail;
         tooth+=strand*(.118*stria+.19*gold+.053*sheenBand);
         light+=strand*vec3(.235,.169,.069)*(.15+gold+sheenBand*.67)*(.33+.67*skyLight);
         // Rosy fabric catches a long broken stroke down the folds.
         vec2 wool=objectPoint.xy*vec2(9.3,1.65)+objectPoint.z*vec2(6.9,.36);
         float nap=texture2D(glazes,wool+.035*oil1.xy).g-.5;
         tooth+=roseMask*detail*(.136*nap+.08*stroke);
         light+=roseMask*vec3(.029,.01,.017)*(.8+edge);
       #endif
       light*=mix(vec3(1.),vec3(.964,.994,.957),fineMask*(1.-night));
     #elif defined(COAT)
       tooth+=imprint*.174*detail;
       light+=detail*vec3(.042,.013,-.022)*strokeTone.g;
     #else
       tooth+=imprint*.123*detail;
     #endif
     #ifdef FIGURE
       #ifdef ARTICULATED
       // The weave moves with the ribs. Filter the narrow silk threads
       // independently so that the braid survives without sparkling.
       float mantleMask=1.-smoothstep(.012,.051,abs(uvInk.z+.38));
       vec2 materialUV=uvInk.xy;
       float weaveWidth=length(fwidth(materialUV));
       if(mantleMask>.01 && detail>.01) {
         float warp=sin(96.*materialUV.x+7.*materialUV.y+2.4*mark.b);
         float weft=cos(342.*materialUV.y+warp*.65)*sin(388.*materialUV.x);
         float nap=texture2D(oil,coord*vec2(2.17,.7)).r-.5;
         float closeThread=1.-smoothstep(.002,.011,weaveWidth);
         tooth+=mantleMask*detail*(.09*warp+.38*nap+.15*weft*closeThread);
         light+=mantleMask*detail*vec3(.116,.089,.064)*edge*(.91+.49*nap);
         if(embroidery.w>.45) {
           // Bone, pewter and gold. A woven band follows the waist,
           // the second traces the turn at the foot of the neck.
           float axis=materialUV.x;
           float y=materialUV.y;
           float centre=min(abs(y-.187-.004*warp),abs(y-.532+.026*cos(11.*axis)));
           float aa=clamp(.76*weaveWidth,.0007,.009);
           float width=.022;
           float rim=1.-smoothstep(.001,.001+aa,abs(centre-width));
           float u=abs(fract(20.*axis)-.5);
           float v=centre/.018;
           float emblem=abs(v-.23-.16*sin(119.*axis));
           if(embroidery.w>1.5)emblem=abs(v+u*1.84-.91);
           if(embroidery.w>2.5)emblem=abs(v-.45);
           if(embroidery.w>3.5)emblem=length(vec2(u*1.6,v*.8))-.14;
           float stitch=1.-smoothstep(.07,.12+aa*34.,emblem);
           float braid=.79*rim+.73*stitch*(1.-smoothstep(.009,.023,weaveWidth));
           tint0=mix(tint0,embroidery.rgb*(.89+.14*warp+.16*weft*closeThread),
             clamp(braid*detail*mantleMask,0.,1.));
         }
       }
       #endif
       // Near the fire the amber light grazes the shoulders. A weaker
       // blue bounce from the water separates the shadow side of a face.
       float coals=night*(1.-smoothstep(-33.,-19.,wp.z));
       if(coals>.0){
         float mantle=1.-smoothstep(.01,.053,abs(uvInk.z+.38));
         float rim=edge*edge;
         float glow=.42+.49*max(.0,dot(n,normalize(vec3(-.58,.34,.41))));
         light+=coals*(vec3(.47,.253,.082)*glow*flames+vec3(.101,.115,.144)*(.65-n.y*.35));
         light+=coals*rim*flames*vec3(.81,.367,.134);
         if(mantle>.0){
           vec2 warp=coord*vec2(31.,13.);
           float pleat=sin(warp.x+.9*sin(warp.y+2.*mark.b)+streak*.57);
           float nap=texture2D(oil,coord*vec2(3.17,.77)).r-.5;
           tooth+=mantle*detail*(.11*pleat+.31*nap);
           light+=mantle*vec3(.31,.24,.189)*rim*(.84+nap);
         }
       }
     #endif
     vec3 c=tint0*light*(1.+tooth)+.026*streak;
     // Broad cool reflection of the vault, interrupted by the warm
     // shadow side of a fold. Keep the warm point highlight separate.
     float turn=1.-abs(dot(n,view));
     float vault=smoothstep(-.23,.68,reflect(-view,n).y);
     float sheen=vault*(.17+.83*turn*turn)*(1.-.7*shade);
     vec3 skyTint=mix(vec3(.091,.141,.165),vec3(.047,.084,.124),night);
     c+=skyTint*sheen*(1.-c)*(.48+.52*skyLight);
     float wax=pow(max(0.,dot(normalize(view+sun),n)),36.);
     float glint=(.072+.104*foliage)*wax*(1.-shade);
     #ifdef FIGURE
       glint=mix(glint*.396,glint*.76,smoothstep(.4,.86,tint0.g));
       // Broken silver on wet shoulders and hair, below the splash line.
       if(wp.y<.62 && abs(wp.x-51.05)<1.47 && abs(wp.z-.12)<.9){
         float wet=1.-smoothstep(.093,.54,wp.y+.131*mark.b);
         c*=mix(vec3(1.),vec3(.72,.802,.838),wet);
         c+=vec3(.147,.183,.189)*wet*(.64*sheen+.56*wax+.22*edge);
       }
     #endif
     c+=vec3(1.,.863,.641)*glint;
     c*=1.-.256*smoothstep(.71,1.,edge);
     c+=mix(vec3(.81,.874,.784),vec3(1.,.61,.24),night)*pow(edge,3.)*(.056+.24*night)*(.42+lit+heat+goldLight);
     // At the span the fire is behind the column. The rear rank falls
     // into a common shadow. Only broken strokes on the leading edges of
     // metal, manes and brows catch light reflected off the river.
     if(abs(wp.z+43.8)<1.3 && abs(wp.x-49.44)<5.7){
       vec3 span=wp-vec3(49.44,1.565,-43.8);
       float mask=(1.-smoothstep(.86,1.28,abs(span.z)))*
             (1.-smoothstep(5.17,5.65,abs(span.x)))*
             smoothstep(-.25,.02,span.y)*(1.-smoothstep(2.09,2.59,span.y));
       float front=smoothstep(-.27,.22,span.z);
       float high=smoothstep(.26,.87,span.y+.04*mark.r);
       float stroke=clamp(.74+.61*mark.g+.43*streak,.17,1.2);
       float rim=smoothstep(.22,.94,dot(n,vec3(-.62,.74,.26))+.14*mark.r);
       float bright=smoothstep(.14,.51,max(tint0.r,tint0.g));
       float returnLight=high*front*stroke*(.58+1.3*rim)*bright;
       float low=.16+.18*high;
       vec3 reflected=c*mix(low,.54+.48*high,front);
       reflected+=tint0*returnLight*vec3(.81,.79,.56);
       reflected+=rim*high*stroke*(.054+.049*front)*vec3(1.,.79,.45)*flames;
       // At walking distance pick up the river side of the back row,
       // leaving the distant silhouette and the forward file intact.
       float rear=(1.-smoothstep(2.8,6.,d))*(1.-front)*smoothstep(.13,.47,span.y);
       float bounce=smoothstep(.05,.96,dot(n,vec3(-.72,.46,-.49))+.11*mark.r);
       reflected+=rear*stroke*(vec3(.07,.052,.033)*bounce+(.14+.37*bounce)*tint0+rim*vec3(.064,.052,.042));
       // A sliver of the western blaze reaches the three faces at the
       // end of the span. It falls off before the mounted file.
       float west=rear*(1.-smoothstep(-3.3,-2.76,span.x));
       float reflectedFire=smoothstep(-.23,.95,dot(n,vec3(.49,.38,-.78))+.23*mark.r);
       reflected+=west*stroke*reflectedFire*(.41*tint0+vec3(.075,.05,.027)*flames);
       // On the near lip only the warm paint catches the reflection.
       // The two short strokes remain in the stone as the light flickers.
       float lip=smoothstep(.92,.99,span.z)*(1.-smoothstep(.0,.05,span.y));
       reflected+=lip*bright*tint0*vec3(.95,.79,.42)*(.76+.22*stroke+.26*flames);
       reflected-=.61*max(reflected-vec3(.81),vec3(0.));
       c=mix(c,reflected,mask);
     }
     c+=foliage*vec3(.22,.174,.027)*(1.-night)*(1.-shade)*pow(goldLight,3.)*(1.-facing);
     if(uvInk.z<-.5){
      if(uvInk.z< -1.5)c=tint0*(1.+.18*sin(time*4.+wp.x)+.091*sin(time*6.4+wp.z));
      else {
       float stain=cloud(wp.xz*.21);
       vec2 bank=texture2D(bankTexture,(wp.xz+bankCoord.xy)*bankCoord.zw).rg;
       float moving=texture2D(riderShadow,(wp.xz+vec2(24.1,29.6))/vec2(51.2,25.6)).x;
       float stepShade=texture2D(footShadow,(wp.xz+vec2(76.,56.))/vec2(152.,112.)).x;
       c*=1.-.438*max(max(moving,stepShade),bank.g);
       float flecks=texture2D(oil,wp.xz*vec2(.41,.871)+relief.rg*.073).b-.5;
       float field=cloud(wp.xz*vec2(.064,.12));
       c*=.537+.466*stain+.216*field+.084*mark.r+.226*flecks;
       float moss=smoothstep(.38,.67,field+stain*.19-.096);
       c=mix(c,c*vec3(.763,.925,.817)+vec3(.022,.019,.004),moss*(1.-night));
       c*=1.+.124*(cloud(wp.xz*.036+vec2(stain*.051,time*.002))-.52)*(1.-night);
       c+=vec3(.024,.018,.011)*(1.-night)*smoothstep(.22,.68,wp.y);
       c+=vec3(.031,.027,.002)*smoothstep(.12,.397,streak+flecks);
       // Thin yellow glazes follow the turf in the west. Sample the
       // existing brushwork at a longer scale so patches still resolve
       // behind the figures. Keep the wet edge and riverbed cool.
       float edenTurf=day(wp.x)*smoothstep(.06,.65,wp.y)*smoothstep(-52.,-39.,wp.z);
       if(edenTurf>0.){
         vec2 weave=wp.xz*vec2(.043,.126)+.034*oil2.xy;
         vec3 drag=texture2D(strokes,weave).rgb-.5;
         float bristle=texture2D(varnish,vec2(weave.x+.18*weave.y,weave.y)*1.73).b-.5;
         float scumble=.37*drag.b+.26*drag.g+.27*bristle+.08*mark.r;
         vec3 earth=c*mix(vec3(.955,.802,.786),vec3(.986,.894,.693),smoothstep(.12,.71,c.g));
         earth*=1.+scumble;
         earth+=vec3(.045,.032,.009)*smoothstep(.092,.24,scumble);
         c=mix(c,earth,edenTurf);
       }
       c*=.43+.57*smoothstep(-.18,.53,wp.y);
       c+=vec3(.13,.107,.056)*exp(-abs(wp.y)*11.);
       if (wp.z > 51.) {
         // Two broken streaks of pale soil. Keep the centre grassy in
         // places, with an irregular margin worn into the rolling turf.
         float lateral=abs(uvInk.x+.22*relief.r+.32*(field-.5));
         float worn=1.-smoothstep(.24,1.46,lateral+.37*(stain-.5)+.22*flecks);
         float tread=worn*(.8+.18*sin(11.*lateral+field*4.)+.36*flecks);
         vec3 earth=vec3(.749,.597,.323)*(.77+.41*field+.27*flecks+.12*mark.r);
         earth*=.67+.33*lit;
         c=mix(c,earth,tread*smoothstep(51.,57.,wp.z)*.88);
         float cut=smoothstep(.22,.53,1.-norm.y+.1*stain);
         float silt=.5+.5*sin(wp.y*11.+wp.x*1.33+stain*6.+flecks*3.);
         vec3 loam=mix(vec3(.31,.257,.147),vec3(.69,.583,.376),.63*field+.37*silt);
         loam*=.62+.45*lit+.31*flecks;
         c=mix(c,loam,cut*uvInk.y*.74*(1.-night));
       }
      }
     }
     if(night>.0){
       float cold=1.-smoothstep(4.,23.,wp.z);
       float court=1.-smoothstep(5.,19.,length((wp.xz-sink.xy)*vec2(.73,.99)));
       if(uvInk.z<-.5 && uvInk.z> -1.5){
         vec2 bed=wp.xz*.071;
         float hill=cloud(bed+relief.xy*.121);
         float beam=exp(-pow(abs(wp.x-51.+3.2*sin(.347*wp.z))*0.077,2.));
         vec3 ochre=mix(vec3(.169,.089,.053),vec3(.813,.535,.269),hill);
         vec3 earth=mix(ochre,vec3(.053,.061,.051)+hill*.053,cold);
         earth*=.72+.386*beam+.245*lit;
         c=mix(c,earth*(.91+tooth*1.36-.493*shade),night*.568);
         c+=vec3(.206,.119,.027)*smoothstep(35.,49.,wp.z)*beam*night;
       }
       c*=mix(vec3(1.),vec3(.72,.831,.903),night*cold);
       // The open ice throws a cool bounce under the projecting plate.
       float iceLight=1.-smoothstep(5.,14.,length(wp.xz-vec2(53.,-6.)));
       float reflected=.48+.52*max(0.,dot(n,normalize(vec3(-.48,-.42,.82))));
       c+=tint0*vec3(.464,.471,.421)*iceLight*reflected*smoothstep(.5,4.2,wp.y);
       c*=1.-night*(.22*shade+.19*(1.-court));
       c+=night*vec3(.086,.092,.093)*pow(edge,2.)*cold;
       vec3 delta=wp-vec3(sink.x,4.97,sink.y);
       float alcove=(1.-smoothstep(1.45,6.71,length(delta.xz)))*smoothstep(-4.96,-4.26,delta.y);
       float cool=pow(max(0.,dot(n,normalize(-delta))),1.43);
       c*=1.-.319*alcove*smoothstep(2.0,4.76,delta.z+4.)*(1.-smoothstep(-2.,1.5,delta.y));
       c+=vec3(.106,.147,.198)*cool*alcove;
       c+=vec3(.31,.141,.043)*max(0.,dot(n,normalize(vec3(-.75,.541,.725))))*alcove;
     }
     #ifdef THRONE
       // Cool reflected light on the blue breast and wrists. The
       // red stitches, gold and ivory keep the colour of the brazier.
       float blue=smoothstep(.038,.21,tint.b-tint.r)*smoothstep(8.18,8.97,objectPoint.y);
       float blueEdge=smoothstep(-.31,.83,dot(n,vec3(.47,.73,.49)));
       vec3 lapis=c*vec3(.52,.94,1.09)+vec3(.006,.044,.094)*blueEdge*(1.-.58*shade);
       c=mix(c,lapis,blue);
     #endif
     #ifdef FEAST
       if(abs(uvInk.z+.22)<.001){
         // Original at 39137 px, rect (37200,13460) to (38100,14360).
         // Paint only the curved wall. Exclude the painted foot, as its
         // raised socket and blade are modelled and have their own relief.
         vec2 q=objectPoint.xy-vec2(.783,1.407);
         vec2 tex=vec2(.536,.505)+q*vec2(.413,.422);
         vec2 fin=tex-vec2(.747,.635);
         float shoe=smoothstep(.047,.084,length(vec2(fin.x-fin.y,.53*(fin.x+fin.y))));
         float wall=smoothstep(.02,.48,objectPoint.z)*(1.-smoothstep(.88,1.,length(q)));
         vec3 enamel=texture2D(cauldron,tex).rgb;
         float gleam=pow(max(0.,dot(n,normalize(view+vec3(-.62,.41,.48)))),74.);
         float scoring=sin(203.*uvInk.y+tooth*2.+relief.y*2.);
         float ash=1.-smoothstep(.19,.76,uvInk.y);
         vec3 iron=(tint*.47+c*.24+vec3(.021,.029,.026))*(1.-.29*ash+.039*scoring+.18*relief.x);
         // Turn the dark paint beneath the reflection around the back.
         // A mirrored fold keeps the crack network continuous at the seam.
         vec2 fold=abs(fract((uvInk.xy+vec2(objectPoint.z*.61,.0))*vec2(.85,1.47))-.5);
         vec3 patina=texture2D(cauldron,vec2(.308,.253)+vec2(.8,.36)*fold).rgb;
         iron=mix(iron,patina*.72+iron*.26,.76);
         c=mix(iron,enamel*(.92+.11*tooth+.07*relief.y)+.055*iron,wall*shoe);
         c+=vec3(.146,.121,.056)*gleam+vec3(.039,.046,.051)*pow(edge,4.);
       }
       if(abs(uvInk.z+.28)<.001){
         float high=pow(max(0.,dot(n,normalize(view+vec3(-.24,.72,.57)))),22.);
         c=c*.29+tint*.36+vec3(.019,.024,.018)+vec3(.38,.32,.17)*high;
       }
       if(abs(uvInk.z+.27)<.001){
         // Narrow strokes follow the hooked upper edge of the bill.
         float ridge=sin(objectPoint.x*33.+objectPoint.y*121.+1.8*relief.x);
         c=mix(c,tint,.29)+vec3(.062,.054,.03)*ridge*detail;
       }
       if(abs(uvInk.z+.25)<.001){
         float glint=pow(max(0.,dot(n,normalize(view+vec3(-.46,.45,.8)))),116.);
         c=mix(c*.16+tint*.59+vec3(.19,.202,.183)*glint,c,smoothstep(6.,9.,uvInk.x));
       }
       c=mix(vec3(.031,.023,.026)+.071*pow(edge,3.)*vec3(.34,.44,.52),c,fleshValue);
     #endif
     #ifdef SOUL
       float throneUnit=sink.z/1.536;
       float inside=smoothstep(3.19-.01*throneUnit,3.19+.10*throneUnit,wp.y-soulHem);
       float tone=dot(tint0,vec3(.27,.56,.17))*(.397+.87*max(0.,dot(n,normalize(vec3(-.65,.49,.55)))));
       vec3 lapis=mix(vec3(.017,.032,.061),vec3(.47,.678,.793),tone*tone);
       // Fall off into the recess behind the lip, without a hard cut
       // across the shoulder seen from the floor of the pit.
       float well=smoothstep(soulSeat-1.61*throneUnit,soulSeat-.19*throneUnit,wp.y);
       c=mix(c+vec3(.13,.08,.048),lapis*(1.+.23*tooth),inside);
       c=mix(c,vec3(.006,.009,.014),well*.97);
     #endif
     // Warm the planes facing a particular fire, leaving the unlit
     // side in silhouette. Emissive windows keep their own colour.
     if(wp.x>24. && wp.z< -28. && uvInk.z> -1.5){
       vec4 heatField=radiantHeat(wp,time);
       float front=max(0.,dot(n,heatField.xyz));
       float burn=heatField.a*(.14+front*(.83+.25*edge))*(1.-.43*shade);
       c+=burn*vec3(.94,.39,.079)*(.29+1.35*tint0);
     }
     vec4 air=valleyAir(wp,d,night,goldLight);
     float far=air.a;
     vec3 haze=air.rgb;
     float seam=exp(-pow(abs(abs(wp.x)-37.)*.44,2.));
     float boundary=1.-smoothstep(3.,8.,abs(abs(cameraPosition.x)-37.));
     far=max(far,boundary*seam*smoothstep(1.,14.,d)*.74*(1.-ridge)*(1.-smoothstep(1.,11.,wp.y)));
     float hills=smoothstep(69.,94.,max(abs(wp.x),-wp.z));
     float recede=smoothstep(69.,174.,max(abs(wp.x),-wp.z));
     vec3 skyline=mix(vec3(.348,.601,.686),vec3(.825,.877,.797),recede*.98);
     haze=mix(haze,skyline,hills*(1.-night));
     float overBank=smoothstep(36.,88.,d)*hell(cameraPosition.x)*(1.-night);
     haze=mix(haze,vec3(.259,.194,.168),overBank);
     c=mix(c,vec3(.178,.153,.148),overBank*.62);
     far=mix(far*.56,max(far*.62,.16+recede*.72),hills*(1.-night));
     // A warm horizon above the cool sliver of land behind Eden.
     // Blend by world depth. Leave both the near cliffs and the birds
     // in front of the wash when seen from the opposite shore.
     float west=day(cameraPosition.x)*smoothstep(49.,62.,-wp.z)*(1.-night);
     if(west>0.){
       float lip=smoothstep(62.,167.,-wp.z);
       float grainBand=texture2D(grain,wp.xy*vec2(.143,.294)+wp.z*.028).g-.5;
       vec3 shore=mix(vec3(.22,.385,.432),vec3(.682,.725,.609),lip);
       // The high eastern folds lie behind the right-hand spire.
       // Let only their upper edges dissolve into the sky from Eden.
       float crest=smoothstep(83.,127.,-wp.z)*smoothstep(4.2,10.8,wp.y+grainBand);
       shore=mix(shore,vec3(.792,.784,.651),crest);
       haze=mix(haze,shore+.055*grainBand,west);
       far=mix(far,max(far,mix(.21+.61*lip,.97,crest)),west*smoothstep(3.,25.,d));
     }
     // Firelight caught in the smoke behind the left end of the bridge.
     // Integrate along the visible ray only, keeping the beast in silhouette
     // and avoiding a screen-space halo when the visitor changes banks.
     if(wp.z < -42. && wp.x > 25. && cameraPosition.z < -21.){
       vec3 scale=vec3(.246,.46,.76);
       vec3 source=vec3(40.52,1.98,-46.41);
       vec3 ray=scale*view;
       vec3 fromFire=(wp-source)*scale;
       float distanceOnRay=-dot(fromFire,ray)/dot(ray,ray);
       vec3 offset=fromFire+ray*distanceOnRay;
       float path=smoothstep(-1.22,1.22,distanceOnRay)
                 *smoothstep(-1.22,1.22,d-distanceOnRay);
       float glow=path*exp(-dot(offset,offset))*(1.-smoothstep(-43.9,-42.,wp.z));
       glow*=smoothstep(25.,30.,wp.x)*(1.-smoothstep(-29.,-21.,cameraPosition.z));
       vec2 striae=(wp+view*distanceOnRay).xy;
       float ember=texture2D(grain,striae*vec2(.116,.18)-time*vec2(.007,.021)).b;
       c=mix(c,vec3(.747,.504,.236),glow*(.52+.36*ember));
       // Amber smoke behind the last rider. Fade out from either side
       // of the layer so that the reverse view keeps its dark foreground.
       vec3 east=(wp-vec3(53.73,2.44,-46.25))*scale;
       float along=-dot(east,ray)/dot(ray,ray);
       vec3 perp=east+ray*along;
       float mist=smoothstep(-.84,1.18,along)*smoothstep(-.84,1.18,d-along)
                 *exp(-dot(perp,perp))*(1.-smoothstep(-44.6,-42.,wp.z));
       mist*=smoothstep(-46.35,-44.8,cameraPosition.z)*(1.-smoothstep(-29.,-21.,cameraPosition.z));
       c=mix(c,vec3(.428,.219,.094),mist*(.58+.2*ember));
     }
     gl_FragColor=vec4(mix(c,haze,far),1.);
    }`,
    })
    mat.defaultAttributeValues.art = [0, 0, 0]
    return mat
  }
  w.paints = [0, 1, 2].map(pigment)
  w.covePaint = pigment(1)
  w.covePaint.defines = cpu ? { COVE: 1, LIGHTWEIGHT: 1 } : { COVE: 1 }
  w.covePaint.defaultAttributeValues.wind = [0]
  w.coat = pigment(1)
  w.coat.defines = { COAT: 1 }
  skin(w.coat)
  w.flesh = pigment(1)
  w.flesh.defines = { FIGURE: 1 }
  skin(w.flesh)
  w.creationPaint = skin(pigment(0), creationSlots)
  w.creationPaint.uniforms.incarnation = { value: panels?.[11] }
  Object.assign(w.creationPaint.defines, { FIGURE: 1, CREATION: 1 })
  if (cpu) {
    for (const mat of [w.coat, w.flesh, w.creationPaint]) mat.defines.LIGHTWEIGHT = 1
  }
  w.soul = skin(pigment(2))
  w.soul.defines.SOUL = 1
  w.feast = skin(pigment(0))
  w.feast.defines.FEAST = 1
  w.feast.uniforms.cauldron = { value: panels?.[9] }
  w.earthenware = skin(pigment(10))
  w.earthenware.defines.THRONE = 1
  w.tableau = skin(pigment(0))
  w.hillPaint = pigment(1)
  w.hillPaint.defines = { HILLS: 1 }
  w.flightPaint = pigment(1)
  w.flightPaint.defines = { FLIGHT: 1 }
  w.paint = w.paints[1]
  w.solid = w.paint
  const water = new Reflector(new T.PlaneGeometry(164, 145), {
    textureWidth: cpu ? 352 : 768,
    textureHeight: cpu ? 192 : 432,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      uniforms: { ...Reflector.ReflectorShader.uniforms, time: { value: 0 }, grain: { value: null } },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 tex;varying vec3 wp;
 void main(){tex=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader:
        atmosphere +
        `uniform sampler2D tDiffuse,bankTexture,oil,wakes;
 uniform vec4 bankCoord;
 uniform vec3 sun;
 varying vec4 tex;varying vec3 wp;

 // Three crossing wave trains. Filter each by its projected wavelength
 // so the small crests dissolve first at grazing angles.
 vec2 slopes(vec2 p,float t){
   vec3 a=vec3(dot(p,vec2(1.6,4.7)),dot(p,vec2(-6.9,7.6)),dot(p,vec2(4.3,20.4)));
   vec3 resolved=1.-smoothstep(vec3(.8),vec3(3.1),fwidth(a));
   vec3 s=sin(a-t*vec3(6.97,10.04,14.3))*resolved;
   return mat3x2(.026,.076,-.041,.045,.009,.044)*s;
 }
 vec2 iceSeed(vec2 cell){
   vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
   h+=dot(h,h.yzx+33.33);
   return .11+.78*fract((h.xx+h.yz)*h.zy);
 }
 // Gap between nearest neighbours stays zero on the fault between floes.
 float fracture(vec2 p){
   vec2 nearest=vec2(9.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 cell=vec2(float(x),float(y));
     vec2 v=cell+iceSeed(floor(p)+cell)-fract(p);
     float d=dot(v,v);
     nearest=vec2(min(nearest.x,d),min(nearest.y,max(nearest.x,d)));
   }
   return sqrt(nearest.y)-sqrt(nearest.x);
 }
 void main(){

 float night=hell(wp.x);
 vec3 view=normalize(cameraPosition-wp);
 float pixel=max(length(dFdx(wp.xz)),length(dFdy(wp.xz)));
 float detail=1.-smoothstep(.044,.32,pixel);
 vec2 q=wp.xz*vec2(.097,.341);
 vec3 pigment=texture2D(oil,wp.xz*vec2(.127,.382)+time*vec2(.008,-.013)).rgb-.5;
 vec2 undulation=texture2D(grain,q+time*vec2(.004,.016)).gb-.5;
 vec2 riffle=texture2D(grain,q*vec2(.57,3.9)+time*vec2(.005,-.027)).gb-.5;
 // Two staggered passes carry the highlights around a bend without
 // stretching the brush texture indefinitely or jumping at the wrap.
 vec4 bank=texture2D(bankTexture,(wp.xz+bankCoord.xy)*bankCoord.zw);
 vec2 flow=(bank.ba*255.-128.)/127.;
 float speed=length(flow);
 if(speed>.008){
    float a=fract(.23*time);
    float b=fract(a+.5);
    vec2 drift=flow*1.47;
    vec2 scale=vec2(.59,.81);
    vec2 p=wp.xz+.17*undulation;
    vec2 first=texture2D(grain,(p-drift*(a-.5))*scale).gb;
    vec2 second=texture2D(grain,(p-drift*(b-.5))*scale+vec2(.38,.19)).gb;
    vec2 running=mix(second,first,1.-abs(a*2.-1.))-.5;
    riffle=mix(riffle,running*1.38,smoothstep(0.,.56,speed));
    undulation+=speed*running*.63;
 }
 vec2 uvWake=(wp.xz+vec2(40.,43.))/vec2(80.,33.75);
 uvWake+=(.108*undulation+.071*riffle)/vec2(80.,33.75);
 vec3 wake=texture2D(wakes,uvWake).rgb;
 vec2 phase=vec2(cos(3.15*time),-sin(3.15*time));
 vec2 height=wake.xy-vec2(128./255.);
 float ring=dot(phase,height);
 // The bottom of the mill race. Each of the twenty curved tips reaches
 // its lowest point 0.536 s into a 1.09 s beat. Spread the wave outward
 // from a short line across the bucket, not from the middle of the axle.
 vec2 mill=wp.xz-vec2(37.33,-42.3);
 if(dot(mill,mill)<2.25){
    mill.y=sign(mill.y)*max(0.,abs(mill.y)-.193);
    float d=length(mill+.042*riffle);
    float fall=6.2831853*((time-.536)/1.09-d*1.77);
    ring+=(.17*sin(fall+.5)+.067*sin(2.*fall))*exp(-2.35*d)*(1.-smoothstep(.84,1.23,d));
 }
 vec2 wind=slopes(wp.xz+.22*undulation+.12*flow,time);
 vec2 wave=undulation+riffle*.57+pigment.xy*.27+ring*.48+wind;
 float floorY=bank.r;
 float shallows=smoothstep(.108,.535,floorY);
 // Project the tilt onto the camera axes. A sideways look down a
 // channel must turn the broken reflections with the water.
 vec2 uv=tex.xy/tex.w;
 vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
 vec2 tilt=vec2(dot(wave,right),dot(wave,vec2(-right.y,right.x)));
 vec2 margin=min(uv,1.-uv);
 uv+=vec2(.016,.064)*tilt*smoothstep(.0,.039,min(margin.x,margin.y))*(.44+.56*detail);
 vec3 ref=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
 vec3 pond=mix(mix(vec3(.171,.4,.483),vec3(.415,.592,.491),shallows),vec3(.059,.081,.102),night);
 float facing=clamp(view.y,0.,1.);
 vec3 ripple=normalize(vec3(wave.x*.32,1.,wave.y*.48));
 float fresnel=pow(1.-clamp(dot(view,ripple),0.,1.),2.41);
 vec3 c=mix(pond,ref,.257+.529*fresnel);
 c+=mix(vec3(.057,.084,.094),vec3(.055,.009,.005),night);
 c*=1.-wake.z*.376;
 float foam=smoothstep(.031,.189,ring+.041*wave.y)*(.28+.67*smoothstep(-.23,.21,wave.y));
 c+=vec3(.197,.213,.181)*foam;
 c+=vec3(.062,.071,.082)*min(0.,ring*3.76);
 c+=wave.y*.083+pigment.z*.082;
 float flash=max(0.,dot(reflect(-view,ripple),sun));
 c+=vec3(.92,.75,.46)*(pow(flash,289.)+.186*pow(flash,28.))*(1.-night)*(.23+.77*smoothstep(-.157,.164,wave.y))*(1.-.7*smoothstep(20.,68.,distance(cameraPosition,wp)));
 float film=.46+.066*wave.y-floorY;
 float lip=.008+.34*fwidth(film);
 float line=(exp(-abs(film)/lip)+.42*exp(-abs(film-.068)/lip))*(.008/lip);
 c+=vec3(.91,.858,.663)*line*.281*(1.-.73*night);
 vec2 brush=wp.xz*vec2(.13,1.76)+.09*undulation+time*vec2(.011,-.094);
 float dry=texture2D(grain,brush).b-.5;
 float lightStroke=smoothstep(.203,.383,wave.y+.34*pigment.x+.59*dry)*detail;
 float copper=smoothstep(.04,.38,ref.r-ref.b);
 c+=mix(vec3(.78,.88,.84),vec3(.16,.20,.24)+vec3(1.,.38,.062)*copper,night)*lightStroke*.47;
 // Pale sky on the open reach, deeper blue between the abutments.
 float reach=(1.-smoothstep(31.,38.,abs(wp.x)))*smoothstep(26.,32.,-wp.z);
 if(reach>0.){
   float open=smoothstep(-44.,-38.,wp.z);
   vec3 azure=mix(vec3(.178,.396,.488),vec3(.517,.728,.762),open);
   c=mix(c,azure+.139*wave.y,reach*(.22+.32*facing)*(1.-.42*shallows));
 }
 // The two quiet basins are darker than the open, sky-lit river.
 // Deep blue under the bathers, slate at the bird inlet. Retain the
 // live reflection, hand strokes and individual wakes across each wash.
 vec2 bath=(wp.xz-vec2(1.04,-16.92))/vec2(10.72,3.24);
 float oval=1.-smoothstep(1.02,1.25,length(bath));
 float spring=(1.-smoothstep(-44.,-40.,wp.x))*(1.-smoothstep(-1.,6.,wp.z));
 float inlet=(1.-smoothstep(-8.,0.,wp.x))*smoothstep(-7.,3.,wp.z)*(1.-smoothstep(21.,30.,wp.z));
 float basin=max(oval,max(spring,inlet));
 if(basin>0.){
   float low=clamp(.41+.26*wave.y+.33*pigment.x+.31*shallows,0.,1.);
   vec3 deep=mix(vec3(.026,.089,.137),vec3(.159,.295,.336),low);
   deep+=vec3(.068,.055,.031)*inlet+vec3(.018,.045,.085)*spring;
   vec3 blue=mix(deep,ref,.123+.44*fresnel);
   blue*=1.-wake.z*.35;
   blue+=vec3(.61,.73,.74)*(.26*foam+.13*line+.28*lightStroke+.087*wave.y);
   blue+=vec3(.77,.67,.51)*pow(flash,289.)*.51;
   c=mix(c,blue,basin*(.72+.18*oval));
 }
 // A broken wash of refracted light only reaches the bed near the bank.
 // Let the sun fade out before the dark pool at the south end of Eden.
 float bedLight=shallows*(1.-night)*(1.-fresnel)*detail*(1.-smoothstep(32.,37.,wp.z));
 if(bedLight>.001){
   vec2 focus=wp.xz*vec2(5.8,9.4)+.65*wave+undulation*1.45;
   float arc=sin(focus.x+.95*time+1.6*sin(focus.y*.53))+.66*sin(focus.y-1.23*time);
   float caustic=exp(-abs(arc)*6.)*smoothstep(.32,.67,.5+dry);
   c+=vec3(.145,.154,.083)*bedLight*(caustic-.09);
 }
 // Two sandbars catch the light under the white waders. Across
 // the channel the dark reeds cast an olive reflection into the blue.
 if(wp.x < -59. && wp.z < -8.){
   vec2 delta=wp.xz-vec2(-68.92,-16.79);
   float fade=(1.-smoothstep(.67,1.,length(delta/vec2(9.1,7.4))));
   vec2 shoal=wave*.14+pigment.xy*.12;
   vec2 bars=delta+shoal;
   float gold=min(length((bars-vec2(-2.,.46))/vec2(1.8,.78)),
                  length((bars-vec2(.8,1.88))/vec2(2.1,.64)));
   vec3 azure=mix(vec3(.047,.171,.262),vec3(.142,.36,.448),.54+wave.x);
   vec3 sand=vec3(.63,.53,.323)+.14*pigment.zzx;
   vec3 tint=mix(azure,sand,.73*(1.-smoothstep(.38,1.21,gold)));
   tint+=vec3(.216,.185,.132)*smoothstep(.79,1.,1.-abs(gold-.7)+.2*wave.y);
   c=mix(c,mix(tint,ref,.128+.44*pow(1.-facing,2.))+.22*lightStroke+.26*foam,.81*fade);
   vec2 bed=wp.xz-vec2(-64.08,-13.08)+shoal;
   float reed=min(length((bed-vec2(-.25,-1.46))/vec2(2.86,.89)),
                  length((bed-vec2(.52,1.06))/vec2(2.25,1.)));
   c=mix(c,c*.35+vec3(.13,.108,.024)+.09*pigment.x,.88*(1.-smoothstep(.63,1.12,reed)));
 }
 // The lower pool of the left wing is black at the near edge.
 // Leave the far bank in warm ochre and break up its reflection with
 // the same moving brush strokes that carry the rest of the water.
 vec2 pool=(wp.xz-vec2(-47.76,44.04))/vec2(11.2,6.24);
 if(dot(pool,pool)<1.69){
   float gleam=pow(1.-facing,2.3);
   float farBank=1.-smoothstep(-.96,-.29,pool.y+.11*wave.y-.046*pool.x);
   float fleck=clamp(.57+.46*wave.y+.39*pigment.z,0.,1.);
   vec3 black=mix(vec3(.019,.021,.025),vec3(.095,.072,.042),fleck);
   vec3 amber=mix(vec3(.109,.043,.019),vec3(.442,.224,.062),fleck);
   vec3 bed=mix(black,amber,farBank);
   vec3 sky=ref*(vec3(.33,.36,.38)+farBank*vec3(.59,.36,.10));
   vec3 dark=mix(bed,sky,.087+.37*gleam);
   // Flecks of reflected sky lengthen along the surface. Keep the
   // ripple bright enough to read in the shadow of the climbing animal.
   vec2 drift=wp.xz*vec2(.173,2.92)+vec2(.013,-.086)*time;
   float glint=texture2D(grain,drift+.32*undulation).r;
   float streak=smoothstep(.556,.76,glint+.23*wave.y+.14*pigment.y);
   dark+=vec3(.51,.433,.308)*(.13*line+.29*lightStroke+.26*foam+.144*streak);
   dark+=vec3(.032,.042,.051)*ref*(.48+.67*fleck);
   dark+=vec3(.79,.63,.42)*pow(flash,234.)*.51;
   c=mix(c,dark,1.-smoothstep(1.14,1.3,length(pool)));
 }
 // Low copper reflection under the single span. Thin, broken touches
 // stretch across the moving water beneath the illuminated right jamb.
 vec2 arch=wp.xz-vec2(49.44,-43.8);
 if(abs(arch.x)<8. && abs(arch.y)<5.){
   float stroke=texture2D(grain,wp.xz*vec2(.213,2.64)+.18*wave+time*vec2(.009,-.081)).b;
   float shimmer=clamp(.54+.44*wave.x+.37*pigment.z+.51*(stroke-.5),0.,1.);
   float aperture=1.-smoothstep(.66,1.58,abs(arch.x+.12*wave.x));
   float tip=1.-smoothstep(.03,.38,abs(arch.x-1.425+.126*wave.y));
   float edge=(1.-smoothstep(4.,8.,abs(arch.x)))*(1.-smoothstep(1.,5.,abs(arch.y)));
   vec3 bank=mix(vec3(.117,.047,.022),vec3(.332,.122,.047),shimmer);
   bank+=vec3(.218,.116,.049)*aperture+ref*vec3(.44,.32,.19);
   bank+=vec3(.76,.535,.223)*tip*smoothstep(.47,.82,shimmer+.21*wave.y);
   c=mix(c,bank,.81*edge);
 }
 // Ice takes a fixed imprint of the oil texture, with only the world
 // behind it moving. The distant city moat remains open water.
 float ice=night*smoothstep(-24.,-19.,wp.z)*(1.-smoothstep(5.,11.,wp.z));
 if(ice>.0){
   vec3 frost=texture2D(oil,wp.xz*vec2(.148,.337)).rgb-.5;
   vec2 scar=wp.xz+frost.xy*.067;
   vec3 rime=texture2D(grain,scar*vec2(.056,.073)).rgb;
   float chalk=rime.b;
   float fault=fracture(scar*vec2(.39,.55)+.136*(rime.gb-.5));
   float width=.009+.39*pixel;
   float edgeIce=(1.-smoothstep(.0,1.4*width,abs(fault-.014)))*(.007/width);
   vec3 reflected=texture2D(tDiffuse,clamp(tex.xy/tex.w+.008*frost.xy,.002,.998)).rgb;
   vec3 slate=mix(vec3(.053,.084,.103),vec3(.206,.249,.261),chalk)+frost.z*.164;
   slate=mix(slate,reflected,.169+.38*pow(1.-facing,3.04));
   float fissure=smoothstep(.31,.648,chalk+.26*frost.g);
   slate*=1.-.56*exp(-fault/.017)*fissure*detail;
   slate+=vec3(.42,.545,.587)*edgeIce*fissure;
   slate+=vec3(.13,.17,.18)*exp(-fault*11.)*fissure*smoothstep(.46,.7,rime.g);
   slate+=vec3(.196,.219,.206)*smoothstep(.364,.521,frost.y+chalk*.195);
   // A single fracture around the foundering skate. Debris in the
   // foreground follows this outline, while the dark centre still reflects.
   vec2 cut=(wp.xz-vec2(51.05,.12))/vec2(1.43,.87);
   if(dot(cut,cut)<1.74){
     float theta=atan(cut.y,cut.x);
     float r=length(cut)+.039*sin(7.*theta)+.031*cos(13.*theta)+.022*sin(21.*theta)+.046*frost.x;
     float rim=1.-smoothstep(.005,.038,abs(r-1.02));
     float ripple=sin(37.*r-4.2*time+.52*sin(6.*theta+time)+frost.y*2.);
     float relative=mod(time-8.54,15.31);
     float crest=0.;
     for(int i=0;i<2;i++){
       float elapsed=relative-(i==0?.18:1.61);
       float radial=length(wp.xz-(i==0?vec2(51.27,.37):vec2(51.15,-.08)));
       float ring=abs(radial-.79*elapsed+.031*frost.x);
       crest+=smoothstep(0.,.08,elapsed)*(1.-smoothstep(.04,1.15,elapsed))*(1.-smoothstep(.002,.036,ring));
     }
     float foam=smoothstep(.81,1.,ripple)*(.25+.75*chalk);
     vec3 lead=vec3(.008,.014,.019)+ref*(.09+.085*foam)+vec3(.22,.31,.32)*foam*smoothstep(.3,.91,r);
     slate=mix(lead+vec3(.193,.245,.251)*crest,slate,smoothstep(.987,1.018,r))+rim*vec3(.19,.23,.245)*chalk;
   }
   c=mix(c,slate,ice);
 }
 // Reflections already contain haze on the far side of the water.
 // Veil the remaining path to the eye without whitening the near shore.
 vec4 air=valleyAir(wp,distance(cameraPosition,wp),night,max(0.,dot(-view,sun)));
 c=mix(c,air.rgb,air.a*(.64-.22*night));
 gl_FragColor=vec4(c,1.);
 }`,
    },
  })
  water.rotation.x = -Math.PI / 2
  water.material.uniforms.time = u.time
  water.material.uniforms.grain = u.grain
  for (const key of ['oil', 'sun', 'bankTexture', 'bankCoord', 'wakes'])
    water.material.uniforms[key] = u[key]
  w.bake = (renderer) => {
    const camera = new T.OrthographicCamera(-111, 111, 111, -111, 0.1, 354)
    camera.position.copy(sun).multiplyScalar(175)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    u.sm.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    // Keep the far atlas consistent with localSun. The depth override
    // would turn translucent smoke into solid ellipsoids and project
    // untransformed spark seeds onto the ground for the entire session.
    const wisps = []
    scene.traverseVisible((o) => {
      if (o.material?.transparent && !o.material.depthWrite && !o.children.length) wisps.push(o)
    })
    for (const o of wisps) o.visible = false
    scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide })
    try {
      renderer.setRenderTarget(map)
      renderer.render(scene, camera)
    } finally {
      for (const o of wisps) o.visible = true
      renderer.setRenderTarget(null)
      scene.overrideMaterial.dispose()
      scene.overrideMaterial = null
    }
    scene.add(sky, water)
  }
  w.water = water
  w.dispose = () => {
    disposeSun()
    map.dispose()
    water.dispose()
    u.grain.value.dispose()
    u.hearthMap.value?.dispose()
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      o.geometry?.dispose()
      o.material?.dispose()
    })
  }
}
