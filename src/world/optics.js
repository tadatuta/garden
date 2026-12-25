import * as T from 'three'

// All the scene shaders output pigment colours in display space. Keep these
// coordinates for the final grade, and integrate light in a separate target.
const vertex = `
 varying vec2 q;
 void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }`
const depth = `
 varying vec2 q;
 uniform sampler2D colours, depthField;
 uniform vec2 pixel,frustum;
 uniform vec3 eye;
 uniform mat3 rotation;
 uniform float night;
 uniform vec2 limits;
 float zAt(vec2 p){
   float t=texture2D(depthField,p).x;
   return limits.x*limits.y/(limits.y+t*(limits.x-limits.y));
 }
 vec3 ray(vec2 p){return vec3((p*2.-1.)*frustum,-1.);}
 vec3 positionAt(vec2 p){return ray(p)*zAt(p);}
 float luma(vec3 c){return dot(c,vec3(.254,.662,.084));}
 float jitter(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
`
// Light shafts terminate at the actual surface. Their visibility uses the
// same orthographic projection as the shadows on the landscape.
const air =
  depth +
  `
 uniform mat4 lightMatrix;
 uniform sampler2D shadow, grain;
 uniform vec3 sun;
 void main(){
  vec3 v=rotation*ray(q);
  float d=min(85.,zAt(q));
  float dl=d/float(STEPS);
  vec3 delta=v*dl;
  vec3 point=eye+delta*jitter(gl_FragCoord.xy);
  vec3 stepLight=(lightMatrix*vec4(delta,0.)).xyz*.5;
  vec3 lightPos=(lightMatrix*vec4(point,1.)).xyz*.5+.5;
  float airLight=0.;
  for(int i=0;i<STEPS;i++){
    float visible=step(lightPos.z-.00015,texture2D(shadow,lightPos.xy).x);
    float density=.12+.88*exp(-.098*max(0.,point.y-1.));
    airLight+=visible*density*exp(-.012*float(i)*dl);
    lightPos+=stepLight;point+=delta;
  }
  float alignment=max(0.,dot(sun,normalize(v)));
  float shafts=airLight*dl*(.003+.017*pow(alignment,5.));
  vec3 bloom=vec3(0.);
  for(int x=0;x<2;x++)for(int y=0;y<2;y++){
    vec3 c=texture2D(colours,q+(vec2(x,y)-.5)*pixel*2.).rgb;
    bloom+=c*c*smoothstep(.62,1.,max(luma(c),.91*c.r))*.25;
  }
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
const final =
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
   float w=min(47.,r/(2.*pixel.y*frustum.y*z));
   float phase=6.283*jitter(floor(gl_FragCoord.xy))*(.20+.80*smoothstep(1.1,5.,z));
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
   return 1.-min(.54,ao*mix(1.81,2.93,smoothstep(1.2,5.,z))/float(SAMPLES));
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
   vec3 sharpen=a+.33*(a-neighbours);
   return mix(sharpen,mix(along,neighbours,.26),smoothstep(.094,.54,strength)*.72);
 }
 void main(){
   vec3 p=positionAt(q);
   vec3 base=texture2D(colours,q).rgb;
   vec3 c=antialias(base);
   float shade=p.z< -225.?1.:contact(p);
   c*=mix(vec3(.97,.972,1.),vec3(1.),shade)*shade;
   vec4 glow=texture2D(soft,q);
   vec3 veil=mix(vec3(1.,.815,.493),vec3(.47,.20,.102),night)*glow.a;
   c+=veil*(1.-clamp(c,0.,1.))*.73;
   c+=glow.rgb*vec3(.24,.21,.16)*(1.-c*.77)*(1.+night);
   float value=luma(c);
   c=mix(vec3(value),c,1.064);
   c+=vec3(-.021,.004,.031)*(1.-smoothstep(.11,.53,value));
   c+=vec3(.027,.007,-.013)*smoothstep(.55,.93,value);
   c=clamp((c-.40)*1.062+.395,0.,1.);
   c=mix(c,c*c*(3.-2.*c),.126);
   c+=.014*(texture2D(grain,gl_FragCoord.xy/512.).r-.5);
   gl_FragColor=vec4(c,1.);
 }`
export function optics(w) {
  const { cpu, uniforms } = w
  const screen = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const a = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const b = a.clone()
  const size = new T.Vector2()
  const u = {
    colours: { value: screen.texture },
    depthField: { value: screen.depthTexture },
    soft: { value: a.texture },
    source: { value: null },
    spread: { value: new T.Vector2() },
    sun: uniforms.sun,
    lightMatrix: uniforms.sm,
    shadow: uniforms.shadowMapTex,
    grain: uniforms.grain,
    pixel: { value: new T.Vector2() },
    rotation: { value: new T.Matrix3() },
    eye: { value: new T.Vector3() },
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
    compose = pass(final)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  quad.frustumCulled = false
  function draw(renderer, camera) {
    const { x, y } = renderer.getDrawingBufferSize(size)
    const width = Math.max(1, Math.ceil(x / 4)),
      height = Math.max(1, Math.ceil(y / 4))
    screen.setSize(x, y)
    a.setSize(width, height)
    b.setSize(width, height)
    renderer.setRenderTarget(screen)
    renderer.render(w.scene, camera)
    u.eye.value.copy(camera.position)
    u.rotation.value.setFromMatrix4(camera.matrixWorld)
    const m = camera.projectionMatrix.elements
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
    quad.material = compose
    renderer.setRenderTarget(null)
    renderer.render(quad, ortho)
  }
  const dispose = w.dispose
  w.dispose = () => {
    for (const item of [screen, a, b, quad.geometry, gather, blur, compose]) item.dispose()
    dispose()
  }
  w.draw = draw
}
