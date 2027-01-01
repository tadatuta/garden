import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

export default {
  name: 'Чёрный страж брода',
  build: [0.46, 0.18, 0.61, 0.92],
  face: [-0.32, 0.68, 0.39, 0.53, 0.84, 0.95, -0.62, -0.47],
  tones: [-0.94, -0.48, 0.83, 0.36, 0.57],
  cloth: 0x222c35,
  thread: 0x5e584d,
  metal: 'brass',
  cut: 'cross',
  look: -0.81,
  pitch: 0.39,
  brace: 0.32,
  voice: 'chain',
  rate: 0.87,
  breath: 4.36,
}

const { smoothstep, euclideanModulo } = MathUtils
const bell = (x) => Math.exp(-x * x)
const wool = color(0x27323b)
const ash = color(0x665b52)
const black = color(0x211f21)
const iron = color(0x494a45)
const edge = color(0xa48d68)
const timber = color(0x4e3729)
const leather = color(0x443829)
const warm = color(0x9a553e)
const hair = color(0x342822)
const stockMetal = [color(gold), color(teal)]
const haftRadius = 0.017
const heldHeight = 1.192
const heldLength = 0.088
const heldDepth = 0.041

function finish(g, joint, material = 0) {
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, material)
  g.setAttribute('art', art)
  return bind(g, joint)
}

function hood(w, a) {
  const rows = w.cpu ? 16 : 28
  const sides = w.cpu ? 35 : 66
  const dye = black.clone()
  const g = rings(
    new Forms(),
    rows,
    sides,
    (j, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const t = Math.max(0, j - 3) / (rows - 4)
      const arc = 0.5 * Math.PI * t
      const rim =
        0.1 +
        0.3 * front +
        0.217 * Math.max(0, front) ** 6 +
        0.027 * side -
        0.1 * smoothstep(-front, 0.32, 0.93)
      const ridge = 0.035 * bell(side / 0.17) * Math.sin(Math.PI * t)
      const gather = Math.cos(9 * angle + 2.4 * t) * (0.022 - 0.012 * t)
      const radius = Math.cos(arc) * (([0.941, 1.01, 1.015][j] ?? 1) + gather)
      return [
        0.827 * radius * side - 0.06 * t,
        rim + (1.171 + ridge - rim) * Math.sin(arc) + ([0.011, -0.022, -0.011][j] ?? 0),
        0.89 * radius * front - 0.108 - 0.135 * t,
      ]
    },
    (x, y, z, i) => {
      const angle = ((i % sides) * 2 * Math.PI) / sides
      const row = Math.floor(i / sides)
      const grain = fb(26 * x + 4 * y, 20 * y + 9 * z)
      const thread = 0.5 + 0.5 * Math.cos(28 * angle + 0.7 * Math.sin(13 * angle))
      const hem = row === 2 ? 0.19 + 0.16 * thread * grain : row < 2 ? 0.08 : 0
      const seam = bell(Math.sin(angle) / 0.095) * smoothstep(y, 0.35, 0.98)
      const fire = bell((x + 0.42 + 0.33 * z) / 0.31) * bell((y - 0.61 - 0.24 * z) / 0.39)
      return dye
        .copy(black)
        .lerp(wool, 0.27 + 0.43 * grain)
        .lerp(edge, 0.22 * fire * grain + hem + 0.15 * seam)
    }
  )
  finish(g, 3, -0.38).applyMatrix4(a.b[28])
  const { position, art } = g.attributes
  for (let i = 0; i < art.count; i++)
    art.setXY(i, position.getX(i) + 0.63 * position.getZ(i), position.getY(i))
  return g
}

function graspFrame(arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inner = new Vector3(-0.92, 0.02, 0.25)
  inner.addScaledVector(along, -along.dot(inner)).normalize()
  const across = new Vector3().crossVectors(inner, along).normalize()
  return {
    wrist,
    inner,
    across,
    joint: arm.id + 2,
    point: (l, s, d) =>
      wrist.clone().addScaledVector(along, l).addScaledVector(across, s).addScaledVector(inner, d),
  }
}

function hand(w, a, { point, inner, joint }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const flesh = color(skin)
  const dye = flesh.clone()
  const stations = [
    [-0.025, 0, 0.002, 0.02, 0.018],
    [0, 0, 0, 0.022, 0.021],
    [0.026, 0.002, 0.004, 0.031, 0.022],
    [0.048, 0.003, 0.005, 0.034, 0.018],
    [0.071, 0.003, 0.008, 0.037, 0.0175],
    [0.091, 0.001, 0.015, 0.034, 0.0122],
    [0.099, 0.001, 0.015, 0.019, 0.005],
  ]
  const pigment = (x, y, z) => dye.copy(flesh).lerp(warm, 0.2 + 0.25 * fb(58 * x + 8 * z, 54 * y))
  sweep(
    m,
    stations.map(([l, s, d, r, h]) => [...point(l, s, d), r, h]),
    pigment,
    w.cpu ? 12 : 20,
    inner.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  const back = inner.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const row = (1.5 - i) * 0.0186
    digit(
      m,
      (t) => {
        const turn = -1.59 + (3.12 - 0.12 * i) * t
        // The fingers get narrower towards the little finger. Bring the
        // centres in by the same amount, so the pads all meet the shaft.
        const r = 0.021 + 0.0064 * (1 - t) ** 2 - 0.00042 * i
        return point(
          heldLength + r * Math.cos(turn),
          row + 0.004 * t * (1 - i * 0.37),
          heldDepth + r * Math.sin(turn)
        ).toArray()
      },
      0.0105 - 0.00062 * i,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  digit(
    m,
    (t) =>
      point(
        0.034 + 0.065 * t - 0.03 * Math.sin(Math.PI * t),
        0.018 + 0.031 * Math.sin(2.33 * t),
        0.009 + 0.066 * t ** 1.27
      ).toArray(),
    0.015,
    skin,
    back,
    0.86,
    1,
    0
  )
  // Cool half-light on the palm. Leave a fine highlight along the
  // tendons and knuckles where the warm light reaches over the wood.
  const q = new Vector3()
  const middle = point(0.06, 0, 0.005)
  for (const piece of m.shapes) {
    const { position, color: ink } = piece.attributes
    for (let i = 0; i < position.count; i++) {
      q.fromBufferAttribute(position, i).sub(middle)
      const light = 1 - smoothstep(q.dot(inner), -0.018, 0.044)
      const grain = fb(67 * q.x + 12 * q.z, 56 * q.y)
      dye
        .fromBufferAttribute(ink, i)
        .lerp(ash, 0.21 * (1 - light))
        .multiplyScalar(0.66 + 0.31 * light + 0.12 * grain)
      ink.setXYZ(i, dye.r, dye.g, dye.b)
    }
  }
  return m.shapes.map((piece) => finish(piece, joint))
}

function fit(w, a, grasp) {
  const g = a.o.geometry.clone()
  const { position, joints, color: pigment, art } = g.attributes
  const map = new Int32Array(position.count)
  const p = new Vector3()
  const dye = black.clone()
  const patch = hair.clone()
  const flesh = color(skins[a.k])
  const { theta, pelvis, dip, yaw } = a.body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  let visible = 0
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    const head = joint >= 3 && joint <= 12
    dye.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const trim =
      joint === 3 &&
      stockMetal.some(
        (ink) => Math.abs(dye.r - ink.r) + Math.abs(dye.g - ink.g) + Math.abs(dye.b - ink.b) < 1e-6
      )
    if (!joint || trim || (eyes && joint === 3 && link === 2) || joint === grasp.joint) {
      map[i] = -1
      continue
    }
    map[i] = visible++
    p.fromBufferAttribute(position, i)
    if (head && link !== 2) {
      p.applyMatrix4(a.b[29])
      const { x, y, z } = p
      const side = Math.abs(x)
      const angle = Math.atan2(x, z + 0.12)
      const front = Math.cos(angle)
      const mask = smoothstep(z, 0.21, 0.67)
      const cheek = bell((side - 0.46) / 0.15) * bell((y + 0.18 - 0.17 * x) / 0.118) * mask
      const hollow = bell((side - 0.5) / 0.18) * bell((y + 0.382 - 0.16 * x) / 0.123) * mask
      const cleft = bell((x + 0.042) / 0.053) * bell((y + 0.745) / 0.075) * mask
      const socket = bell((side - 0.285) / 0.148) * bell((y - 0.007 + 0.17 * x) / 0.113) * mask
      // The eyelid and the cheek meet over a narrow plane of reflected
      // light. Stop this fold short of the moving corners of the mouth.
      const bag = mask * bell((side - 0.29) / 0.18) * bell((y + 0.096 + 0.19 * x) / 0.042)
      const furrow = mask * bell((side - 0.201 + 0.49 * (y + 0.284)) / 0.037) * bell((y + 0.348) / 0.115)
      const grain = fb(24 * x + 17 * z, 26 * y - 6 * z)
      p.z += 0.032 * cheek - 0.022 * hollow - 0.021 * socket - 0.017 * cleft
      if (joint === 3) {
        p.z += 0.013 * bag - 0.014 * furrow
        const lines = 0.5 + 0.5 * Math.cos(28 * angle - 9 * y + 0.75 * Math.sin(9 * angle))
        const hairline =
          0.34 +
          0.37 * front -
          0.3 * bell((front - 0.21) / 0.151) -
          0.56 * smoothstep(-front, 0.1, 0.85) +
          0.045 * lines
        const crop = smoothstep(y - hairline, -0.049, 0.051)
        const beard = smoothstep(-y, 0.44, 0.69) * smoothstep(z, 0.23, 0.57)
        const stubble = 0.57 + 0.43 * Math.sin(96 * x + 38 * y - 24 * z)
        const ear = bell(front / 0.25) * bell((y + 0.058) / 0.23) * smoothstep(side, 0.71, 0.86)
        const locks = crop * (1 - ear)
        patch.copy(hair).lerp(ash, 0.11 + 0.23 * lines * grain)
        dye
          .lerp(warm, 0.3 * cheek + 0.11 * grain)
          .lerp(ash, 0.22 * hollow + 0.16 * socket)
          .lerp(edge, 0.17 * bag)
          .multiplyScalar(1 - 0.17 * furrow)
          .lerp(hair, 0.42 * beard * stubble)
          .lerp(patch, locks)
          .multiplyScalar(0.87 + 0.21 * grain)
        const relief = locks * (0.007 + 0.025 * lines)
        p.x += relief * Math.sin(angle)
        p.z += relief * front
      }
      p.applyMatrix4(a.b[28])
    } else if (!head && joint !== 15) {
      const { x, y, z } = p
      const grain = fb(38 * x - 19 * z, 39 * y + 16 * z)
      const diagonal = 0.5 + 0.5 * Math.sin(103 * x - 84 * y + 21 * z)
      const fold = Math.sin(51 * x + 26 * y + 1.8 * Math.sin(19 * z + 7 * x))
      const trunk = joint <= 2
      const height = c * (y - pelvis) + s * z - dip * x
      const depth = c * z - s * (y - pelvis) + x * Math.sin(yaw) * smoothstep(height, 0, 0.528)
      const front = smoothstep(depth, 0.025, 0.098)
      const back = 1 - smoothstep(depth, -0.089, -0.029)
      const seam = back * bell((x - 0.08 + 0.23 * (height - 0.34)) / 0.015)
      const cape = back * bell((height - 0.415 - 0.28 * Math.abs(x)) / 0.09)
      const collar = trunk ? smoothstep(height + 0.042 * front, 0.589, 0.632) : 0
      const girdle = trunk ? bell((height - 0.166 - 0.14 * x) / 0.021) : 0
      // Both boots finish below the knee, regardless of which of the
      // two thigh joints has the larger index in this skin section.
      const boot = joint >= 19 && joint <= 24 ? 1 - smoothstep(y, 0.358, 0.393) : 0
      dye
        .copy(wool)
        .lerp(ash, 0.095 + 0.25 * grain * diagonal + 0.21 * cape)
        .multiplyScalar(0.74 + 0.25 * grain + 0.082 * fold - 0.16 * seam)
        .lerp(leather, Math.max(girdle * 0.68, 0.62 * boot))
        .lerp(edge, 0.18 * boot * bell((y - 0.348) / 0.015))
        .lerp(flesh, collar * (0.78 + 0.19 * grain))
      if (trunk) {
        // A diagonal pull from the loaded right shoulder breaks the
        // wool along the shoulder blade, dying out at the belt.
        const blade =
          back *
          bell((Math.abs(x) - 0.081 - 0.24 * (height - 0.41)) / 0.064) *
          bell((height - 0.41 - 0.1 * x) / 0.097)
        const spine = back * bell(x / 0.025) * bell((height - 0.35) / 0.18)
        const tension = back * bell((height - 0.269 - 0.58 * x) / 0.076) * bell((x - 0.045) / 0.13)
        const pleat = tension * Math.sin(115 * (height - 0.58 * x) + 1.4 * fold)
        p.z +=
          Math.sign(depth) * (0.005 * cape - 0.003 * seam + 0.003 * girdle) -
          0.007 * blade +
          0.005 * spine -
          0.003 * pleat
        dye.lerp(ash, 0.22 * blade).multiplyScalar(1 - 0.18 * spine + 0.13 * pleat)
      } else if (joint === 14 || joint === 17) {
        const [wx, wy, wz] = a.body.arms[Number(joint === 17)].wrist
        const cuff = bell((Math.hypot(x - wx, y - wy, z - wz) - 0.047) / 0.018)
        dye.lerp(edge, cuff * (0.18 + 0.16 * grain))
      }
      art.setXYZ(i, x + 0.47 * depth, height, -0.38 * (1 - collar) + 0.14 * boot)
    } else if (joint === 15) {
      const grain = fb(51 * p.x + 21 * p.z, 66 * p.y)
      dye.lerp(ash, 0.13).multiplyScalar(0.79 + 0.13 * grain)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }

  const indices = []
  for (let i = 0; i < g.index.count; i += 3) {
    const x = map[g.index.getX(i)]
    const y = map[g.index.getX(i + 1)]
    const z = map[g.index.getX(i + 2)]
    if (Math.min(x, y, z) >= 0) indices.push(x, y, z)
  }
  for (const [key, source] of Object.entries(g.attributes)) {
    const output = new BufferAttribute(
      new source.array.constructor(visible * source.itemSize),
      source.itemSize,
      source.normalized
    )
    for (let i = 0; i < map.length; i++) if (map[i] >= 0) output.copyAt(map[i], source, i)
    g.setAttribute(key, output)
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  const parts = [g, hood(w, a), ...hand(w, a, grasp)]
  a.o.geometry = mergeGeometries(parts)
  a.o.geometry.sitter = a.body
  a.o.geometry.computeBoundingSphere()
  for (const part of parts) part.dispose()
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · Чёрный страж брода')
  const dye = black.clone()
  m.rod(
    [0, 0.042, 0],
    [0, 2.042, 0],
    haftRadius,
    0.0132,
    (x, y, z) =>
      dye
        .copy(timber)
        .lerp(
          edge,
          0.1 + 0.32 * fb(96 * x + 74 * z, 4.3 * y + 19 * z) + 0.17 * bell((y - heldHeight) / 0.132)
        ),
    w.cpu ? 11 : 19
  )
  // Seat the point on the actual slope, keeping the wide rim clear.
  m.rod([0, 0, 0], [0, 0.019, 0], 0, 0.01, iron, 10)
  m.rod([0, 0.019, 0], [0, 0.097, 0], 0.01, 0.018, iron, 10)
  m.rod([0, 1.978, 0], [0, 2.156, 0], 0.018, 0.019, iron, 10)
  const head = [
    [0.017, 2.102],
    [0.023, 2.155],
    [0.036, 2.186],
    [0.024, 2.246],
    [0.001, 2.375],
  ]
  rings(
    m,
    head.length,
    4,
    (row, angle) => {
      const [r, y] = head[row]
      return [r * Math.sin(angle), y, 0.32 * r * Math.cos(angle)]
    },
    (x, y, z) => dye.copy(iron).lerp(edge, 0.1 + 0.37 * smoothstep(x + 0.86 * z, -0.025, 0.035))
  )
  return m.place(a.o.scale.y)
}

export function ford(w, o, neighbor) {
  const a = o.actor
  const { body, b, character } = a
  const [period, at] = character.cue
  const [neighborPeriod, neighborAt] = neighbor.character.cue
  const right = body.arms[1]
  const grasp = graspFrame(right)
  const grip = grasp.point(heldLength, 0, heldDepth)
  fit(w, a, grasp)
  // Keep the boots at the waterline and open the stance towards the dyer.
  o.rotation.y += 0.22

  a.focusTarget = neighbor
  a.restBend = 0.017
  a.restTilt = 0.026
  a.restYaw = 0.014
  a.restPitch = 0.081
  a.elbowDirection = { '-1': [-0.82, -0.4, -0.45], 1: [0.61, -0.64, -0.46] }
  let listen = 0
  let signal = 0
  let loosen = 0
  let settle = 0
  let clink = 0
  a.study = (t) => {
    const beat = cueOffset(t, character.cue, 1.4)
    const cycle = cueCycle(t, period, at)
    const rate = character.rate * cueSpeed(a.id, cycle)
    // Playback begins with the first cue in the scene. Leave its
    // previous, unheard tail out of the opening pose.
    const sample = cycle < 0 ? -1 : beat * rate
    const response = euclideanModulo(t - neighborAt, neighborPeriod)
    const proximity = 1 - smoothstep(o.position.distanceTo(neighbor.o.position), 1.45, 2.65)
    listen = proximity * pulse(response, 0.28, 1.6, 2.68, 4.06)
    // The free palm turns out only after the glance at the dyer.
    signal = proximity * pulse(response, 1.24, 2.09, 2.48, 3.81)
    loosen = pulse(beat, -1.26, -0.3, 0.43, 2.02)
    settle = pulse(sample, 2.71, 3.45, 3.83, 4.1)
    clink =
      0.3 * pulse(sample, 0.237, 0.304, 0.348, 0.478) +
      0.44 * pulse(sample, 0.713, 0.801, 0.862, 1.01) +
      0.53 * pulse(sample, 2.03, 2.151, 2.19, 2.34) +
      pulse(sample, 3.68, 3.806, 3.853, 3.95)
    return {
      fix: 0.98 * listen,
      yaw: 0.145 * listen - 0.057 * loosen + 0.081 * settle,
      pitch: 0.027 * listen + 0.077 * loosen - 0.053 * settle,
      tilt: 0.058 * listen - 0.036 * settle,
      incline: 0.041 * loosen - 0.018 * settle,
      brow: 0.19 * listen - 0.12 * settle - 0.06 * signal,
      squint: 0.065 * loosen + 0.13 * settle,
      smile: -0.12 * settle,
      blink: 0.23 * pulse(sample, 3.55, 3.77, 3.86, 4.13),
      breath: -0.2 * loosen + 0.22 * settle,
      part: 0.065 * listen,
      leftCurl: 0.14 * settle - 0.17 * signal,
    }
  }

  const shaft = pike(w, a)
  const rotation = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const axis = new Vector3()
  const contact = new Vector3()
  const bottom = new Vector3()
  const target = new Vector3()
  const pin = new Vector3(...character.pin)
  const clasp = o.children.find((child) => child.name === 'Застёжка · ' + o.name)
  const pinPose = new Vector3()
  const pinOffset = new Vector3()
  const pinAxis = new Vector3(0.28, 0.92, 0).normalize()
  const floorGap = () => 0.084 * (a.stride?.weight ?? 0) * o.scale.y

  // Project the resting grip down the pike once. Rotating the shaft
  // around this point on the bank moves the wrist in an arc. The shaft
  // uses one scale while the guard is broader across the shoulders.
  const rest = new Vector3(0.082, 1, -0.066).normalize()
  const reach = (v) => (heldHeight * shaft.scale.y) / contact.copy(v).multiply(o.scale).length()
  const seat = grip
    .clone()
    .sub(grasp.wrist)
    .applyQuaternion(rotation.setFromUnitVectors(grasp.across, rest))
    .add(grasp.wrist)
    .add(new Vector3(0.057, 0, 0.024))
    .addScaledVector(rest, -reach(rest))

  function measure(handPose) {
    contact.copy(grip).applyMatrix4(handPose).applyMatrix4(o.matrixWorld)
    axis.copy(grasp.across).transformDirection(handPose).transformDirection(o.matrixWorld)
    bottom.copy(contact).addScaledVector(axis, -heldHeight * shaft.scale.y)
  }

  a.carry = (side, wrist, out) => {
    const weight = a.stride?.weight ?? 0
    if (side < 0) {
      pivot(
        out,
        b[2],
        wrist,
        -0.16 - 0.29 * (a.stride?.swing ?? 0) - 0.19 * settle - 0.24 * signal,
        -0.035 + 0.15 * settle - 0.27 * signal,
        -0.071 - 0.057 * listen,
        -0.024 - 0.051 * signal,
        0.009 + 0.022 * listen + 0.054 * signal,
        0.053 + 0.035 * settle + 0.057 * signal
      )
      return
    }
    axis
      .set(
        0.082 + 0.022 * listen + 0.032 * loosen,
        1,
        -0.066 + 0.11 * weight + 0.014 * settle + 0.013 * clink
      )
      .normalize()
    rotation.setFromUnitVectors(grasp.across, axis)
    target.copy(seat).addScaledVector(axis, reach(axis))
    // Carry the raised heel of the pike behind the walking hand.
    target.z -= 0.11 * weight
    target.sub(contact.copy(grip).applyQuaternion(rotation))
    out.makeRotationFromQuaternion(rotation).setPosition(target)
    measure(out)
    out.elements[13] += (terrainY(a.bank, bottom.x, bottom.z) + floorGap() - bottom.y) / o.scale.y
  }

  function afterHands() {
    measure(b[grasp.joint])
    for (let i = 0; i < 4; i++) {
      const dy = terrainY(a.bank, bottom.x, bottom.z) + floorGap() - bottom.y
      bottom.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(bottom)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.visible = o.visible
    shaft.updateMatrixWorld(true)
    if (clasp) {
      pinPose.copy(pin).applyMatrix4(b[2])
      clasp.quaternion.setFromAxisAngle(pinAxis, 0.127 * clink)
      clasp.position.copy(pinPose).sub(pinOffset.copy(pinPose).applyQuaternion(clasp.quaternion))
      clasp.updateMatrixWorld(true)
    }
  }
  o.updateMatrixWorld(true)
  a.carry(1, right.wrist, b[grasp.joint])
  afterHands()
  shaft.visible = false
  ;(w.afterHands ??= []).push(afterHands)
}
