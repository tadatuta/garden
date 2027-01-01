import { firelight } from './firelight.js'
import * as T from 'three'

// All the scene shaders output pigment colours in display space. Keep these
// coordinates for the final grade, and integrate light in a separate target.
const vertex = `
 varying vec2 q;
 void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }`
const depth = `
 varying vec2 q;
 uniform sampler2D colours, depthField;
 uniform vec2 pixel,frustum,shift;
 uniform vec3 eye;
 uniform mat3 rotation;
 uniform float night;
 uniform vec2 limits;
 float zAt(vec2 p){
   float t=texture2D(depthField,p).x;
   return limits.x*limits.y/(limits.y+t*(limits.x-limits.y));
 }
 vec3 ray(vec2 p){return vec3((p*2.-1.+shift)*frustum,-1.);}
 vec3 positionAt(vec2 p){return ray(p)*zAt(p);}
 float luma(vec3 c){return dot(c,vec3(.254,.662,.084));}
 float jitter(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
`
// Light shafts terminate at the actual surface. Their visibility uses the
// same orthographic projection as the shadows on the landscape.
const air =
  depth +
  firelight +
  `
 uniform float time;
 uniform mat4 lightMatrix;
 uniform sampler2D shadow, grain;
 uniform vec3 sun;
 void main(){
  vec3 v=rotation*ray(q);
  // Integrate metres, not view-space z, even at the edge of a wide lens.
  float d=min(94.,zAt(q)*length(v));
  v=normalize(v);
  float dl=d/float(STEPS);
  vec3 delta=v*dl;
  vec3 point=eye+delta*jitter(gl_FragCoord.xy);
  vec3 stepLight=(lightMatrix*vec4(delta,0.)).xyz*.5;
  vec3 lightPos=(lightMatrix*vec4(point,1.)).xyz*.5+.5;
  float airLight=0.,embers=0.;
  vec2 wind=vec2(.0034,-.0012)*time;
  for(int i=0;i<STEPS;i++){
    float visible=step(lightPos.z-.00015,texture2D(shadow,lightPos.xy).x);
    float roll=textureLod(grain,point.xz*vec2(.021,.034)-wind+point.y*vec2(.004,.023),1.).b;
    float vapour=smoothstep(.28,.71,roll);
    float density=.06+(.42+1.21*vapour)*exp(-.139*max(0.,point.y-1.));
    float through=exp(-.014*float(i)*dl);
    airLight+=visible*density*through;
    if(point.x>24. && point.z< -28. && point.y<18.){
      vec4 heat=radiantHeat(point,time);
      embers+=heat.a*(.28+.96*vapour)*through;
    }
    lightPos+=stepLight;point+=delta;
  }
  float alignment=max(0.,dot(sun,v));
  float shafts=airLight*dl*mix(.00074+.0032*pow(alignment,5.),.0027+.016*pow(alignment,5.),night);
  vec3 bloom=vec3(0.);
  for(int x=0;x<2;x++)for(int y=0;y<2;y++){
    vec3 c=texture2D(colours,q+(vec2(x,y)-.5)*pixel*2.).rgb;
    bloom+=c*c*smoothstep(.62,1.,max(luma(c),.91*c.r))*.25;
  }
  // Low amber light belongs to the air between observer and fire.
  // The depth limit above keeps the backs of the gables in silhouette.
  bloom+=vec3(.71,.34,.093)*(1.-exp(-.21*embers*dl));
  gl_FragColor=vec4(bloom,shafts);
 }`
const diffuse = `
 varying vec2 q;
 uniform vec2 spread;
 uniform sampler2D source;
 void main(){
   vec4 s=texture2D(source,q)*.227027;
   for(int k=-1;k<2;k+=2){
     s+=texture2D(source,q+spread*float(k)*1.384615)*.316216;
     s+=texture2D(source,q+spread*float(k)*3.230769)*.070270;
   }
   gl_FragColor=s;
 }`
// Occlusion from two rings of neighbours around the view-space tangent.
// A shorter derivative on either side avoids normals across silhouettes.
const ambient =
  depth +
  `
 uniform sampler2D soft,grain;
 vec3 smallDelta(vec3 p,vec2 d){
   vec3 a=positionAt(q+d)-p,b=p-positionAt(q-d);
   return abs(a.z)<abs(b.z)?a:b;
 }
 float contact(vec3 p){
   vec3 dx=smallDelta(p,vec2(pixel.x,0.)),dy=smallDelta(p,vec2(0.,pixel.y));
   vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1e-10));
   float z=-p.z,r=clamp(.24+.022*z,.24,2.5);
   float w=min(64.,r/(2.*pixel.y*frustum.y*z));
   float phase=6.283*jitter(floor(gl_FragCoord.xy));
   vec2 dir=vec2(cos(phase),sin(phase));
   float ao=0.;
   for(int i=0;i<SAMPLES;i++){
     float t=(float(i)+.4)/float(SAMPLES);
     vec2 duv=dir*pixel*(1.35+w*t*t);
     vec3 delta=positionAt(q+duv)-p;
     float d2=dot(delta,delta);
     float horizon=max(0.,dot(delta,n)*inversesqrt(d2+.000001)-.105);
     ao+=horizon*max(0.,1.-d2/(r*r));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   return 1.-min(.49,ao*mix(1.74,2.57,smoothstep(1.2,5.,z))/float(SAMPLES));
 }
 void main(){
   vec3 p=positionAt(q);
   gl_FragColor=vec4(p.z< -175.?1.:contact(p),0.,0.,1.);
 }`
// Average the stochastic samples within each surface only. Never blur
// a dark foreground silhouette onto the sky or across a nearby face.
const final =
  depth +
  `
 uniform sampler2D soft,grain,occlusion;
 float shadowAt(vec3 p){
    float shade=texture2D(occlusion,q).r*1.63;
    float total=1.63;
    float scale=.0016-p.z*pixel.y*3.9;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      if(x==0&&y==0) continue;
      vec2 point=q+pixel*vec2(x,y)*1.195;
      float weight=1.-smoothstep(scale*.23,scale*1.58,abs(zAt(point)+p.z));
      shade+=weight*texture2D(occlusion,point).r;
      total+=weight;
    }
    return shade/total;
 }
 // Smooth diagonal steps while leaving the painted craquelure intact.
 vec3 antialias(vec3 a){
   vec2 v=pixel*.65;
   vec3 b=texture2D(colours,q+vec2(-v.x,v.y)).rgb;
   vec3 c=texture2D(colours,q+v).rgb;
   vec3 d=texture2D(colours,q-v).rgb;
   vec3 e=texture2D(colours,q+vec2(v.x,-v.y)).rgb;
   vec2 slope=vec2(luma(b+c-d-e),luma(b+d-c-e));
   float strength=length(slope);
   vec2 dir=pixel*slope/(strength+.001);
   vec3 along=.5*(texture2D(colours,q+dir*.78).rgb+texture2D(colours,q-dir*.78).rgb);
   vec3 neighbours=(b+c+d+e)*.25;
   // Limit the unsharp mask to the local range. This keeps the dark
   // ink contour without a white ring on hair against the sky.
   vec3 low=min(a,min(min(b,c),min(d,e)));
   vec3 high=max(a,max(max(b,c),max(d,e)));
   vec3 sharpen=clamp(a+.29*(a-neighbours),low-.009,high+.009);
   return mix(sharpen,mix(along,neighbours,.26),smoothstep(.094,.54,strength)*.72);
 }
 void main(){
   vec3 p=positionAt(q);
   vec3 base=texture2D(colours,q).rgb;
   vec3 c=antialias(base);
   float shade=p.z< -175.?1.:shadowAt(p);
   // Preserve the warmer bounced light in occluded folds and faces.
   vec3 bounce=mix(vec3(.21,.105,.047),vec3(.132,.061,.036),night);
   c*=mix(bounce,vec3(1.),shade*shade*.29+.71*shade);
   vec4 glow=texture2D(soft,q);
   vec3 veil=mix(vec3(.887,.919,.856),vec3(.47,.20,.102),night)*glow.a;
   float foreground=smoothstep(.35,4.,-p.z);
   c+=veil*(1.-clamp(c,0.,1.))*.73*foreground;
   c+=glow.rgb*mix(vec3(.124,.124,.105),vec3(.48,.42,.32),night)*(1.-c*.77)*(.48+.52*foreground);
   // Aerial perspective over the two valleys. Apply the wash after
   // contact shadows, or the relief of hidden hills prints through the sky.
   float height=smoothstep(8.,29.,eye.y)*(1.-smoothstep(17.,36.,abs(eye.x)));
   if(height>0. && p.z< -40.){
     vec3 offset=rotation*p;
     vec3 world=eye+offset;
     vec3 ray=normalize(offset);
     float rim=smoothstep(32.,42.,abs(world.x))*smoothstep(48.,77.,length(offset));
     float air=height*smoothstep(.5,.79,-ray.z)*smoothstep(40.,60.,-p.z);
     float depth=max(smoothstep(55.,77.,-world.z),rim*smoothstep(21.,42.,-world.z));
     // From high over the lake the distant ridge sits below eye level.
     // Measure the angle down the valley, including at the sides of the lens.
     float high=smoothstep(23.,35.,eye.y)*(1.-smoothstep(23.,60.,abs(eye.z)));
     float slope=ray.y/max(.1,-ray.z);
     float farBank=max(smoothstep(51.,63.,-world.z),smoothstep(32.,38.,abs(world.x)));
     float haze=high*farBank*smoothstep(.41,.69,-ray.z)*smoothstep(40.,51.,-p.z);
     if(air*depth+haze>0.){
       vec2 uv=ray.xy*vec2(.48,1.02)+vec2(.37,.27);
       float cloud=texture2D(grain,uv).b+.31*texture2D(grain,uv*3.7).b-.655;
       vec3 sky=mix(vec3(.881,.86,.689),vec3(.339,.651,.73),smoothstep(-.32,.09,ray.y));
       sky=mix(sky,mix(vec3(.88,.854,.69),vec3(.32,.62,.72),smoothstep(-.455,-.10,slope)),high);
       sky+=.112*cloud;
       float fade=max(smoothstep(71.,97.,-world.z),smoothstep(1.,14.,world.y)*rim);
       vec3 blue=mix(vec3(.244,.485,.536),sky,fade);
       // The sky dome already has its own drifting cloud and smoke.
       // Preserve their relief above the distant ridge from the high bank.
       float dome=smoothstep(.94*limits.y,.995*limits.y,-p.z);
       c=mix(c,blue,air*depth*(.56+.44*fade)*(1.-dome*.58*smoothstep(-.13,.09,ray.y)));
       c=mix(c,sky,haze*smoothstep(-.54,-.38,slope));
     }
   }
   float value=luma(c);
   c=mix(vec3(value),c,1.039);
   c+=vec3(-.011,.004,.022)*(1.-smoothstep(.08,.47,value));
   c+=vec3(.019,.009,-.006)*smoothstep(.48,.89,value);
   c=clamp((c-.40)*1.038+.40,0.,1.);
   c=mix(c,c*c*(3.-2.*c),.095);
   // Ivory highlights and a slightly raised ink floor in daylight.
   c=mix(vec3(.023,.027,.019)+vec3(.959,.957,.924)*c,c,night);
   c+=.009*(texture2D(grain,gl_FragCoord.xy/512.).r-.5);
   gl_FragColor=vec4(c,1.);
 }`
export function optics(w) {
  const { cpu, uniforms } = w
  const screen = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  screen.samples = cpu ? 0 : 2
  const ao = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, format: T.RedFormat })
  const a = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const b = a.clone()
  const size = new T.Vector2()
  const u = {
    colours: { value: screen.texture },
    depthField: { value: screen.depthTexture },
    occlusion: { value: ao.texture },
    soft: { value: a.texture },
    source: { value: null },
    spread: { value: new T.Vector2() },
    sun: uniforms.sun,
    lightMatrix: uniforms.sm,
    shadow: uniforms.shadowMapTex,
    grain: uniforms.grain,
    time: uniforms.time,
    hearthMap: uniforms.hearthMap,
    pixel: { value: new T.Vector2() },
    rotation: { value: new T.Matrix3() },
    eye: { value: new T.Vector3() },
    shift: { value: new T.Vector2() },
    frustum: { value: new T.Vector2() },
    limits: { value: new T.Vector2() },
    night: { value: 0 },
  }
  const pass = (fragmentShader) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader,
      uniforms: u,
      defines: { SAMPLES: cpu ? 10 : 16, STEPS: cpu ? 12 : 24 },
      depthWrite: false,
      depthTest: false,
    })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass(air))
  const gather = quad.material,
    blur = pass(diffuse),
    gatherAO = pass(ambient),
    compose = pass(final)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  quad.frustumCulled = false
  function draw(renderer, camera) {
    const { x, y } = renderer.getDrawingBufferSize(size)
    const width = Math.max(1, Math.ceil(x / 4)),
      height = Math.max(1, Math.ceil(y / 4))
    w.updateSun(renderer, w.shadowFocus ?? camera.position)
    screen.setSize(x, y)
    ao.setSize(cpu ? Math.ceil(x * 0.66) : x, cpu ? Math.ceil(y * 0.66) : y)
    a.setSize(width, height)
    b.setSize(width, height)
    renderer.setRenderTarget(screen)
    renderer.render(w.scene, camera)
    u.eye.value.copy(camera.position)
    u.rotation.value.setFromMatrix4(camera.matrixWorld)
    const m = camera.projectionMatrix.elements
    u.shift.value.set(m[8], m[9])
    u.frustum.value.set(1 / m[0], 1 / m[5])
    u.limits.value.set(camera.near, camera.far)
    u.night.value = T.MathUtils.smoothstep(camera.position.x, 32, 44)
    u.pixel.value.set(1 / x, 1 / y)
    quad.material = gather
    renderer.setRenderTarget(a)
    renderer.render(quad, ortho)
    quad.material = blur
    u.source.value = a.texture
    u.spread.value.set(1.5 / width, 0)
    renderer.setRenderTarget(b)
    renderer.render(quad, ortho)
    u.source.value = b.texture
    u.spread.value.set(0, 1.5 / height)
    renderer.setRenderTarget(a)
    renderer.render(quad, ortho)
    quad.material = gatherAO
    renderer.setRenderTarget(ao)
    renderer.render(quad, ortho)
    quad.material = compose
    renderer.setRenderTarget(null)
    renderer.render(quad, ortho)
  }
  const dispose = w.dispose
  w.dispose = () => {
    for (const item of [screen, ao, a, b, quad.geometry, gather, blur, gatherAO, compose]) item.dispose()
    dispose()
  }
  w.draw = draw
}
