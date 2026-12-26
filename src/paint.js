import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const noise = new ImprovedNoise()
export const TAU = Math.PI * 2
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x))
// Every channel of a painted swatch is an eight-bit sample. Cache the
// exact Three.js transfer curve, including its rounding, but return a fresh
// mutable colour to each brush. Colour objects and CSS strings still work.
const pigment = Float64Array.from(
  { length: 256 },
  (_, i) => new T.Color(i * 0x010101).convertLinearToSRGB().r
)
export function color(hex) {
  if (!Number.isInteger(hex) || hex < 0 || hex > 0xffffff) return new T.Color(hex).convertLinearToSRGB()
  return new T.Color(pigment[hex >>> 16], pigment[(hex >>> 8) & 255], pigment[hex & 255])
}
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
