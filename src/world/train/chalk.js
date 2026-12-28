import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const white = color(0xe6e5d5),
  light = color(0xf5f2df),
  shade = color(0x938e7d),
  slate = color(0x595748)
const nose = 24
const rise = 0.154,
  draw = 0.089

// The rider's bent leg crosses the quiet grey of the ribs. Keep the
// bearing surface intact, lifting the poll and bending just the upper neck.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.06, 0.28)
    const neck = ease(x, 0.425, 0.829) * ease(y, 1.5, 2.117)
    const cheek = ease(y, 1.787, 2.176) * ease(x, 0.53, 0.86)
    const hip = bell((x + 0.744 - 0.17 * (y - 1.35)) / 0.248) * bell((y - 1.36) / 0.32)
    const blade = bell((x - 0.681 + 0.38 * (y - 1.28)) / 0.166) * bell((y - 1.306) / 0.285)
    const crease = bell((x + 0.423 + 0.38 * (y - 1.22)) / 0.108) * bell((y - 1.21) / 0.224)
    const knee = bell((x - 0.155 - 0.35 * (y - 1.32)) / 0.237) * bell((y - 1.335) / 0.308)
    const belly = bell((y - 0.896) / 0.261) * bell(x / 0.705)
    const free = 1 - ease(y, 1.147, 1.453)
    p.setXYZ(
      i,
      x - draw * neck,
      y + rise * neck + 0.025 * free * belly,
      z * (1 - 0.116 * neck) -
        0.119 * cheek +
        Math.sign(z) * side * free * (0.02 * hip + 0.014 * blade - 0.016 * crease)
    )
    tint
      .copy(white)
      .lerp(light, 0.61 * hip + 0.445 * blade + 0.26 * neck)
      .lerp(
        shade,
        clamp(
          side * (0.443 * knee + 0.2 * crease) +
            0.393 * belly +
            0.26 * (1 - ease(y, 0.183, 0.807)) +
            0.251 * neck
        )
      )
      .multiplyScalar(1 + 0.012 * Math.sin(39 * x + 11 * z) * Math.cos(24 * y + 9 * x))
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// Short pale hair follows the turned crest. Sample both its position and
// its skin weights so the roots stay attached through the trot.
function hair(m, face) {
  const { position: p, joints: j } = m.shapes[0].attributes
  for (let i = 0; i < 32; i++) {
    const t = i / 31,
      row = 12.55 + 4.38 * t,
      k = 24 * Math.floor(row)
    const at = (axis) => mix(p.getComponent(k, axis), p.getComponent(k + 24, axis), row % 1)
    const x = at(0),
      y = at(1),
      z = at(2)
    const d = i % 4 ? 1 : -1,
      w = d * (0.258 - 0.114 * t),
      curl = 0.024 * Math.sin(i * 3.82)
    const g = m.curl(
      [
        [x + 0.024, y - 0.039, z],
        [x - 0.023, y + 0.025, z + 0.33 * w],
        [x - 0.038, y + curl, z + 0.78 * w],
        [x - 0.044 + curl, y - 0.066, z + w],
        [x - 0.091 + curl, y - 0.165 + curl, z + 1.13 * w],
      ],
      [0.017, 0.028, 0.025, 0.019, 0.0006],
      tone(0xcacbbb, 1 + 0.104 * Math.sin(i * 4.31)),
      13,
      5
    )
    const root = 24 * Math.round(row)
    bind(g, j.getX(root), j.getY(root), j.getZ(root) / 255)
  }
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.014,
      f = 0.015 * Math.sin(4.12 * i)
    const g = m.curl(
      [
        [-0.139, 0.095, z],
        [-0.031, 0.205 + f, z],
        [0.091, 0.185 + f, z + 0.013],
        [0.175, 0.123 + f, z + 0.023],
        [0.235 + f, 0.049 + 0.16 * z, z + 0.033],
      ],
      [0.012, 0.025, 0.024, 0.015, 0.0004],
      tone(0xe9e8d7, 0.946 + 0.077 * Math.sin(i * 2.61)),
      15,
      5
    )
    bind(g.applyMatrix4(face), 4)
  }
  // The light dock streams away from the haunch in loose grey ends.
  for (let i = 0; i < 22; i++) {
    const z = 0.086 * Math.sin(2.4 * i),
      w = 0.076 * Math.cos(i * 2.4),
      f = 0.113 * Math.cos(3.83 * i)
    const tail = m.curl(
      [
        [-0.936, 1.531, z * 0.54],
        [-1.148, 1.538 + w * 0.73, z],
        [-1.295 + w, 1.421, z],
        [-1.35 + w, 1.236, z + 0.041],
        [-1.454 + w, 1.102 + f * 0.61, z + 0.066],
        [-1.583 + w, 1.059 + f, z + 0.076],
        [-1.711 + w, 0.915 + f + 0.68 * w, z + 0.12],
      ],
      [0.014, 0.038, 0.044, 0.035, 0.022, 0.012, 0.0004],
      (_, y) =>
        shade
          .clone()
          .lerp(white, ease(y, 0.954, 1.528))
          .multiplyScalar(0.98 + 0.142 * Math.cos(i * 3.57)),
      21,
      5
    )
    bind(tail, 10, 11, (x, y) => ease(-x + 1.39 - y, 1.174, 1.767))
  }
}

export function chalk(m, beast) {
  const { reach, eye } = beast
  coat(m.shapes[0])
  beast.reach -= draw
  beast.eye += rise
  // The face looks out across the near shoulder, the muzzle tucked down.
  const face = new Matrix4()
    .makeRotationY(1.37)
    .multiply(new Matrix4().makeRotationZ(-0.531))
    .setPosition(beast.reach, beast.eye, -0.186)
  beast.faceFrame = face
  beast.faceInverse = face.clone().invert()
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 12) {
      const hoof = p.count === 120
      for (let i = 0; i < p.count; i++) {
        tint.copy(hoof ? slate : white).lerp(shade, hoof ? 0.192 + 3.22 * p.getY(i) : 0.331)
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
      return true
    }
    if (joint < 4 || joint > 9) return true
    const skull = joint === 4 && p.count > 1000
    g.translate(-reach, -eye, 0).rotateY(0.086)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      tint.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = ease(y, 0.085, 0.353)
        p.setXYZ(i, x + 0.046 * tip, y - 0.025 * tip, z * (0.968 - 0.138 * tip))
        tint.lerp(tint.r < 0.699 ? shade : white, 0.791)
      } else {
        const bridge = ease(x, 0.184, 0.558)
        const hollow = bell((x - 0.275) / 0.136) * bell((y + 0.115) / 0.059)
        const pad =
          bell((x - 0.544) / 0.094) * bell((y + 0.274) / 0.079) * ease(Math.abs(z), 0.028, 0.095)
        p.setXYZ(i, x - 0.028 * bridge, y - 0.011 * hollow, z * (0.906 - 0.093 * bridge + 0.084 * pad))
        if (joint === 4) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.71 * pad)))
        if (skull || joint === 5) {
          const dx = x - 0.543,
            dy = y + 0.27
          const hole = bell((0.65 * dx - 0.76 * dy) / 0.057) * bell((0.76 * dx + 0.65 * dy) / 0.034)
          const socket = bell((x - 0.104) / 0.106) * bell(y / 0.084)
          tint
            .copy(white)
            .lerp(light, 0.73 * bell(z / 0.072))
            .lerp(shade, 0.53 * socket + 0.23 * hollow + 0.31 * bridge + (joint === 5 ? 0.273 : 0))
            .lerp(slate, clamp(1.46 * hole) * ease(Math.abs(z), 0.038, 0.083))
        } else if (tint.r > 0.403 && tint.b > 0.235) tint.lerp(tint.r < 0.65 ? shade : white, 0.86)
      }
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.computeVertexNormals()
    g.applyMatrix4(face)
    return true
  })
  hair(m, face)
  beast.voice = ['huff', 9.3, 0.143, 18.6, 0.958]
  beast.voiceCue = [beast.voice[3], 5.84]
  beast.voicePoint = new Vector3(0.516, -0.274, 0).applyMatrix4(face).toArray()
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { beast, b, id, phase } = a
  const {
    faceFrame,
    faceInverse,
    voice,
    voiceCue: [period, cue],
  } = beast
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  // The huff has a faint first breath and a stronger burst at 1.1 s.
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const blow =
    0.51 * pulse(s, 0.116, 0.363, 0.409, 0.591) +
    pulse(s, 0.848, 1.061, 1.137, 1.391) +
    0.32 * pulse(s, 1.23, 1.455, 1.528, 1.63)
  const flare = 0.032 * breath + 0.126 * blow
  // Animate in the frame of the tilted skull, including the blink plane.
  b[nose].makeScale(1 + flare, 1 + flare, 1 + 0.56 * flare).setPosition(-0.516 * flare, 0.274 * flare, 0)
  pivot(b[5], faceFrame, [0.084, -0.166, 0], 0, 0, -0.007 * breath - 0.032 * blow)
  b[nose].premultiply(faceFrame)
  const close = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const listen = drift(t, id, 31 + d, 2.87, 0.266)
    const prick = pulse(s + d * 0.088, -0.465, -0.142, 0.224, 0.866)
    pivot(
      b[d < 0 ? 6 : 7],
      faceFrame,
      [-0.096, 0.102, 0.126 * d],
      d * (0.139 * listen - 0.096 * prick),
      d * (0.339 * listen - 0.214 * prick),
      0.136 * listen - 0.076 * prick + 0.061 * blow
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.94 * close, 1)
      .setPosition(0, 0.003 * close, -d * 0.01 * close)
      .premultiply(faceFrame)
  }
  for (const joint of [5, 6, 7, 8, 9, nose]) b[joint].multiply(faceInverse).premultiply(b[4])
}
