// The painted contours constrain width, height and contact. Resample the
// source mesh in the space between those constraints, before skinning.
import { nativeHead } from './nativeHead.js'
import { MathUtils } from 'three'
import { forgeF, forgeM, rocketF, rocketM } from './castData.js'

const { smoothstep, lerp, clamp } = MathUtils
const bell = (x) => Math.exp(-x * x)
function form(data, family, feminine) {
  const surface = Uint8Array.from(atob(data.surface), (c) => c.charCodeAt(0))
  const digits = data.digits.map(([a, b, c]) => {
    const length = a + b + c
    return { proximal: a / length, distal: (a + b) / length, length }
  })
  return { surface, digits, family, feminine }
}
const forge = [form(forgeM, 'HumanForge', false), form(forgeF, 'HumanForge', true)]
const rocket = [form(rocketM, 'Rocketbox', false), form(rocketF, 'Rocketbox', true)]

// Use the atlas anchor, not runtime scale. A portrait can be assembled
// on an isolated unit-scale copy of its body and then placed on a mount.
export function casting({ u, v }, feminine = false) {
  const lead =
    u < 432 ||
    (u < 1376 &&
      (v >= 830 || (u >= 880 && u <= 910 && v >= 700 && v <= 716) || (u === 716 && v === 746))) ||
    (u === 1465 && v === 733)
  return (lead ? forge : rocket)[Number(!!feminine)]
}
export function principal(feminine = false) {
  return forge[Number(feminine)]
}

// Grid origin is the chin. Pin the lid margins to the blink rig and
// blend back to the sitter's own jaw, hairline and vermilion border.
export function facialDepth(model, x, y, z) {
  const u = Math.abs(x)
  if (!model || u >= 0.65 || y <= -0.93 || y >= 0.58 || z <= 0.12) return z
  const a = u * 40,
    b = (1 + y) * 40,
    i = Math.floor(a) + 29 * Math.floor(b),
    field = model.surface
  const line = (k) => lerp(field[k], field[k + 1], a % 1)
  const depth = lerp(line(i), line(i + 29), b % 1) / 255
  const mask =
    smoothstep(z, 0.12, 0.49) *
    (1 - smoothstep(u, 0.46, 0.65)) *
    smoothstep(y, -0.93, -0.72) *
    (1 - smoothstep(y, 0.34, 0.58))
  const lid = bell((u - 0.263) / 0.22) * bell((y - 0.04) / 0.11)
  const lip = bell(x / 0.217) * bell((y + 0.49) / 0.079)
  const weight = mask * (1 - 0.98 * lid) * (1 - 0.76 * lip)
  return z + 0.63 * weight * 0.144 * Math.tanh((depth - z) / 0.144)
}

// Six axial fields of 13 rows by 32 angles. The ray length is relative
// to the ellipse through the four cardinal landmarks of the same ring.
export function section(model, part, t, angle) {
  if (!model || t <= 0 || t >= 1) return 1
  const y = clamp((t - 0.12) / 0.76, 0, 1) * 12
  const x = ((((angle / (2 * Math.PI)) % 1) + 1) % 1) * 32
  const i = Math.floor(x) % 32
  const base = 29 * 65 + part * 416
  const line = (row) =>
    lerp(model.surface[base + row * 32 + i], model.surface[base + row * 32 + ((i + 1) % 32)], x % 1)
  const r = lerp(line(Math.floor(y)), line(Math.ceil(y)), y % 1)
  return 1 + (smoothstep(t, 0, 0.23) * smoothstep(1 - t, 0, 0.23) * (r - 128)) / 510
}

export function phalanx(model, index) {
  if (!model) return [0.44, 0.68]
  const { proximal, distal } = model.digits[index]
  return [clamp(proximal, 0.33, 0.48), clamp(distal, 0.63, 0.78)]
}

// Small, separately rigged heads have their own units. Fit the surface
// before sampling it for the eyes, lips and paint strokes.
export function fitSkull(mesh, h, model = rocket[0], y0 = 0, x0 = 0, z0 = 0) {
  const p = mesh.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) - x0) / h,
      y = (p.getY(i) - y0) / h,
      z = (p.getZ(i) - z0) / h
    p.setZ(i, z0 + h * facialDepth(model, x, y, z))
  }
  mesh.computeVertexNormals()
  nativeHead(mesh, model, [x0, y0, z0])
}

// For hand-sculpted limbs, use each ring's own centroid. End rings
// and any row outside the indicated span remain exactly in place.
export function fitSpan(mesh, model, part, sides, first, last) {
  const p = mesh.attributes.position
  for (let row = first + 1; row < last; row++) {
    const start = row * sides
    let x = 0,
      y = 0,
      z = 0
    for (let i = start; i < start + sides; i++) {
      x += p.getX(i) / sides
      y += p.getY(i) / sides
      z += p.getZ(i) / sides
    }
    for (let j = 0; j < sides; j++) {
      const i = start + j
      const scale = section(model, part, (row - first) / (last - first), (j * 2 * Math.PI) / sides)
      p.setXYZ(i, x + (p.getX(i) - x) * scale, y + (p.getY(i) - y) * scale, z + (p.getZ(i) - z) * scale)
    }
  }
  mesh.computeVertexNormals()
}

export function supporting(feminine = false) {
  return rocket[Number(feminine)]
}

// Procession masks face down the negative X axis, with Z running from
// ear to ear. Keep both sides of the crest joined along the midline.
export function fitProfile(mesh, h, eye, centre = 0, z = 0) {
  const p = mesh.attributes.position
  for (let i = 0; i < p.count; i++) {
    const depth = (centre - p.getX(i)) / h
    const u = (p.getZ(i) - z) / h
    const y = (p.getY(i) - eye) / h + 0.04
    p.setX(i, centre - h * facialDepth(supporting(), u, y, depth))
  }
  mesh.computeVertexNormals()
  nativeHead(mesh, supporting(), [centre, eye, z], -1)
}
