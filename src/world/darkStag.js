import { Vector3 } from 'three'
import { clamp, color } from '../paint.js'
import { clearHead, plantHoof } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse } from './rig.js'
import { placeParts } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)

// The shaded body carries a muted ochre shoulder and a narrow light edge
// from the throat to the jaw in profile.
function winterCoat(m) {
  const skin = m.shapes[0]
  const { position: p, color: c, joints } = skin.attributes
  const umber = color(0x493922),
    russet = color(0x8d6c3a),
    shadow = color(0x29271b)
  const pale = color(0xc5b285),
    pigment = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = clamp(Math.abs(z) * 4)
    const shoulder = bell((x - 0.53 + 0.36 * (y - 1.3)) / 0.217) * bell((y - 1.38) / 0.31)
    const flank = bell((x + 0.294) / 0.151) * bell((y - 1.26) / 0.245)
    const thigh = bell((x + 0.706) / 0.239) * bell((y - 1.177) / 0.29)
    const mane = bell((x - 0.857) / 0.282) * bell((y - 1.756) / 0.365)
    const back = bell(z / 0.117) * clamp((y - 1.48) * 6)
    const rump = clamp((-x - 0.904) * 6) * bell((y - 1.262) / 0.214)
    const throat = clamp((x - 1.036) * 10) * bell((y - 1.93) / 0.215) * bell(z / 0.111)
    const neck = clamp((y - 1.47) * 5) * bell((y - 1.84) / 0.245) * bell((x - 0.91) / 0.23)
    const streak = Math.sin(y * 52 - 16 * x + 3 * Math.sin(6 * x)) * Math.cos(17 * z + 5 * x)
    const wet = clamp((0.65 - y) * 4)
    const contour = 0.033 * shoulder - 0.021 * flank + 0.024 * thigh
    p.setZ(i, z * (1 - 0.13 * neck) + Math.sign(z) * side * contour)
    p.setY(i, y + 0.056 * bell((x + 0.32) / 0.22) * bell((y - 0.965) / 0.155) + 0.036 * back)
    pigment
      .copy(umber)
      .lerp(russet, side * (0.55 * shoulder + 0.24 * thigh + 0.31 * bell((y - 1.45) / 0.259)))
      .lerp(shadow, clamp(0.62 * back + 0.38 * mane + 0.8 * wet + 0.32 * flank))
      .lerp(pale, 0.39 * rump + 0.79 * throat)
      .multiplyScalar(1 + 0.093 * streak)
    c.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  skin.computeVertexNormals()

  // Sweep tufts from the actual skin. Inherit each root's weights through
  // the bow so the tips fan over the scapula without leaving the neck.
  const n = skin.attributes.normal
  for (let i = 0; i < p.count; i += m.world.cpu ? 3 : 2) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (x < 0.36 || x > 0.98 || y < 1.37 || y > 2.11 || Math.abs(n.getZ(i)) < 0.67) continue
    const d = Math.sign(z)
    const length = 0.056 + 0.024 * Math.sin(13.4 * i)
    pigment.fromBufferAttribute(c, i).multiplyScalar(1.06 + 0.14 * Math.sin(i * 2.399))
    const lock = m.curl(
      [
        [x, y, z - d * 0.01],
        [x - 0.024, y - length * 0.39, z + d * 0.014],
        [x - length * 0.74, y - length, z + d * 0.018],
      ],
      [0.005, 0.009, 0.0004],
      () => pigment,
      6,
      4
    )
    bind(lock, joints.getX(i), joints.getY(i), joints.getZ(i) / 255)
  }
}

// Preserve the burrs above the brows. In the shaded group the low forks
// stand apart against the water, unlike the tall, crowded crown in front.
function forks(m, beast) {
  const { eye, reach } = beast
  const jawEdge = color(0xc5b285)
  m.shapes = m.shapes.filter((g) => {
    const { position, joints, color: c } = g.attributes
    const bone = joints.getX(0)
    if (bone === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > eye + 0.38) return false
    }
    if (g === m.shapes[0] || bone < 2 || bone > 10 || bone === 8 || bone === 9) return true
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i),
        x = position.getX(i)
      const gain =
        bone === 2
          ? 0.29 + 0.54 * bell((y - 2.016) / 0.089) * bell(position.getZ(i) / 0.107)
          : bone === 10
            ? 0.33 + 0.49 * clamp((1.55 - y) * 4)
            : 0.65 + 0.31 * bell((y - 1.973) / 0.067) + 0.13 * bell((x - 1.237) / 0.093)
      const z = position.getZ(i)
      const jaw =
        bone === 4 || bone === 5
          ? 0.54 *
            bell((x - 1.31) / 0.144) *
            bell((y - 2.028 + 0.43 * (x - 1.31)) / 0.039) *
            bell((Math.abs(z) - 0.092) / 0.061)
          : 0
      c.setXYZ(
        i,
        (1 - jaw) * gain * c.getX(i) + jaw * jawEdge.r,
        (1 - jaw) * gain * c.getY(i) + jaw * jawEdge.g,
        (1 - jaw) * gain * c.getZ(i) + jaw * jawEdge.b
      )
    }
    return true
  })
  const begin = m.shapes.length
  for (const d of [-1, 1]) {
    const tine = (path, radii) => {
      const points = path.map(([x, y, z]) => [
        x * 0.9,
        y + 0.085 * d * y * y,
        d * (0.114 + 0.75 * (z - 0.114)),
      ])
      const tip = points.at(-1)[1]
      m.curl(
        points,
        radii.map((r, i) => (i === 0 ? r : 0.79 * r)),
        (x, y, z) =>
          color(0x302719)
            .lerp(color(0x887047), 0.49 * clamp(1 - (tip - y) * 6) ** 2)
            .multiplyScalar(1 + 0.11 * Math.sin(104 * z + 33 * x + 6 * y)),
        22,
        9
      )
    }
    tine(
      [
        [-0.067, 0.09, 0.114],
        [-0.112, 0.27, 0.149],
        [-0.269, 0.477, 0.228],
        [-0.46, 0.644, 0.321],
        [-0.553, 0.832, 0.367],
        [-0.536, 0.951, 0.33],
      ],
      [0.073, 0.052, 0.042, 0.032, 0.017, 0.001]
    )
    tine(
      [
        [-0.112, 0.27, 0.149],
        [0.04, 0.37, 0.179],
        [0.117, 0.569, 0.178],
      ],
      [0.041, 0.026, 0.001]
    )
    tine(
      [
        [-0.269, 0.477, 0.228],
        [-0.166, 0.639, 0.235],
        [-0.125, 0.874, 0.18],
      ],
      [0.036, 0.021, 0.001]
    )
    if (d === 1)
      tine(
        [
          [-0.46, 0.644, 0.321],
          [-0.615, 0.702, 0.352],
          [-0.748, 0.851, 0.351],
        ],
        [0.027, 0.018, 0.001]
      )
  }
  placeParts(m, begin, [reach, eye, 0], [0, 0.227, 0.084], [0.826, 0.826, 0.826])
  assign(m, begin, 4)
}

export function darkStag(m, beast) {
  forks(m, beast)
  winterCoat(m)
  beast.voice = ['huff', 8.2, 0.108, 17.8, 0.84, 'stag']
  beast.voiceJoint = 4
  beast.voiceCue = [17.8, 8.47]
  beast.lip = [1.521, 2.015, -0.105]
  beast.sip = 0
  const lip = new Vector3()
  return (a, t, eye) => {
    beast.sip = 0
    if (a.stride || a.pace) return animalMotion(a, t, eye)
    const { b, id, phase } = a
    const { reach, eye: y, h, feet } = beast
    const u = t % beast.voiceCue[0]
    const attention = alert(a, t, eye)
    const drink = pulse(u, 0.72, 3.48, 6.36, 8.43) * (1 - 0.34 * Math.abs(attention))
    const listen = pulse(u, 7.45, 8.83, 10.39, 12.05)
    const breath = Math.sin(1.72 * t + phase)
    const exhale = pulse(u, 8.45, 8.79, 9.33, 10.31)
    const swallow =
      pulse(u, 3.46, 3.75, 3.87, 4.21) +
      pulse(u, 4.71, 4.94, 5.11, 5.45) +
      pulse(u, 5.65, 5.94, 6.04, 6.32)
    const turn =
      (0.72 - 0.36 * drink) * attention + (1 - drink) * (0.21 * drift(t, id, 18, 3.24) - 0.38 * listen)
    pivot(b[1], b[0], [0, h, 0], 0.007 * breath, 0, -0.072 * drink, 0, 0.014 * breath)
    pivot(
      b[2],
      b[1],
      [0.528, h + 0.093, 0],
      0,
      0.25 * drink + 0.38 * turn,
      -1.13 * drink + 0.052 * listen
    )
    pivot(b[3], b[2], [0.89, 1.77, 0], 0, 0.07 * drink + 0.29 * turn, -0.47 * drink + 0.028 * breath)
    pivot(
      b[4],
      b[3],
      [reach - 0.126, y - 0.049, 0],
      0.05 * listen,
      0.49 * turn,
      0.45 * drink - 0.081 * exhale + 0.062 * drift(t, id, 32, 2.8) * (1 - drink)
    )
    // The hooves are in the shallows. Settle the lower lip on the surface
    // and pass a small part of the vertical correction down the neck.
    lip.fromArray(beast.lip).applyMatrix4(b[4])
    const dip = (-a.o.position.y / a.o.scale.y - lip.y + 0.006 - 0.015 * swallow) * drink ** 4
    b[2].elements[13] += 0.36 * dip
    b[3].elements[13] += 0.82 * dip
    b[4].elements[13] += dip
    pivot(b[5], b[4], [reach + 0.087, y - 0.172, 0], 0, 0, -0.049 * swallow * drink - 0.08 * exhale)
    const shut = blink(t, id + 33)
    for (const d of [-1, 1]) {
      const twitch = pulse((t + phase + d * 0.46) % (4.76 + d * 0.68), 0, 0.112, 0.24, 0.54)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [reach - 0.087, y + 0.068, d * 0.11],
        d * (0.29 * twitch + 0.17 * drink - 0.14 * listen),
        -0.23 * d + 0.19 * listen + 0.16 * turn,
        -0.18 * twitch
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - 0.94 * shut, 1)
        .setPosition(0.005 * turn, (y + 0.008) * 0.94 * shut, -d * 0.009 * shut)
        .premultiply(b[4])
    }
    const flick = pulse(u, 9.48, 9.71, 9.87, 10.42)
    pivot(b[10], b[1], [-0.961, h + 0.239, 0], 0, 0.18 * breath, -0.49 * flick)
    pivot(b[11], b[10], [-1.145, h + 0.13, 0], 0.47 * flick, 0, -0.21 * flick)
    clearHead(a)
    if (swallow) {
      lip.fromArray(beast.lip).applyMatrix4(b[4]).applyMatrix4(a.o.matrixWorld)
      beast.sip = swallow * clamp((0.015 - Math.abs(lip.y)) / 0.007)
    }
    for (const foot of feet) {
      const { i, x, z } = foot
      pivot(b[i], b[1], [x, h * 0.96, z], 0, 0, 0.062 * drink)
      b[i + 1].identity()
      plantHoof(a, foot, 0, 0)
    }
  }
}
