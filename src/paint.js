import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const noise = new ImprovedNoise()
export const TAU = Math.PI * 2
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x))
export const color = (hex) => new T.Color(hex).convertLinearToSRGB()
export const fb = (x, z) =>
  noise.noise(x, z, 3) + 0.5 * noise.noise(x * 2, z * 2, 11) + 0.25 * noise.noise(x * 4, z * 4, 7)
export function randomSeed(seed) {
  return (a = 0, b = 1) =>
    mix(a, b, ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296)
}

// A repeating field of fine grain, long brush strokes and smoothly varying clouds.
export function paper() {
  const size = 512,
    data = new Uint8Array(size * size * 4),
    r = randomSeed(91)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      data[i * 4] = r(0, 255)
      data[i * 4 + 1] = 128 + 112 * noise.noise(x / 4, y / 28, 3)
      const u = x / size,
        v = y / size
      const layer = (a, b) => noise.noise(a / 64, b / 64, 0)
      data[i * 4 + 2] =
        128 +
        120 *
          mix(
            mix(layer(x, y), layer(x - size, y), u),
            mix(layer(x, y - size), layer(x - size, y - size), u),
            v
          )
      data[i * 4 + 3] = 255
    }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
const common = `
  uniform sampler2D grain;
  uniform float t;
  uniform float night;
  uniform vec3 sun;
  uniform vec3 mist;
  float clouds(vec2 p){
    return .58*texture2D(grain,p).b+.27*texture2D(grain,p*2.6).b+.15*texture2D(grain,p*7.7).b;
  }
  vec3 finish(vec3 c){
    vec2 u=gl_FragCoord.xy/512.;
    vec2 g=texture2D(grain,u).rg-.5;
    return c+g.r*.052+g.g*.028;
  }`
export function paints(dark, cpu, eden) {
  const uniforms = {
    sun: { value: new T.Vector3(...(eden ? [-0.36, 0.44, -1] : [0.376, 0.33, -1])).normalize() },
    grain: { value: paper() },
    t: { value: 0 },
    night: { value: +dark },
    eden: { value: +eden },
    mist: { value: color(dark ? 0x79412e : eden ? 0xd6e6dc : 0xe3b986) },
    sunMatrix: { value: new T.Matrix4() },
    depthMap: { value: null },
    plumage: { value: null },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(210, 36, 24),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader:
        common +
        `
      varying vec3 dir;uniform float eden;
      void main(){
        vec3 q=normalize(dir);
        float h=smoothstep(-.07,.67,q.y);
        vec2 p=q.xz/(max(.02,q.y)+.25)*vec2(.11,.24)+.739+t*.00068;
        float cloud=smoothstep(.47,.68,clouds(p));
        float glow=max(dot(q,sun),0.);
        vec3 day=mix(vec3(1.,.81,.55),vec3(.102,.316,.444),pow(h,.53));
        day=mix(day,vec3(.99,.78,.56),.73*cloud);
        day+=vec3(1.,.715,.38)*(.65*pow(glow,4.)+.39*pow(glow,65.)+.55*pow(glow,430.));
        day=mix(day,day*vec3(.74,.95,1.12)+vec3(.012,.068,.16),eden);
        day+=smoothstep(.9991,.9993,glow)*vec3(1.);
        vec3 smoke=mix(vec3(.88,.395,.15),vec3(.053,.081,.097),pow(h,.26));
        smoke+=cloud*vec3(.095,.075,.037);
        gl_FragColor=vec4(finish(mix(day,smoke,night)),1.);
      }`,
    })
  )
  sky.renderOrder = 8
  sky.frustumCulled = false
  const paint = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexColors: true,
    defines: cpu ? { LIGHTWEIGHT: 1 } : {},
    vertexShader: `
      varying vec3 vColor,vN,vP;
      varying vec4 vShade;
      uniform mat4 sunMatrix;
      uniform float t;
      attribute float wind;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        p.x+=wind*(.65*sin(p.z*.84+p.x*.48+t*1.67)+.35*cos(2.71*t+p.x));
        vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);
        vColor=color;
        vShade=sunMatrix*p;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:
      common +
      `
      varying vec3 vColor,vN,vP;
      varying vec4 vShade;
      uniform sampler2D depthMap,plumage;
      uniform float eden;
      // Unoccupied meadow in the painting, reused across the hillside.
      // World-space contact shadows keep the animals rooted.
      float contact(vec2 q,vec2 center,vec2 size){
        vec2 d=(q-center)/size;
        return exp(-dot(d,d));
      }
      vec3 meadow(vec2 q,float shade){
        vec2 fold=abs(fract(q*vec2(.31,.39)+.13*clouds(q*.192))*2.-1.);
        vec2 tile=(vec2(1543.,27.)+fold*vec2(161.,145.))/vec2(2250.,1800.);
        vec3 grass=texture2D(plumage,vec2(tile.x,1.-tile.y)).rgb;
        float stain=clouds(q*.23)-.5;
        float occlusion=contact(q,vec2(4.81,-39.07),vec2(1.87,.55))+
          contact(q,vec2(2.25,-40.53),vec2(1.31,.54))+
          contact(q,vec2(3.01,-41.26),vec2(1.59,.55))+
          contact(q,vec2(7.38,-39.68),vec2(1.51,.65));
        return grass*(1.+stain*.35-.44*min(1.,occlusion)-shade*.07);
      }
      float shadow(vec3 n){
        vec3 coord=.5+.5*vShade.xyz;
        if(max(abs(coord.x-.5),abs(coord.y-.5))>.498)return 0.;
        float shade=0.;
        float bias=.00072+.00245*(1.-abs(dot(n,sun)));
        #ifdef LIGHTWEIGHT
        return smoothstep(.00125,.0029,coord.z-texture2D(depthMap,coord.xy).x);
        #else
        for(int i=0;i<2;i++)for(int j=0;j<2;j++){
          float dep=texture2D(depthMap,coord.xy+(vec2(i,j)-.5)*.00072).x;
          shade+=.25*smoothstep(bias,bias+.0015,coord.z-dep);
        }
        return shade;
        #endif
      }
      void main(){
        vec3 view=cameraPosition-vP;
        float d=length(view);
        vec3 eye=view/d;
        vec3 n=normalize(vN);
        if(!gl_FrontFacing)n=-n;
        
        float lit=dot(n,sun);
        float direct=max(.0,lit);
        float sh=shadow(n);
        vec3 light=vec3(.52,.596,.716)+.16*n.y+vec3(.92,.69,.36)*pow(direct,.72);
        light*=mix(vec3(1.),vec3(.529,.61,.72),sh);
        vec2 p=vec2(vP.x+vP.z*.53,vP.y+vP.z*.37);
        #ifdef LIGHTWEIGHT
        vec3 c=vColor*light;
        #else
        float patina=texture2D(grain,p*.103).g-.5;
        float stain=texture2D(grain,p*.46).b-.5;
        float stroke=texture2D(grain,p*.31).r-.5;
        vec3 c=vColor*light*(1.+patina*.21+stain*.125+stroke*.12);
        #endif
        float edge=smoothstep(.04,.31,abs(dot(eye,n)));
        c*=.67+.33*edge;
        float facing=clamp(dot(-eye,sun),0.,1.);
        float rim=pow(1.-abs(dot(eye,n)),3.);
        c+=vec3(1.,.675,.318)*rim*(.14+.85*facing)*(1.-sh);
        c+=vec3(1.,.583,.19)*pow(facing,9.)*(1.-exp(-.014*d))*(1.-night);
        c+=vec3(.115,.086,.05)*pow(max(.0,dot(normalize(eye+sun),n)),28.)*(1.-sh);
        c=mix(c,c*vec3(.79,.69,.89)+vec3(.45,.124,.037)*max(.0,-n.y),night);
        float haze=1.-exp(-pow(max(0.,d-5.)*.012,1.81));
        c=mix(c,mist,haze*.85);
        c+=vec3(.84,.42,.14)*pow(facing,98.)*min(1.,d/32.)*(1.-night);
        c+=night*vec3(.58,.134,.025)*max(0.,1.-length(vP.xz-vec2(0.,-9.))/14.)*(.89+.11*cos(6.*t));
        c=mix(c,vColor*(.85+.08*lit),smoothstep(34.,43.,-vP.z)*(1.-night)*.81);
        float hill=smoothstep(36.,38.3,-vP.z)*(1.-smoothstep(12.,17.,abs(vP.x)))*(1.-night)*(1.-eden);
        if(hill>.0)c=mix(c,meadow(vP.xz,sh),.91*hill);
        float bank=smoothstep(21.,25.,-vP.z)*(1.-smoothstep(34.,36.,-vP.z))*
          (1.-smoothstep(8.,12.,abs(vP.x)))*(1.-night)*(1.-eden);
        if(bank>.0){
          vec2 fold=abs(fract(p*vec2(.46,.82))*2.-1.);
          vec2 uv=vec2(1543.,27.)+fold*vec2(161.,145.);
          vec3 grass=texture2D(plumage,vec2(uv.x/2250.,1.-uv.y/1800.)).rgb;
          c*=1.+bank*((grass.g-.619)*.54+(texture2D(grain,p*.269).g-.5)*.23);
          c*=1.-bank*.37*(1.-smoothstep(.0,.4,vP.y));
        }
        gl_FragColor=vec4(finish(c),1.);
      }`,
  })
  const water = new Reflector(new T.PlaneGeometry(66, 72), {
    textureWidth: cpu ? 256 : 640,
    textureHeight: cpu ? 160 : 384,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        t: { value: 0 },
        night: { value: +dark },
        garden: { value: +(!dark && !eden) },
        grain: { value: null },
      },
      vertexShader: `
        uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 pos;
        void main(){vUv=textureMatrix*vec4(position,1.);pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader:
        common +
        `
        uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 pos;
        uniform float garden;
        float wake(vec2 p,vec2 center,vec2 size,float phase){
          float radius=length((p-center)/size);
          float wave=.5+.5*cos(23.*radius-2.17*t+phase);
          return wave*exp(-3.2*abs(radius-1.));
        }
        void main(){
          vec2 p=pos.xz*vec2(.052,.32);
          float h=texture2D(grain,p+vec2(.006,.022)*t).b-.5;
          h+=.6*texture2D(grain,p*1.72-vec2(.019,.011)*t).b-.3;
          vec2 uv=vUv.xy/vUv.w+vec2(.009,.047)*h;
          vec3 reflection=texture2D(tDiffuse,uv).rgb;
          vec3 c=mix(vec3(.129,.394,.425),vec3(.096,.124,.16),night);
          c=mix(c,reflection,.69)+h*.16;
          c+=smoothstep(.32,.431,h)*vec3(.92,.69,.39);
          float cove=garden*smoothstep(25.,31.,-pos.z);
          if(cove>0.){
            vec2 q=pos.xz;
            float streak=texture2D(grain,q*vec2(.067,2.2)+vec2(.007*t,h*.035)).b;
            float ripples=wake(q,vec2(-1.76,-32.36),vec2(1.41,.49),.14)
              +wake(q,vec2(.14,-34.48),vec2(1.14,.47),.7)
              +wake(q,vec2(2.19,-33.59),vec2(.62,.33),1.9)
              +wake(q,vec2(4.62,-35.3),vec2(.75,.41),2.6);
            ripples+=wake(q,vec2(-2.44,-30.21),vec2(.58,.422),.29)
              +wake(q,vec2(-.684,-29.67),vec2(.84,.81),1.07)
              +wake(q,vec2(2.09,-30.56),vec2(.89,.58),.88)
              +wake(q,vec2(-4.15,-35.06),vec2(1.16,.683),3.5);
            vec3 pond=mix(vec3(.106,.127,.118),vec3(.321,.349,.372),smoothstep(-4.,4.,pos.x));
            pond+=h*.103+(streak-.5)*.096;
            float foam=smoothstep(.742,.854,streak+.138*ripples);
            vec3 glimmer=vec3(.79,.775,.63)*(.45*foam+.73*smoothstep(.71,1.03,ripples)*streak);
            float gaze=1.-normalize(cameraPosition-pos).y;
            float silver=.241+.366*gaze*gaze;
            vec3 wash=mix(pond,reflection,silver);
            wash+=vec3(.046,.038,.019)*ripples;
            c=mix(c,wash+glimmer,cove);
          }
          gl_FragColor=vec4(finish(c),1.);
        }`,
    },
  })
  water.rotation.x = -Math.PI / 2
  water.position.z = -11
  water.material.uniforms.grain = uniforms.grain
  water.material.uniforms.t = uniforms.t
  const size = cpu ? 1024 : 2048
  const map = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  function bake(scene, renderer) {
    const light = new T.OrthographicCamera(-47, 47, 47, -47, 0.1, 180)
    light.position.copy(uniforms.sun.value).multiplyScalar(90)
    light.lookAt(0, 0, 0)
    light.updateMatrixWorld()
    uniforms.sunMatrix.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide })
    renderer.setRenderTarget(map)
    renderer.render(scene, light)
    renderer.setRenderTarget(null)
    scene.overrideMaterial.dispose()
    scene.overrideMaterial = null
    uniforms.depthMap.value = map.depthTexture
    scene.add(sky, water)
  }
  const solid = paint.clone()
  solid.side = T.FrontSide
  solid.uniforms = uniforms
  return {
    solid,
    paint,
    uniforms,
    bake,
    water,
    dispose() {
      solid.dispose()
      paint.dispose()
      sky.material.dispose()
      map.dispose()
      water.dispose()
      uniforms.grain.value.dispose()
    },
  }
}
