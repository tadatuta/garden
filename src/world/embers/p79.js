import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb, TAU } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Белобрысый дозорный под воротами',
  build: [0.29, -0.32, -0.13, 0.73],
  face: [0.59, -0.68, 0.87, 0.16, -0.42, 0.63, -0.73, 0.49],
  tones: [0.83, 0.24, -0.51, 0.68, 0.38],
  cloth: 0x402c30,
  metal: 'iron',
  cut: 'lozenge',
  look: 0.91,
  pitch: -0.29,
  brace: 0.43,
  voice: 'chain',
  rate: 1.08,
  breath: 3.58,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const bell = (v) => Math.exp(-v * v)
const coal = color(0x2c2725)
const wool = color(profile.cloth)
const seam = color(0x77554b)
const dusk = color(0x6e4840)
const blush = color(0xaa614f)
const iron = color(0x514d44)
const flax = color(0xd0b47b)
const root = color(0x74604a)
const ash = color(0x42332b)
const edge = color(0xa58d6b)
const stock = [color(teal), color(gold)]
const grip = { length: 0.085, depth: 0.033, radius: 0.0165, height: 1.195 }

function finish(g, joint, kind = 0) {
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, kind)
  g.setAttribute('art', art)
  return bind(g, joint)
}

function hair(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 22 : 34
  const sides = w.cpu ? 52 : 104
  const dye = root.clone()
  function scalp(t, angle, relief = 0) {
    const front = Math.cos(angle)
    const side = Math.sin(angle)
    const fringe = 0.19 * bell((angle + 0.49) / 0.48)
    const temple = 0.105 * bell((Math.abs(angle) - 0.94) / 0.25)
    const line =
      0.131 +
      0.532 * Math.max(0, front) -
      0.55 * Math.max(0, -front) +
      temple -
      fringe +
      0.022 * Math.sin(7 * angle - 0.8) +
      0.019 * Math.sin(13 * angle + 0.4)
    const arc = Math.acos((line - 0.133) / 0.98) * t
    const sweep = angle - 0.31 * (1 - t) * Math.sin(angle + 0.57) + 0.08 * Math.sin(5 * t + angle) * t
    const wave = Math.sin(25 * angle + 4.7 * t + 0.66 * Math.sin(9 * angle - 2 * t))
    const crease = 0.043 * bell((angle - 0.42) / 0.065) * Math.max(0, front) * t
    const body = Math.sin(arc) * (1 + 0.028 * wave + 0.023 * side - crease + relief)
    return [
      0.754 * body * Math.sin(sweep),
      0.133 + (0.94 + 0.025 * Math.sin(arc) * wave) * Math.cos(arc),
      -0.061 + 0.872 * body * Math.cos(sweep),
    ]
  }
  rings(
    m,
    rows,
    sides,
    (row, angle) =>
      scalp(
        1 - Math.max(0, row - 1) / (rows - 2),
        angle > Math.PI ? angle - TAU : angle,
        row === 0 ? -0.143 : 0
      ),
    (x, y, z, i) => {
      const angle = ((i % sides) * TAU) / sides
      const row = Math.floor(i / sides)
      const grain = fb(27 * x - 11 * z, 17 * y + 5 * z)
      const wave = 0.5 + 0.5 * Math.sin(25 * angle + 4.7 * (1 - row / rows) + 0.66 * Math.sin(9 * angle))
      return dye.copy(root).lerp(flax, 0.2 + 0.42 * wave + 0.2 * grain + 0.12 * smoothstep(y, -0.3, 0.9))
    }
  )
  const count = w.cpu ? 15 : 31
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI + ((i + 0.32 * Math.sin(i * 2.4)) * TAU) / count
    const path = Array.from({ length: 9 }, (_, j) => {
      const t = j / 8
      return scalp(
        0.31 + 0.155 * Math.sin(i * 1.81) + t * (0.59 + 0.12 * Math.cos(i * 2.2)),
        angle + 0.05 * t * Math.sin(i * 1.74),
        0.019
      )
    })
    m.curl(
      path,
      [0.001, 0.011, 0.013, 0.009, 0.001],
      root.clone().lerp(flax, 0.49 + 0.16 * Math.sin(i * 3.48)),
      w.cpu ? 10 : 16,
      5
    )
  }
  return m.shapes.map((g) => finish(g, 3).applyMatrix4(a.b[28]))
}

function graspFrame({ id, wrist, elbow }) {
  const origin = new Vector3(...wrist)
  const along = origin
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const inward = new Vector3(-1, 0.055, 0.1)
  inward.addScaledVector(along, -inward.dot(along)).normalize()
  const up = new Vector3().crossVectors(inward, along).normalize()
  return {
    origin,
    up,
    inward,
    joint: id + 2,
    at: (length, level, depth) =>
      origin
        .clone()
        .addScaledVector(along, length)
        .addScaledVector(up, level)
        .addScaledVector(inward, depth),
  }
}

function closedHand(w, a, { inward, joint, at }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const flesh = color(skin)
  const dye = flesh.clone()
  const palm = [
    [-0.019, 0, 0, 0.024, 0.022],
    [0, 0, 0, 0.026, 0.024],
    [0.025, 0.003, 0.001, 0.033, 0.021],
    [0.047, 0.004, -0.001, 0.036, 0.018],
    [0.069, 0.003, -0.003, 0.037, 0.014],
    [0.088, 0, -0.002, 0.032, 0.01],
    [0.099, 0, 0.002, 0.021, 0.005],
  ]
  sweep(
    m,
    palm.map(([l, y, d, r, h]) => [...at(l, y, d), r, h]),
    (x, y, z) => dye.copy(flesh).lerp(dusk, 0.19 + 0.27 * fb(49 * x + 9 * z, 57 * y - 11 * z)),
    w.cpu ? 12 : 20,
    inward.toArray()
  )
  const back = inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const level = (1.5 - i) * 0.0185
    digit(
      m,
      (t) => {
        const turn = -1.85 + t * (3.79 - 0.16 * i)
        const r = grip.radius + 0.007 + 0.011 * (1 - t) ** 2 + 0.001 * i
        return at(
          grip.length + r * Math.cos(turn),
          level + 0.003 * t,
          grip.depth + r * Math.sin(turn)
        ).toArray()
      },
      0.0107 - i * 0.00053,
      skin,
      back
    )
  }
  digit(
    m,
    (t) =>
      at(
        0.025 + 0.042 * t + 0.019 * t ** 4,
        0.023 + 0.038 * Math.sin(2.17 * t),
        0.003 + 0.051 * t + 0.014 * t ** 2
      ).toArray(),
    0.0158,
    skin,
    back
  )
  return m.shapes.map((g) => finish(g, joint))
}

function fit(w, a, grasp) {
  const { b, body, o } = a
  const mesh = o.geometry.clone()
  const { position, joints, color: pigment, art } = mesh.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const p = new Vector3()
  const dye = coal.clone()
  const flesh = color(skins[a.k])
  const sin = Math.sin(body.theta)
  const cos = Math.cos(body.theta)
  const twist = Math.sin(body.yaw)
  let eyes = false
  let count = 0
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const crest =
      joint === 3 &&
      stock.some((c) => Math.abs(c.r - dye.r) + Math.abs(c.g - dye.g) + Math.abs(c.b - dye.b) < 1e-6)
    if (!joint || crest || (eyes && joint === 3 && link === 2) || joint === grasp.joint) continue
    keep[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && link !== 2) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smoothstep(z, 0.25, 0.68)
      const side = Math.abs(x)
      const cheek = bell((side - 0.397) / 0.148) * bell((y + 0.198 - 0.116 * x) / 0.122) * front
      const fold = bell((side - 0.42 - 0.68 * y) / 0.039) * bell((y + 0.393) / 0.143) * front
      const bridge = bell((x - 0.021) / 0.095) * bell((y + 0.149) / 0.238) * front
      const tip = bell((x - 0.019) / 0.148) * bell((y + 0.26) / 0.103) * front
      const grain = fb(23 * x + 7 * z, 29 * y - 4 * z)
      const crowsFeet = bell((side - 0.46) / 0.07) * bell((y + 0.04) / 0.11) * front
      const corner = bell((side - 0.15) / 0.063) * bell((y + 0.496) / 0.095) * front
      if (joint === 3 || joint >= 10) p.y -= 0.027 * corner
      if (joint === 3) {
        const jaw = bell((y + 0.63) / 0.249) * smoothstep(side, 0.11, 0.34)
        p.z += 0.028 * cheek + 0.034 * bridge + 0.019 * tip - 0.011 * fold
        p.x += Math.sign(x) * (0.014 * cheek + 0.091 * jaw)
        dye.lerp(flesh, 0.17 * cheek).lerp(blush, 0.42 * cheek + 0.69 * tip)
        dye.lerp(dusk, 0.36 * fold + 0.24 * crowsFeet * (0.5 + 0.5 * Math.cos(91 * y - 103 * side)))
        dye.multiplyScalar(0.85 + 0.22 * grain + 0.1 * bridge)
      }
      p.applyMatrix4(b[28])
    } else if (
      joint <= 2 ||
      joint === 13 ||
      joint === 14 ||
      joint === 16 ||
      joint === 17 ||
      joint >= 19
    ) {
      const { x, y, z } = p
      const h = cos * (y - body.pelvis) + sin * z - body.dip * x
      const d = cos * z - sin * (y - body.pelvis) + x * twist
      const side = Math.abs(x)
      const grain = fb(45 * x + 23 * d, 36 * h - 13 * d)
      const weave = 0.5 + 0.5 * Math.sin(145 * h + 37 * x + 3 * Math.sin(16 * h))
      if (joint <= 2) {
        const collar = 0.581 + 0.23 * side - 0.029 * smoothstep(d, 0.038, 0.12)
        const bare = smoothstep(h, collar, collar + 0.028)
        const collarHem = bell((h - collar + 0.012) / 0.014)
        const belt = bell((h - 0.176 + 0.11 * x) / 0.026)
        const closure = bell((x + 0.046 + 0.23 * (h - 0.39)) / 0.017) * smoothstep(d, 0.05, 0.105)
        const fold = Math.sin(50 * x + 17 * h + 4.2 * d) * bell((h - 0.288) / 0.126)
        const relief = (0.0046 * fold + 0.005 * belt + 0.0049 * collarHem) * (1 - bare)
        p.z += Math.sign(d) * cos * relief
        p.y += Math.sign(d) * sin * relief
        dye.copy(wool).lerp(seam, 0.16 * weave + 0.16 * grain + 0.32 * collarHem + 0.23 * closure)
        dye.lerp(coal, 0.66 * belt).lerp(flesh, bare * (0.76 + 0.14 * grain))
        art.setXYZ(i, x + 0.46 * d, h, -0.37 * (1 - bare))
      } else if (joint <= 17) {
        const arm = body.arms[joint >= 16 ? 1 : 0]
        const forearm = joint === 14 || joint === 17
        const distance = Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2])
        const cuff = forearm ? bell((distance - 0.057) / 0.018) : 0
        dye
          .copy(wool)
          .lerp(seam, 0.26 * grain + 0.18 * weave)
          .lerp(iron, 0.69 * cuff)
        art.setXYZ(i, distance, h, -0.38 + 0.13 * cuff)
      } else if (joint <= 24) {
        dye.lerp(coal, 0.42 + 0.24 * grain).lerp(ash, 0.19 * weave)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const tris = mesh.index.array
  const indices = []
  for (let i = 0; i < tris.length; i += 3) {
    const x = keep[tris[i]],
      y = keep[tris[i + 1]],
      z = keep[tris[i + 2]]
    if (Math.min(x, y, z) >= 0) indices.push(x, y, z)
  }
  for (const [name, source] of Object.entries(mesh.attributes)) {
    const attr = new BufferAttribute(
      new source.array.constructor(count * source.itemSize),
      source.itemSize,
      source.normalized
    )
    for (let i = 0; i < keep.length; i++) if (keep[i] >= 0) attr.copyAt(keep[i], source, i)
    mesh.setAttribute(name, attr)
  }
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const parts = [mesh, ...hair(w, a), ...closedHand(w, a, grasp)]
  o.geometry = mergeGeometries(parts)
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  for (const part of parts) part.dispose()
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const dye = ash.clone()
  m.rod(
    [0, 0.066, 0],
    [0, 1.958, 0],
    grip.radius,
    grip.radius,
    (x, y, z) =>
      dye
        .copy(ash)
        .lerp(edge, 0.14 + 0.22 * fb(91 * x - 73 * z, 5.8 * y) + 0.15 * bell((y - grip.height) / 0.164)),
    w.cpu ? 12 : 20
  )
  m.rod([0, 0, 0], [0, 0.081, 0], 0.009, grip.radius + 0.003, iron, 12)
  m.rod([0, 1.915, 0], [0, 2.066, 0], 0.019, 0.015, iron, 12)
  const outline = [
    [0.015, 2.025],
    [0.027, 2.077],
    [0.049, 2.171],
    [0.034, 2.232],
    [0.0006, 2.431],
  ]
  rings(
    m,
    outline.length,
    4,
    (i, angle) => {
      const [width, y] = outline[i]
      return [Math.sin(angle) * width, y, Math.cos(angle) * width * 0.34]
    },
    (x, y) => dye.copy(iron).lerp(edge, 0.11 + 0.43 * smoothstep(y + 1.4 * x, 2.03, 2.38))
  )
  return m.place(a.o.scale.y)
}

export function fairGuard(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const grasp = graspFrame(body.arms[1])
  fit(w, a, grasp)
  const shaft = pike(w, a)
  const clasp = o.children.find((child) => child.name === 'Застёжка · ' + o.name)
  const pin = new Vector3(...character.pin)
  const pinPose = new Vector3()
  const pinOffset = new Vector3()
  const shaftUp = new Vector3(0, 1, 0)
  const side = new Vector3(1, 0, 0)
  const atRest = new Quaternion().setFromUnitVectors(grasp.up, new Vector3(0.023, 1, -0.04).normalize())
  const pose = new Quaternion()
  const roll = new Quaternion()
  const point = grasp.at(grip.length, 0, grip.depth)
  const contact = new Vector3()
  const bottom = new Vector3()
  const axis = new Vector3()
  const placement = new Vector3()
  const [period, at] = character.cue
  const pathX = X(1614)
  const pathZ = Z(321)
  a.bank = w.ground
  a.focusTarget = new Vector3(pathX, terrainY(a.bank, pathX, pathZ) + 0.43, pathZ)
  a.restBend = 0.054
  a.restTilt = -0.058
  a.restYaw = -0.15
  a.restPitch = 0.061
  a.elbowDirection = { '-1': [-0.53, -0.34, -0.78], 1: [0.7, -0.64, -0.39] }

  let reach = 0
  let release = 0
  let rattle = 0
  a.study = (t) => {
    const dt = t - at
    const beat = euclideanModulo(dt + 2.35, period) - 2.35
    const speed = character.rate * cueSpeed(a.id, Math.floor(dt / period))
    const sample = beat * speed
    const scan = pulse(beat, -2.08, -0.89, 0.37, 2.35)
    const gather = pulse(beat, -0.63, -0.14, 0.25, 1.24)
    reach = pulse(sample, -0.26, 0.304, 2.151, 3.806)
    release = pulse(sample, 2.151, 3.806, 4.14, 5.18)
    // The coat fastening moves with the four transients of the existing chain take.
    rattle =
      0.45 * pulse(sample, 0.248, 0.304, 0.349, 0.51) +
      0.31 * pulse(sample, 0.753, 0.802, 0.857, 1.01) +
      0.67 * pulse(sample, 2.074, 2.151, 2.218, 2.34) +
      pulse(sample, 3.709, 3.806, 3.862, 4.03)
    return {
      fix: 0.91 * scan,
      yaw: -0.105 * gather + 0.083 * release,
      pitch: 0.085 * scan - 0.098 * release,
      tilt: 0.068 * scan - 0.046 * gather,
      incline: 0.042 * gather - 0.031 * release,
      brow: -0.31 * gather + 0.28 * release,
      squint: 0.32 * scan + 0.066 * gather,
      smile: -0.29 * gather - 0.088 * release,
      blink: 0.61 * pulse(sample, 3.35, 3.824, 3.9, 4.39),
      part: 0.076 * release,
      breath: 0.39 * gather - 0.39 * release,
      leftCurl: 0.093 * gather - 0.076 * release,
    }
  }

  const footing = () => 0.005 + 0.097 * (a.stride?.weight ?? 0) * o.scale.y
  function readGrip(hand) {
    contact.copy(point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(grasp.up).transformDirection(hand).transformDirection(o.matrixWorld)
    bottom.copy(contact).addScaledVector(axis, -grip.height * shaft.scale.y)
  }
  a.carry = (d, wrist, hand) => {
    const stride = a.stride?.weight ?? 0
    const room = (1 - 0.67 * (a.tuck ?? 0)) * (1 - 0.7 * stride)
    if (d < 0) {
      pivot(
        hand,
        b[2],
        wrist,
        -0.06 - 0.23 * reach * room - 0.38 * (a.stride?.swing ?? 0),
        0.12 * reach,
        -0.065 + 0.06 * release,
        -0.027,
        0.053 * reach * room,
        0.059 * reach * room
      )
      return
    }
    pose
      .setFromAxisAngle(side, 0.129 * stride - (0.074 * reach - 0.071 * release) * room)
      .multiply(atRest)
    pose.premultiply(roll.setFromAxisAngle(shaftUp, 0.042 * reach * room - 0.034 * release))
    placement.copy(grasp.origin)
    placement.x += 0.041 + 0.02 * reach * room
    placement.z += 0.013 - 0.042 * reach * room + 0.031 * release * room
    placement.sub(contact.copy(grasp.origin).applyQuaternion(pose))
    hand.makeRotationFromQuaternion(pose).setPosition(placement)
    readGrip(hand)
    hand.elements[13] += (terrainY(a.bank, bottom.x, bottom.z) + footing() - bottom.y) / o.scale.y
  }
  function placePike() {
    // Clearance may relocate the wrist. Slide the ferrule down the final grip axis.
    readGrip(b[grasp.joint])
    const lift = footing()
    for (let i = 0; i < 5; i++) {
      const dy = terrainY(a.bank, bottom.x, bottom.z) + lift - bottom.y
      bottom.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(bottom)
    shaft.quaternion.setFromUnitVectors(shaftUp, axis)
    shaft.updateMatrixWorld(true)
    if (clasp) {
      pinPose.copy(pin).applyMatrix4(b[2])
      clasp.quaternion.setFromAxisAngle(shaftUp, 0.19 * rattle)
      clasp.position.copy(pinPose).sub(pinOffset.copy(pinPose).applyQuaternion(clasp.quaternion))
      clasp.updateMatrixWorld(true)
    }
  }
  o.updateMatrixWorld(true)
  a.carry(1, body.arms[1].wrist, b[grasp.joint])
  placePike()
  shaft.visible = false
  ;(w.afterHands ??= []).push(() => {
    shaft.visible = o.visible
    placePike()
  })
}
