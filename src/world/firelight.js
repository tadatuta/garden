import { DataTexture, LinearFilter } from 'three'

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
