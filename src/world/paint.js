import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { paper } from '../paint.js'
let textures
export function loadPanels() {
  const loader = new T.TextureLoader()
  return (textures ??= Promise.all(
    ['world/panel0', 'world/panel1', 'world/panel2', 'brushwork'].map(async (file, i) => {
      const a = await loader.loadAsync('./' + file + '.webp')
      if (i === 3) a.wrapS = a.wrapT = T.RepeatWrapping
      a.anisotropy = 2
      return a
    })
  ))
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
 vec3 grainy(vec3 c){return c+.043*(texture2D(grain,gl_FragCoord.xy/512.).r-.5);}
`
export function light(w, panels) {
  const { scene, cpu } = w
  const size = cpu ? 1536 : 3072
  const map = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  const sun = new T.Vector3(-0.59, 0.71, 0.46).normalize()
  const u = (w.uniforms = {
    time: { value: 0 },
    grain: { value: paper() },
    sun: { value: sun },
    shadowMapTex: { value: map.depthTexture },
    sm: { value: new T.Matrix4() },
    strokes: { value: panels?.[3] },
    plumage: { value: null },
  })
  u.t = u.time
  const sky = new T.Mesh(
    new T.SphereGeometry(285, 48, 32),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader:
        atmosphere +
        `
   varying vec3 dir;void main(){
    vec3 d=normalize(dir);float x=cameraPosition.x+44.*d.x;
    float night=mix(smoothstep(14.,58.,x),hell(cameraPosition.x),.7);
    vec2 q=d.xz/(.29+max(0.,d.y))*vec2(.155,.27)+time*.00084;
    float h=smoothstep(-.06,.62,d.y), c=cloud(q);
    vec3 base=mix(vec3(.977,.87,.625),vec3(.127,.4,.55),pow(h,.49));
    base+=vec3(.16,.13,.14)*day(x);
    base=mix(base,vec3(1.,.894,.699),smoothstep(.473,.71,c)*.64);
    float a=max(0.,dot(d,normalize(vec3(-.42,.27,-.94))));
    base+=vec3(.99,.67,.31)*(.59*pow(a,8.)+.91*pow(a,140.)+smoothstep(.99915,.99935,a));
    vec3 smoke=mix(vec3(.52,.185,.059),vec3(.028,.044,.057),pow(h,.24))+(.52-c)*vec3(.35,.29,.21);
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
      vertexShader: `attribute vec3 art;attribute float wind;uniform float time;uniform mat4 sm;
      varying vec3 wp,norm,tint,uvInk,lightCoord;
      void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       if(wind<-.999){
         float a=time*3.8-wind, k=1.-smoothstep(.044,.81,position.y);
         p.xyz+=mat3(modelMatrix)*vec3(.29*k*sin(a),k*.19*max(0.,cos(a)),0.);
       }else
       p.x+=wind*(.68*sin(time*1.4+p.x*.64+p.z*.33)+.32*cos(time*2.18+p.z));
       wp=p.xyz;norm=mat3(modelMatrix)*normal;tint=color;uvInk=art;
       lightCoord=(sm*p).xyz*.5+.5;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:
        atmosphere +
        `
    varying vec3 wp,norm,tint,uvInk,lightCoord;uniform vec3 sun;
    uniform sampler2D panel,strokes,shadowMapTex;
    void main(){
     float night=hell(wp.x),morning=day(wp.x);
     vec3 view=cameraPosition-wp;
     float d=length(view);view/=d;vec3 n=normalize(norm);if(dot(n,view)<0.)n=-n;
     vec2 coord=uvInk.z<-.5?wp.xz:vec2(wp.x+wp.z*.67,wp.y-wp.z*.71);
     vec3 mark=texture2D(strokes,coord*vec2(.39,.31)).rgb-.5;
     vec3 tint0=tint;
     if(uvInk.z>0.)tint0=mix(tint,texture2D(panel,uvInk.xy).rgb,uvInk.z);
     float streak=texture2D(grain,coord*vec2(.28,.58)).g-.5;
     vec2 cell=1./vec2(textureSize(shadowMapTex,0));
     float shade=0.;
     float bias=.00081+.0014*(1.-abs(dot(n,sun)));
     for(int i=0;i<2;i++)for(int j=0;j<2;j++){
       float da=lightCoord.z-texture2D(shadowMapTex,lightCoord.xy+(vec2(i,j)-.5)*cell*1.33).x;
       shade+=.25*smoothstep(bias,bias+.0023,da);
     }
     float lit=max(0.,dot(n,sun));
     float diffuse=pow(lit,.76)*(1.-shade*.91);
     float edge=1.-abs(dot(n,view));
     vec3 light=vec3(.62,.647,.69)+.105*n.y+vec3(.594,.471,.306)*diffuse;
     light+=morning*vec3(.033,.062,.079);
     float heat=pow(max(0.,dot(n,normalize(vec3(.25,-.15,-1.)))),2.);
     vec3 fire=vec3(1.23,.502,.149)*heat*(.86+.096*sin(wp.x+time*2.6));
     light=mix(light,vec3(.46,.473,.526)+.47*diffuse+fire,night);
     float tooth=mark.b*.49+mark.g*.34+streak*.16;
     vec3 c=tint0*light*(1.+tooth)+.026*streak;
     c*=1.-.22*smoothstep(.68,1.,edge);
     c+=vec3(1.,.737,.328)*pow(edge,3.)*(.125+.31*night)*(.34+diffuse+heat);
     c+=vec3(.088,.067,.04)*pow(max(0.,dot(normalize(view+sun),n)),32.)*(1.-shade);
     if(uvInk.z<-.5){
      if(uvInk.z< -1.5)c=tint0*(1.+.18*sin(time*4.+wp.x)+.091*sin(time*6.4+wp.z));
      else {
       float stain=cloud(wp.xz*.166);
       c*=.793+.374*stain+.16*mark.r;
       c*=.62+.38*smoothstep(-.18,.83,wp.y);
      }
     }
     float far=1.-exp(-pow(max(0.,d-7.)*.0066,1.92));
     vec3 haze=horizon(wp.x);
     float seam=exp(-pow(abs(abs(wp.x)-37.)*.44,2.));
     if(abs(cameraPosition.x)>31.&&abs(cameraPosition.x)<44.)far=max(far,seam*smoothstep(1.,14.,d)*.67);
     gl_FragColor=vec4(grainy(mix(c,haze,far*.78)),1.);
    }`,
    })
    mat.defaultAttributeValues.art = [0, 0, 0]
    return mat
  }
  w.paints = [0, 1, 2].map(pigment)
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
        `uniform sampler2D tDiffuse;varying vec4 tex;varying vec3 wp;
 void main(){
 vec2 q=wp.xz*vec2(.059,.314);
 float a=texture2D(grain,q+time*vec2(.004,.016)).b-.5;
 float b=texture2D(grain,q*vec2(.57,3.9)+time*vec2(.005,-.027)).b-.5;
 vec3 ref=texture2D(tDiffuse,tex.xy/tex.w+vec2(.006,.032)*(a+b*.51)).rgb;
 vec3 pond=mix(vec3(.24,.473,.524),vec3(.071,.117,.128),hell(wp.x));
 float t=1.-normalize(cameraPosition-wp).y;
 vec3 c=mix(pond,ref,.35+.32*t*t)+(a+b)*.092;
 c+=vec3(.98,.855,.623)*smoothstep(.364,.513,a+.74*b)*.62;
 gl_FragColor=vec4(grainy(c),1.);
 }`,
    },
  })
  water.rotation.x = -Math.PI / 2
  water.material.uniforms.time = u.time
  water.material.uniforms.grain = u.grain
  w.bake = (renderer) => {
    const camera = new T.OrthographicCamera(-111, 111, 111, -111, 0.1, 354)
    camera.position.copy(sun).multiplyScalar(175)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    u.sm.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide })
    renderer.setRenderTarget(map)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial.dispose()
    scene.overrideMaterial = null
    scene.add(sky, water)
  }
  w.water = water
  w.dispose = () => {
    map.dispose()
    water.dispose()
    u.grain.value.dispose()
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
  }
}
