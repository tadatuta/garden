import { DataTexture, LinearFilter, ShaderMaterial } from 'three'

// All fires share one small field. Encode an energy-weighted vector to
// the burning timber, the height of the core and the incident radiance.
// This keeps the cost of lighting a wall independent of the fire count.
const x0 = 20,
  z0 = -76,
  width = 64,
  depth = 52
export function fireField(hearths) {
  const cols = width * 2,
    rows = depth * 2
  const data = new Uint8Array(4 * cols * rows)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + (i + 0.5) / 2,
        z = z0 + (j + 0.5) / 2
      let energy = 0,
        dx = 0,
        height = 0,
        dz = 0
      for (const p of hearths) {
        const u = p.x - x,
          v = p.z - z
        const d2 = (u * u + v * v) / (p.size * p.size)
        if (d2 >= 36) continue
        const weight = (1 - d2 / 36) ** 2 / (1 + 0.23 * d2)
        energy += weight
        dx += u * weight
        dz += v * weight
        height += (p.y + 1.48 * p.size) * weight
      }
      const k = 4 * (j * cols + i)
      if (!energy) continue
      data[k] = Math.round(128 + (11 * dx) / energy)
      data[k + 1] = Math.round(128 + (11 * dz) / energy)
      data[k + 2] = Math.max(0, Math.min(255, Math.round(32 + (8 * height) / energy)))
      data[k + 3] = Math.round(255 * (1 - Math.exp(-1.65 * energy)))
    }
  }
  const map = new DataTexture(data, cols, rows)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

// The host moves each wick or lamp. Bend the actual local flame above
// that attachment, preserving the painted colour along each tongue.
export function smallFlame(w, height) {
  return new ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    uniforms: { time: w.uniforms?.time ?? { value: 0 }, height: { value: height } },
    vertexShader: `varying vec3 dye; varying float edge,lift,fold;
     uniform float time,height;
     void main(){
       lift=clamp(position.y/height,0.,1.);
       vec3 stem=position;
       float phase=dot(position.xz,vec2(6.,-5.))/height+modelMatrix[3].x;
       float t=12.6*time-4.45*lift+phase;
       fold=sin(t)+.41*cos(1.86*t);
       stem.xz+=height*lift*lift*vec2(.068*fold,.049*cos(10.*time-5.*lift+phase));
       vec4 p=modelViewMatrix*vec4(stem,1.);
       dye=color;
       edge=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
       gl_Position=projectionMatrix*p;
     }`,
    fragmentShader: `varying vec3 dye; varying float edge,lift,fold;
     void main(){
       float core=smoothstep(.22,.98,edge)*(1.-smoothstep(.16,.79,lift-.081*fold));
       vec3 fire=mix(dye,vec3(1.,.942,.69),core);
       float tip=1.-smoothstep(.68,1.03,lift-.061*fold);
       gl_FragColor=vec4(fire,(.15+.84*smoothstep(.0,.72,edge))*tip);
     }`,
  })
}

export const firelight = `
 uniform sampler2D hearthMap;
 float flicker(vec2 p,float t){
   return .91+.115*sin(3.42*t+p.x*.93)+.078*sin(6.13*t-p.y*1.36)+.036*cos(12.6*t+p.x);
 }
 vec4 radiantHeat(vec3 p, float t){
   vec2 uv=(p.xz-vec2(${x0}.,${z0}.))/vec2(${width}.,${depth}.);
   vec4 field=texture2D(hearthMap,uv);
   vec2 offset=(field.rg*255.-128.)/11.;
   float lift=(field.b*255.-32.)*.125-p.y;
   vec3 toFire=vec3(offset.x,lift,offset.y);
   float power=field.a*flicker(p.xz+offset,t)/(1.+.123*lift*lift);
   return vec4(toFire*inversesqrt(.36+dot(toFire,toFire)),power);
 }
`
