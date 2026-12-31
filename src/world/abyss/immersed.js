import * as T from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { period, plunges, waterline } from '../cycle.js'
import { sitter } from '../sitter.js'
import { assign, palette, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

const size = 0.248
const rest = [0.704, waterline - 0.113, -0.391]
const angles = [-1.22, -1.02, 0.038]
const { smoothstep } = T.MathUtils
const oval = (x, y) => Math.exp(-x * x - y * y)

function submergedNeck(m) {
  // The head lies back. The throat broadens into the shoulders while the
  // spinal side of the neck joins the skull below the occipital ridge.
  const path = new T.CatmullRomCurve3(
    [
      [-1.87, 0.03, -0.62],
      [-1.73, 0.96, -0.55],
      [-1.51, 0.84, -0.43],
      [-1.36, 0.53, -0.31],
      [-1.09, 0.395, -0.24],
      [-0.79, 0.39, -0.18],
      [-0.55, 0.302, -0.13],
      [-0.31, 0.17, -0.08],
      [-0.24, 0.01, -0.05],
    ].map((p) => new T.Vector3(...p))
  )
  const rows = m.world.cpu ? 18 : 28
  const sections = Array.from({ length: rows }, (_, j) => path.getPoint(j / (rows - 1)))
  rings(
    m,
    rows,
    m.world.cpu ? 30 : 48,
    (j, a) => {
      const { x: y, y: width, z } = sections[j]
      const front = Math.cos(a)
      const tendon = Math.max(0, front) * oval((Math.abs(Math.sin(a)) - 0.5) / 0.14, (y + 1.14) / 0.36)
      const throat = oval(Math.sin(a) / 0.26, (y + 1.102) / 0.116)
      const collar = oval(
        (Math.abs(Math.sin(a)) - 0.428) / 0.372,
        (y + 1.568 - 0.24 * Math.abs(Math.sin(a))) / 0.093
      )
      const spine = oval(Math.sin(a) / 0.152, (y + 1.158) / 0.369)
      return [
        width * Math.sin(a),
        y,
        z +
          width * 0.82 * front +
          0.062 * tendon +
          Math.max(0, front) * (0.031 * throat + 0.049 * collar) +
          Math.max(0, -front) * 0.037 * spine,
      ]
    },
    0x563322
  )
}

// Follow the underlying skull all the way down to the nape. The first
// row is inside the scalp, so the hairline has no raised edge.
function slickHair(m, skull) {
  const p = skull.attributes.position
  const sides = m.world.cpu ? 64 : 82
  const rows = m.world.cpu ? 24 : 36
  // The Rocketbox vertices have no ring order. Intersect the comb lines
  // with the fitted triangles, moving the axis towards the actual crown.
  const vertices = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i))
  const top = vertices.reduce((a, b) => (a.y > b.y ? a : b))
  const crown = top.clone()
  crown.y += 0.021
  const triangles = []
  const indices = skull.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]],
      b = vertices[indices[i + 1]],
      c = vertices[indices[i + 2]]
    triangles.push({ a, b, c, low: Math.min(a.y, b.y, c.y), high: Math.max(a.y, b.y, c.y) })
  }
  const ray = new T.Ray()
  const locks = new T.Vector3(),
    point = new T.Vector3(),
    hit = new T.Vector3()
  const stroke = (j, a) => {
    const t = j / (rows - 1)
    return Math.sin(a * 29 - 2.4 * Math.sin(a + 3.2 * t) - 1.8 * t) + 0.45 * Math.sin(a * 47 + 0.8 * t)
  }
  function station(angle, y) {
    const rise = smoothstep(y, 0.45, top.y)
    ray.origin.set(top.x * rise, y, T.MathUtils.lerp(-0.088, top.z, rise))
    ray.direction.set(Math.sin(angle), 0, Math.cos(angle))
    let radius = 0
    for (const { a, b, c, low, high } of triangles) {
      if (y < low || y > high) continue
      if (ray.intersectTriangle(a, b, c, false, hit))
        radius = Math.max(radius, hit.distanceTo(ray.origin))
    }
    point.copy(ray.origin).addScaledVector(ray.direction, radius)
  }
  return rings(
    m,
    rows,
    sides,
    (j, a) => {
      const angle = a - 0.725 * Math.sin(a)
      const front = Math.max(0, Math.cos(angle)),
        back = Math.max(0, -Math.cos(angle))
      const hairline = 0.125 + 0.53 * front - 0.61 * back ** 0.79 + 0.037 * Math.cos(3 * angle - 0.82)
      const t = j / (rows - 1)
      if (j === rows - 1) return crown.toArray()
      const y = hairline + (crown.y - 0.026 - hairline) * Math.sin((t * Math.PI) / 2)
      station(angle, y)
      locks.set(point.x, 0.7 * point.y, point.z + 0.088).normalize()
      const cover = smoothstep(j, 0, 2)
      const thickness = -0.008 + cover * (0.029 + 0.006 * stroke(j, a) * Math.sin(t * Math.PI))
      return point.addScaledVector(locks, thickness).toArray()
    },
    (x, y, z, i) => {
      const j = Math.floor(i / sides),
        a = (TAU * (i % sides)) / sides
      return color(0x36231a).multiplyScalar(
        0.87 + 0.115 * stroke(j, a) + 0.105 * fb(17 * x, 5 * y + 4 * z)
      )
    }
  )
}

// Work in head coordinates so the dark eye sockets, amber highlights and
// strokes in the slick hair stay attached through the recoil.
function glaze(g, slot, hair) {
  const { position: p, normal: n, color: rgb, joints } = g.attributes
  const umber = color(0x512e21)
  const copper = color(0xc37343)
  const browHair = color(0x68452f)
  const yellow = color(0xec9c5d)
  const streak = new T.Color()
  const wall = new T.Vector3(-0.54, 0.54, 0.65).normalize()
  const wet = new T.Vector3(-0.36, 0.46, 0.81).normalize()
  const direction = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    direction.fromBufferAttribute(n, i)
    const light = Math.max(0, direction.dot(wall))
    const key = Math.max(0, direction.dot(wet))
    const front = smoothstep(z, 0.14, 0.57)
    const grain = fb(11 * x + 2.4 * y, 20 * y + 4 * z)
    const pool = 0.58 + 0.42 * smoothstep(z, -0.19, 0.54)
    if (hair) {
      // A little amber rolls across the crown without lifting the nape.
      const comb = 0.65 + 0.35 * Math.sin(88 * x + 13 * z + 8 * y)
      streak.setRGB(rgb.getX(i), rgb.getY(i), rgb.getZ(i))
      streak.multiplyScalar(0.36 + 0.39 * light + 0.12 * grain)
      streak.lerp(copper, 0.12 * key ** 8 * comb)
    } else {
      const lid =
        joints?.getX(i) === slot + 1 || joints?.getX(i) === slot + 2 || joints?.getX(i) === slot + 3
      const orbit = front * oval((Math.abs(x) - 0.27) / 0.188, (y - 0.042) / 0.143)
      const bridge = front * oval((x + 0.027) / 0.102, (y + 0.173) / 0.164)
      const brow = front * oval((x + 0.117) / 0.39, (y - 0.4 - 0.16 * x) / 0.137)
      const cheek = front * oval((x + 0.374) / 0.157, (y + 0.217 + 0.43 * x) / 0.127)
      streak.setRGB(rgb.getX(i), rgb.getY(i), rgb.getZ(i))
      streak.lerp(umber, lid ? 0.67 : 0.35 * orbit)
      if (joints.getY(i) === slot + 6) streak.lerp(browHair, 0.28 + Math.abs(x) * 0.74)
      streak.multiplyScalar(pool * (0.52 + 0.48 * light - 0.18 * orbit + 0.17 * grain))
      const jaw = front * oval((x - 0.408) / 0.198, (y + 0.512 - 0.535 * (x - 0.408)) / 0.064)
      const tendon = oval((Math.abs(x) - 0.24 + 0.22 * (y + 1.203)) / 0.079, (y + 1.203) / 0.289)
      const sheen =
        key ** 4 * (0.42 * brow + 0.24 * cheek + 0.25 * jaw + 0.19 * tendon) +
        bridge * (0.22 + 0.4 * light)
      streak.lerp(yellow, sheen * (0.93 + 0.38 * grain))
    }
    rgb.setXYZ(i, streak.r, streak.g, streak.b)
  }
}

// The feet disturb the near surface first. The second set of fingers
// makes a small break before the larger wave from the falling body.
const feet = plunges[1],
  body = plunges[5]
function crest(hit) {
  const distance = Math.hypot(rest[0] - hit.x, rest[2] - hit.z)
  return hit.t + distance / (0.66 + 0.24 * hit.force)
}
const feetCrest = crest(feet),
  bodyCrest = crest(body)
const breaths = [feetCrest + 0.43, bodyCrest + 0.93]

export function immersed(w, u, v) {
  const m = new Model(w, u, v, 'Лицо в тёмной воде')
  sitter(
    m,
    [0, 0, 0],
    4,
    [0, 0, 0],
    {
      size: 1,
      skin: 0x88563a,
      wig: 0x3d2519,
      length: 0.36,
    },
    { tension: 0.62, lean: 0.18, flush: 0.17 }
  )
  const face = m.faces[0]
  const hair = m.shapes.findIndex((g) => g.attributes.joints.getY(0) === 2)
  for (const g of m.shapes.splice(hair)) g.dispose()
  const cap = slickHair(m, m.shapes[0])
  submergedNeck(m)
  assign(m, 0, face.slot)
  for (const g of m.shapes) glaze(g, face.slot, g === cap)

  const o = m.place(size)
  // The basin is already blocked. Keep this moving bust out of the cast
  // and bind its palette using the shared portrait material.
  const b = palette()
  if (w.tableau) {
    o.material = w.tableau
    o.onBeforeRender = (_renderer, _scene, _camera, _geometry, material) => {
      if (material !== w.tableau) return
      material.uniforms.bones.value = b
      material.uniformsNeedUpdate = true
    }
  }
  const origin = o.position.clone()
  const mouth = new T.Vector3()
  let previous = 0
  function pose(seconds) {
    const still = w.motion === 'still'
    const t = still ? 0 : seconds % period
    const feetNear = pulse(t - plunges[0].t, -0.43, 0.03, 0.22, 0.86)
    const handNear = pulse(t - plunges[4].t, -0.27, -0.01, 0.31, 0.93)
    const recoil = pulse(t - feetCrest, -0.22, -0.026, 0.12, 0.62)
    const duck = pulse(t - bodyCrest, -0.25, 0.04, 0.21, 0.81)
    const inhale = pulse(t - breaths[0], -0.18, 0.025, 0.19, 0.52)
    const recover = pulse(t - breaths[1], -0.22, 0.034, 0.24, 0.72)
    const idle = Math.sin((9 * TAU * t) / period)
    const flinch = pulse(t - feetCrest, -0.19, -0.075, 0.065, 0.24)
    const blink = pulse(t, 8.87, 8.96, 9.01, 9.17) + pulse(t, 26.21, 26.32, 26.37, 26.53)
    o.position
      .copy(origin)
      .add(
        mouth.set(
          rest[0] + 0.031 * recoil + 0.058 * duck,
          rest[1] +
            0.003 * idle +
            0.016 * feetNear +
            0.024 * handNear -
            0.041 * recoil -
            0.081 * duck +
            0.017 * inhale +
            0.029 * recover,
          rest[2] - 0.016 * recoil - 0.031 * duck
        )
      )
    o.rotation.set(
      angles[0] - 0.095 * feetNear - 0.15 * handNear + 0.099 * recoil + 0.21 * duck - 0.078 * recover,
      angles[1] - 0.14 * feetNear + 0.05 * handNear + 0.22 * recoil - 0.22 * duck,
      angles[2] + 0.063 * recoil - 0.118 * duck,
      'YXZ'
    )
    expression(
      b,
      face,
      Math.max(blink, 0.97 * flinch, duck),
      -0.17 - 0.58 * feetNear - 0.47 * handNear + 0.28 * recover,
      0.18 + 0.76 * feetNear + 0.63 * handNear - 0.35 * duck,
      -0.51 + 0.89 * (feetNear + handNear) - 0.41 * duck,
      -0.51 - 0.29 * (recoil + duck),
      0.14 + 0.31 * inhale + 0.63 * recover,
      0.24 + 0.28 * recoil,
      0.15 * (feetNear - handNear)
    )
    if (!still && w.pitSound && seconds > previous && seconds - previous <= 0.45) {
      const cycle = seconds - t
      for (const at of breaths) {
        if (previous >= cycle + at || seconds < cycle + at) continue
        o.updateMatrix()
        mouth
          .set(0, -0.49, 0.72)
          .applyMatrix4(b[face.slot + 8])
          .applyMatrix4(o.matrix)
        w.pitSound(mouth.x, mouth.z, 'sip', mouth.y)
      }
    }
    previous = seconds
  }
  // The chin breaks the surface as the mouth opens. Leave a small
  // wake, independent of the larger crest arriving from the left.
  const wakes = breaths.map((t, i) => ({
    t,
    x: rest[0] - 0.14,
    z: rest[2] + 0.1,
    force: i ? 0.127 : 0.095,
  }))
  pose(0)
  w.animate.push(pose)
  return wakes
}
