import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'

const noise=new ImprovedNoise()
export const TAU=Math.PI*2
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
export const color=(hex)=>new T.Color(hex).convertLinearToSRGB()
export const fb=(x,z)=>noise.noise(x,z,3)+.5*noise.noise(x*2,z*2,11)+.25*noise.noise(x*4,z*4,7)
export function randomSeed(seed){
  return (a=0,b=1)=>mix(a,b,((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296)
}

// A repeating field of fine grain, long brush strokes and smoothly varying clouds.
function paper(){
  const size=512,data=new Uint8Array(size*size*4),r=randomSeed(91)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x
    data[i*4]=r(0,255)
    data[i*4+1]=128+112*noise.noise(x/4,y/28,3)
    data[i*4+2]=128+120*noise.noise(x/64,y/64,0)
    data[i*4+3]=255
  }
  const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
const common=`
  uniform sampler2D grain;
  uniform float t;
  uniform float night;
  uniform vec3 mist;
  float clouds(vec2 p){
    return .58*texture2D(grain,p).b+.27*texture2D(grain,p*2.6).b+.15*texture2D(grain,p*7.7).b;
  }
  vec3 finish(vec3 c){
    vec2 u=gl_FragCoord.xy/512.;
    vec2 g=texture2D(grain,u).rg-.5;
    return c+g.r*.052+g.g*.028;
  }`
export function paints(dark){
  const uniforms={
    grain:{value:paper()},t:{value:0},night:{value:+dark},
    mist:{value:color(dark?0xb36547:0xc4d6c3)},
    sunMatrix:{value:new T.Matrix4()},depthMap:{value:null},
  }
  const sky=new T.Mesh(new T.SphereGeometry(210,36,24),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:common+`
      varying vec3 dir;
      void main(){
        vec3 q=normalize(dir);
        float h=smoothstep(-.07,.67,q.y);
        vec2 p=q.xz/(max(.02,q.y)+.25)*vec2(.11,.24)+.739+t*.00068;
        float cloud=smoothstep(.47,.68,clouds(p));
        float glow=max(dot(q,normalize(vec3(-.62,.38,-1.))),0.);
        vec3 day=mix(vec3(.985,.909,.708),vec3(.239,.557,.708),pow(h,.56));
        day=mix(day,vec3(1.,.96,.83),.55*cloud+pow(glow,14.)*.26);
        vec3 smoke=mix(vec3(.88,.395,.15),vec3(.053,.081,.097),pow(h,.26));
        smoke+=cloud*vec3(.095,.075,.037);
        gl_FragColor=vec4(finish(mix(day,smoke,night)),1.);
      }`
  }))
  sky.renderOrder=-5;sky.frustumCulled=false
  const paint=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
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
    fragmentShader:common+`
      varying vec3 vColor,vN,vP;
      varying vec4 vShade;
      uniform sampler2D depthMap;
      float shadow(vec3 n){
        vec3 coord=.5+.5*vShade.xyz;
        if(max(abs(coord.x-.5),abs(coord.y-.5))>.498)return 0.;
        float shade=0.;
        for(int i=0;i<2;i++)for(int j=0;j<2;j++){
          float dep=texture2D(depthMap,coord.xy+(vec2(i,j)-.5)*.00072).x;
          shade+=.25*smoothstep(.00045,.0015,coord.z-dep);
        }
        return shade;
      }
      void main(){
        vec3 view=cameraPosition-vP;
        float d=length(view);
        vec3 eye=view/d;
        vec3 n=normalize(vN);
        if(!gl_FrontFacing)n=-n;
        vec3 sun=normalize(vec3(-.65,.92,.43));
        float lit=dot(n,sun);
        float direct=max(.0,lit);
        float sh=shadow(n);
        vec3 light=vec3(.73,.758,.78)+.08*n.y+vec3(.32,.30,.216)*direct;
        light*=mix(vec3(1.),vec3(.69,.72,.81),sh);
        vec2 p=vec2(vP.x+vP.z*.53,vP.y+vP.z*.37);
        float patina=texture2D(grain,p*.103).g-.5;
        float stain=texture2D(grain,p*.46).b-.5;
        float stroke=texture2D(grain,p*.31).r-.5;
        vec3 c=vColor*light*(1.+patina*.21+stain*.125+stroke*.12);
        float edge=smoothstep(.04,.31,abs(dot(eye,n)));
        c*=.73+.27*edge;
        c+=vec3(.115,.086,.05)*pow(max(.0,dot(normalize(eye+sun),n)),28.)*(1.-sh);
        c=mix(c,c*vec3(.68,.59,.61)+vec3(.22,.074,.019)*max(.0,-n.y),night);
        float haze=1.-exp(-pow(max(0.,d-5.)*.014,1.53));
        c=mix(c,mist,haze*.89);
        gl_FragColor=vec4(finish(c),1.);
      }`
  })
  const water=new Reflector(new T.PlaneGeometry(66,57),{
    textureWidth:512,textureHeight:320,multisample:0,clipBias:.002,
    shader:{
      uniforms:{...Reflector.ReflectorShader.uniforms,t:{value:0},night:{value:+dark},grain:{value:null}},
      vertexShader:`
        uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 pos;
        void main(){vUv=textureMatrix*vec4(position,1.);pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader:common+`
        uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 pos;
        void main(){
          vec2 p=pos.xz*vec2(.052,.32);
          float h=texture2D(grain,p+vec2(.006,.022)*t).b-.5;
          h+=.6*texture2D(grain,p*1.72-vec2(.019,.011)*t).b-.3;
          vec2 uv=vUv.xy/vUv.w+vec2(.009,.047)*h;
          vec3 reflection=texture2D(tDiffuse,uv).rgb;
          vec3 c=mix(vec3(.303,.606,.66),vec3(.096,.124,.16),night);
          c=mix(c,reflection,.5)+h*.16;
          c+=smoothstep(.32,.431,h)*vec3(.56,.51,.38);
          gl_FragColor=vec4(finish(c),1.);
        }`
    }
  })
  water.rotation.x=-Math.PI/2
  water.position.z=-7
  water.material.uniforms.grain=uniforms.grain
  water.material.uniforms.t=uniforms.t
  const size=2048
  const map=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)})
  function bake(scene,renderer){
    const light=new T.OrthographicCamera(-47,47,47,-47,.1,180)
    light.position.set(-52,73.6,34.4);light.lookAt(0,0,0);light.updateMatrixWorld()
    uniforms.sunMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    scene.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide})
    renderer.setRenderTarget(map);renderer.render(scene,light);renderer.setRenderTarget(null)
    scene.overrideMaterial.dispose();scene.overrideMaterial=null
    uniforms.depthMap.value=map.depthTexture
    scene.add(sky,water)
  }
  return {paint,uniforms,bake,water,dispose(){
    map.dispose();water.dispose();uniforms.grain.value.dispose()
  }}
}
