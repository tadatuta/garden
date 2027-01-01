import { coveVertex, coveInk } from './rookery/ink.js'
import { firelight } from './firelight.js'
import { localSun } from './contact.js'
import { skin, vertexRig } from './rig.js'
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
  ]
  const ready = Promise.all(
    files.map(
      (file, i) =>
        new Promise((resolve, reject) => {
          // Never decode desktop originals on a phone.
          const path =
            handheld && [0, 1, 2, 3, 5].includes(i) ? 'world/phone/' + file.split('/').pop() : file
          const a = loader.load('./' + path + '.webp', resolve, undefined, () =>
            reject(new Error('Failed to load ' + path))
          )
          if (i === 3 || i === 4 || i >= 6) a.wrapS = a.wrapT = T.RepeatWrapping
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
    grain: { value: paper() },
    sun: { value: sun },
    shadowMapTex: { value: map.depthTexture },
    sm: { value: new T.Matrix4() },
    strokes: { value: panels?.[3] },
    bankTexture: { value: null },
    bankCoord: { value: new T.Vector4() },
    oil: { value: panels?.[4] },
    plumage: { value: panels?.[5] },
    varnish: { value: panels?.[6] },
    glazes: { value: panels?.[7] },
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
        coveVertex +
        `attribute vec3 art;attribute float wind;uniform float time;uniform mat4 sm;
      varying vec3 wp,norm,tint,uvInk,lightCoord,objectPoint,restAxis;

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
       tint=color;
       #if defined(FLIGHT) && defined(USE_INSTANCING_COLOR)
         tint*=instanceColor;
       #endif
       #ifdef ARTICULATED
         transform*=deformation();
       #endif
       vec4 p=transform*vec4(position,1.);
       p.x+=gust*(.68*sin(time*1.4+p.x*.64+p.z*.33)+.32*cos(time*2.18+p.z));
       restAxis=normal;
       objectPoint=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
       // The coat and architectural volumes use non-uniform
       // scale. Transform normals by the inverse transpose of each axis.
       mat3 axes=mat3(transform);
       vec3 len2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
       wp=p.xyz;norm=axes*(normal/max(len2,vec3(.00000001)));uvInk=art;
       lightCoord=(sm*p).xyz*.5+.5;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:
        atmosphere +
        firelight +
        `
    varying vec3 wp,norm,tint,uvInk,lightCoord,objectPoint,restAxis;
      uniform vec3 sun;
    uniform sampler2D glazes,varnish,panel,strokes,shadowMapTex,oil,bankTexture;
    ${coveInk}
    uniform vec4 bankCoord;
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
     // Long ridges cross all three wings. Use the same continuous wash
     // across each crest and let the low boundary mist stay in the valleys.
     float ridge=smoothstep(54.,78.,max(abs(wp.x),abs(wp.z-17.)));
     float bankX=wp.x+2.9*sin(.067*wp.z)+1.6*sin(.192*wp.z+.12*wp.x);
     float night=mix(hell(wp.x),smoothstep(20.,54.,bankX),ridge);
     float morning=mix(day(wp.x),1.-smoothstep(-54.,-21.,bankX),ridge);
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
     #ifdef COAT
       tile*=vec3(.83,2.1,1.43);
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
     #ifdef COAT
       imprint=fine.g*.68+fine.b*.32;
       raised=.00069;
       // Offset the brush by the underpainting to break the repeating tile.
       vec3 under=tile*vec3(.83,.72,.91)+.065*oil2;
       #ifdef LIGHTWEIGHT
         vec3 strokeTone=texture2D(glazes,under.xy+under.z*vec2(.51,-.71)).rgb-.5;
       #else
         vec3 strokeTone=texture2D(glazes,under.yz+.237).rgb*weights.x
            +texture2D(glazes,under.zx+.692).rgb*weights.y
            +texture2D(glazes,under.xy).rgb*weights.z-.5;
       #endif
         imprint=mix(imprint,strokeTone.b,.66);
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
         tint0=mix(tint,layer,uvInk.z);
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
       if(blend>0.)nearShade=penumbra(nearShadow,local,.00012+.00029*grazing,1.52,72.);
     float shade=mix(globalShade,nearShade,blend);
     #ifdef ARTICULATED
       // The far atlas is a static exposure. Keep only broad occlusion
       // from it outside the live shadow frustum.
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
       tooth+=imprint*.174*detail;
       light+=detail*vec3(.042,.013,-.022)*strokeTone.g;
     #else
       tooth+=imprint*.123*detail;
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
     c+=vec3(1.,.863,.641)*glint;
     c*=1.-.256*smoothstep(.71,1.,edge);
     c+=mix(vec3(.81,.874,.784),vec3(1.,.61,.24),night)*pow(edge,3.)*(.056+.24*night)*(.42+lit+heat+goldLight);
     c+=foliage*vec3(.22,.174,.027)*(1.-night)*(1.-shade)*pow(goldLight,3.)*(1.-facing);
     if(uvInk.z<-.5){
      if(uvInk.z< -1.5)c=tint0*(1.+.18*sin(time*4.+wp.x)+.091*sin(time*6.4+wp.z));
      else {
       float stain=cloud(wp.xz*.21);
       vec2 bank=texture2D(bankTexture,(wp.xz+bankCoord.xy)*bankCoord.zw).rg;
       c*=1.-.438*bank.g;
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
       // in the distance. Keep the wet edge and riverbed cool.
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
       c*=1.-night*(.22*shade+.19);
       c+=night*vec3(.086,.092,.093)*pow(edge,2.)*cold;
     }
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
       // Amber smoke over the far bank. Fade out from either side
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
  if (cpu) w.coat.defines.LIGHTWEIGHT = 1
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
        `uniform sampler2D tDiffuse,bankTexture,oil;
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
 float ring=0.;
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
 // Deep blue in the oval pool, slate at the bird inlet. Retain the
 // live reflection, brush strokes and moving ripples across each wash.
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
  for (const key of ['oil', 'sun', 'bankTexture', 'bankCoord']) water.material.uniforms[key] = u[key]
  w.bake = (renderer) => {
    // Offline geometry tools have no drawing context.
    if (!renderer) {
      scene.add(sky, water)
      return
    }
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
