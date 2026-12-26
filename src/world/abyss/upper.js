import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { expression } from '../acting.js'
import { period } from '../cycle.js'
import { portrait } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { join, rings } from '../sculpt.js'

const bell = (u) => Math.exp(-u * u)
const { smoothstep } = MathUtils
const neck = [0.286, 6.005, 0.367]
const waist = [0.108, 6.432, -0.126]

// The membrane translates the value of the underpainting into blue.
// Carry the same broken strokes across joints in the resting pose.
const wash = (x, y, z) => 0.044 * fb(17 * x - 5 * z, 6 * y + 9 * z)
const umber = color(0x906752)
const ivory = color(0xffedce)

// Each transverse section turns with the bend from the ribs to the nape.
// The exposed surface on the lit side is the back of the reaching shoulder.
function shoulders(m, skin) {
  const rows = [
    [0.064, 6.735, -0.208, 0.001, 0.001, 0.21],
    [0.064, 6.704, -0.208, 0.211, 0.154, 0.21],
    [0.078, 6.611, -0.184, 0.287, 0.218, 0.31],
    [0.108, 6.432, -0.126, 0.314, 0.242, 0.42],
    [0.152, 6.296, -0.059, 0.332, 0.229, 0.54],
    [0.19, 6.187, 0.011, 0.369, 0.215, 0.61],
    [0.218, 6.113, 0.063, 0.396, 0.201, 0.68],
    [0.247, 6.052, 0.113, 0.381, 0.184, 0.76],
    [0.27, 6.005, 0.177, 0.284, 0.159, 0.88],
    [0.285, 5.971, 0.24, 0.161, 0.127, 1.03],
    [0.294, 5.93, 0.336, 0.111, 0.117, 1.16],
    [0.29, 5.908, 0.474, 0.096, 0.097, 1.33],
  ]
  const sections = rows.flatMap((row, i) => {
    const prev = rows[i - 1] ?? row,
      next = rows[i + 1] ?? row
    return [0, 0.25, 0.5, 0.75].map((t) =>
      row.map((v, k) => v + 0.5 * ((prev[k] - v) * (1 - t) ** 2 + (next[k] - v) * t ** 2))
    )
  })
  const dyes = []
  const g = rings(
    m,
    sections.length,
    56,
    (i, angle) => {
      const [x, y, z, w, d, tilt] = sections[i]
      const u = Math.sin(angle),
        v = Math.cos(angle),
        s = i / 4
      const q = Math.abs(u)
      let relief, light, shadow
      if (v > 0) {
        const spine = bell(u / 0.123) * bell((s - 5.1) / 3.2)
        const lumbar = bell((q - 0.23) / 0.164) * bell((s - 3.68) / 1.53)
        const shoulder = s - 0.34 * u
        const blade = bell((q - 0.49 + 0.071 * (s - 6)) / 0.282) * bell((shoulder - 5.9) / 1.67)
        const ridge = bell((shoulder - 6.04 - q) / 0.51) * bell((q - 0.53) / 0.28)
        const tendon = bell((q - 0.36) / 0.18) * bell((s - 9.1) / 1.27)
        relief = 0.028 * blade + 0.009 * ridge + 0.011 * lumbar - 0.015 * spine + 0.012 * tendon
        light = 0.33 * blade + 0.29 * ridge + 0.18 * lumbar + 0.19 * tendon
        shadow = 0.23 * spine
      } else {
        // The underside is hidden by the bend. Keep the ribs shallow
        // where the chest folds towards the suspended waist.
        const rib = bell((s - 4.74 + 1.92 * q) / 0.54) * bell((q - 0.48) / 0.34)
        const chest = bell((s - 5.91 - 0.36 * u) / 1.19) * bell((q - 0.425) / 0.325)
        const sternum = bell(u / 0.133) * bell((s - 6.23) / 1.76)
        const collar = bell((s - 7.84 + 0.94 * q) / 0.46) * bell((q - 0.41) / 0.36)
        relief = 0.01 * rib + 0.03 * chest - 0.011 * sternum + 0.013 * collar
        light = 0.16 * rib + 0.25 * chest + 0.36 * collar
        shadow = 0.31 * sternum + 0.12 * bell((s - 4.83) / 0.48)
      }
      const depth = v * (d + relief)
      const px = x - w * u,
        py = y + depth * Math.sin(tilt) + 0.12 * w * u,
        pz = z + depth * Math.cos(tilt)
      const shade = 0.99 - 0.22 * bell((s - 9) / 1.22) - 0.18 * bell((s - 1.25) / 1.45)
      dyes.push(
        color(skin)
          .lerp(umber, Math.abs(v) * shadow)
          .lerp(ivory, Math.abs(v) * light)
          .multiplyScalar(shade + wash(px, py, pz))
      )
      return [px, py, pz]
    },
    (_x, _y, _z, i) => dyes[i]
  )
  bind(g, 0, 2, (_x, y, z) => smoothstep(z - y, -6.72, -6.12))
  return g
}

// Keep the original reach and wrist positions. Fold the pads towards the
// palm around the knuckles, leaving the thumb free to oppose the fingers.
function reachingArm(m, arm, back, a, b, c, d, size, slot) {
  const start = m.shapes.length
  arm(m, a, b, c, d, size)
  const [g, ...hand] = m.shapes.slice(start)
  const { position: p, color: tint, normal } = g.attributes
  const forearm = new Vector3(...c).sub(new Vector3(...b)).normalize()
  const upperArm = new Vector3(...b).sub(new Vector3(...a)).normalize()
  const bisector = upperArm.clone().add(forearm).normalize()
  const inward = forearm.clone().sub(upperArm).normalize()
  const n = new Vector3()
  const point = new Vector3()
  const along = (x, y, z) => point.set(x - c[0], y - c[1], z - c[2]).dot(forearm)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r = point.set(x - b[0], y - b[1], z - b[2]).dot(bisector)
    const bend = n.fromBufferAttribute(normal, i).dot(inward)
    const flexor = bell((r + 0.294) / 0.157) * smoothstep(bend, -0.32, 0.84)
    const extensor = bell((r - 0.166) / 0.124) * smoothstep(-bend, -0.56, 0.76)
    const taper = pulse(Math.abs(r), 0.072, 0.16, 0.32, 0.455)
    const lift = (0.011 * flexor + 0.008 * extensor) * taper
    p.setXYZ(i, x + lift * n.x, y + lift * n.y, z + lift * n.z)
    const flush = bell(r / 0.147) + 0.44 * bell((along(x, y, z) + 0.065) / 0.039)
    const fold = flush * smoothstep(bend, 0, 0.76)
    const light = 1.024 - 0.19 * fold + 0.054 * (flexor + extensor) + wash(x, y, z)
    tint.setXYZ(
      i,
      tint.getX(i) * light,
      tint.getY(i) * (light - 0.135 * flush),
      tint.getZ(i) * (light - 0.16 * flush)
    )
  }
  g.computeVertexNormals()
  join(back, a, [0.225, 0.207, 0.203], 0.65)
  join(g, a, [0.225, 0.207, 0.203])
  bind(g, slot, slot + 1, (x, y, z) =>
    smoothstep(point.set(x - b[0], y - b[1], z - b[2]).dot(bisector), -0.092, 0.108)
  )
  for (const part of hand) {
    const flex = part === hand.at(-1) ? 0.29 : 1
    bind(
      part,
      slot + 2,
      slot + 3,
      (x, y, z) => flex * smoothstep(along(x, y, z), size * 0.077, size * 0.122)
    )
  }
  const hinge = new Vector3(...c).addScaledVector(forearm, size * 0.085).toArray()
  return { elbow: b, wrist: c, hinge }
}

function likeness(m, skin) {
  const start = m.shapes.length
  portrait(m, [0.29, 5.885, 0.583], 3, [0.524, -0.523, -0.33], {
    size: 0.243,
    skin,
    wig: 0x423123,
    length: 0.58,
  })
  const face = m.faces[0]
  const head = m.shapes[start]
  const { position: p, color: tint } = head.attributes
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = v
    const u = Math.abs(x)
    const front = smoothstep(z, 0.12, 0.52)
    const hollow = bell((u - 0.443) / 0.142) * bell((y + 0.406) / 0.151) * front
    const socket = bell((u - 0.282) / 0.179) * bell((y + 0.064 + 0.18 * (u - 0.28)) / 0.046) * front
    const brow = bell((u - 0.087) / 0.031) * bell((y - 0.272) / 0.109) * front
    const ridge = bell((u - 0.388) / 0.146) * bell((y + 0.16) / 0.09) * front
    v.x *= 1 - 0.078 * smoothstep(-y, 0.51, 0.921)
    v.z += 0.017 * ridge - 0.039 * hollow - 0.009 * brow
    v.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, v.x, v.y, v.z)
    const light =
      1.047 + 0.098 * ridge - 0.172 * hollow - 0.16 * socket - 0.143 * brow + wash(v.x, v.y, v.z)
    tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light, tint.getZ(i) * light)
  }
  head.computeVertexNormals()
  face.voice = ['sigh', 8.4, 0.121, period, 1.052, 'groan']
  face.breathAt = 13.88
  face.breathPeriod = period
  return face
}

export function upper(m, { arm, skin }) {
  const back = shoulders(m, skin)
  const near = reachingArm(
    m,
    arm,
    back,
    [-0.021, 6.163, 0.127],
    [-0.466, 5.639, 0.592],
    [-0.174, 5.152, 0.968],
    -1,
    1.49,
    13
  )
  const shoulder = [0.502, 6.083, 0.151]
  const far = reachingArm(
    m,
    arm,
    back,
    shoulder,
    [0.733, 5.439, 0.438],
    [0.135, 5.282, 0.559],
    1,
    1.53,
    17
  )
  const face = likeness(m, skin)

  function animate({ b }, { t, reach, recoil, release, slip, shiver }) {
    // The eyes search first. Close the near hand just as the other body
    // slips, then draw both hands back under the rim of the seat.
    const search = pulse(t, 6.3, 6.66, 9.14, 10.62)
    const seize = pulse(t, 12.45, face.breathAt, 14.27, 16.32)
    const air = pulse(t, 11.88, face.breathAt, 14.1, 15.82)
    const blink = pulse(t, 6.04, 6.13, 6.19, 6.38) + pulse(t, 18.7, 18.79, 18.92, 19.18)
    // As the shell narrows, tuck the neck back and let the waist
    // absorb the forward travel of the suspended figure.
    pivot(
      b[2],
      b[0],
      waist,
      0.083 * recoil - 0.023 * air,
      0.025 * search,
      -0.022 * reach,
      -0.037 * recoil,
      0,
      -0.204 * recoil
    )
    b[13].premultiply(b[2])
    b[face.slot].premultiply(b[2])
    expression(
      b,
      face,
      Math.max(blink, 0.63 * release),
      -0.21 + 0.42 * reach - 0.37 * search,
      -0.76 + 0.19 * reach - 0.17 * slip,
      -0.9 + 0.53 * reach + 0.28 * air,
      -0.48 - 0.21 * seize,
      0.31 + 0.25 * slip + 0.53 * air
    )
    pivot(b[14], b[13], near.elbow, 0.083 * reach + 0.19 * recoil, 0, 0.029 * shiver)
    pivot(b[15], b[14], near.wrist, 0.21 * reach + 0.26 * recoil, -0.13 * seize, 0.09 * search)
    pivot(b[16], b[15], near.hinge, 0.51 * seize, -0.14 * seize, 0.21 * seize - 0.075 * reach)
    pivot(b[17], b[2], shoulder, 0.072 * recoil, -0.037 * reach, 0.097 * slip)
    pivot(b[18], b[17], far.elbow, 0, 0.053 * air, -0.078 * reach)
    pivot(b[19], b[18], far.wrist, 0.082 * shiver, -0.14 * recoil, 0.16 * reach)
    pivot(b[20], b[19], far.hinge, 0, -0.31 * slip, 0.39 * recoil)
  }
  return { neck, animate }
}
