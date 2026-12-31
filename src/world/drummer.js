import { supporting } from './cast.js'
import { tubeDigit } from './nativeSpan.js'
import { nativePad } from './nativeHand.js'
import { modelJoint } from './figurePlanes.js'
import { reedScale } from './stature.js'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { color, clamp, TAU } from '../paint.js'
import { Model, cream, gold, ink } from './art.js'
import { accents, mount } from './chorus.js'
import { sitter as studyHead } from './sitter.js'
import { expression } from './acting.js'
import { assign, attach, bind, blink, drift, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'

const skin = 0xd8a373,
  cycle = 4.8,
  blows = [1.185, 2.386, 4.797]
const neck = [-0.314, 1.837, 0.342],
  shoulder = [-0.35, 1.699, 0.595],
  elbow = [-0.55, 2.008, 0.921],
  wrist = [-0.582, 1.806, 1.254]
const upperArm = 15,
  forearm = 1
const windups = [
  [0.032, 0.41, 0.872, 0.86],
  [1.22, 1.561, 2.124, 0.68],
  [2.42, 3.04, 4.368, 1],
]
const spot = (x, y) => Math.exp(-x * x - y * y)

function sinceBlow(t, at) {
  return ((t - at + cycle + 0.1) % cycle) - 0.1
}

function lift(t) {
  let amount = 0
  for (let i = 0; i < blows.length; i++) {
    const [start, ready, drop, height] = windups[i],
      at = blows[i],
      down = clamp((t - drop) / (at - drop)),
      draw = MathUtils.smootherstep(t, start, ready)
    // Accelerate into the membrane, then let the head spring away from it.
    amount += height * (draw * (1 - down * down) + 0.035 * pulse(sinceBlow(t, at), 0, 0.038, 0.052, 0.15))
  }
  return amount
}

function paintFace(m, face) {
  const { position, color: pigment } = m.shapes[0].attributes
  const p = new Vector3(),
    dye = color(skin),
    shadow = color(0x46352e),
    blue = color(0x393d42),
    ochre = color(0xdeb17e),
    sienna = color(0x9a5640)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const x = Math.abs(p.x),
      front = clamp(p.z * 2),
      eye = spot((x - 0.273) / 0.195, (p.y + 0.024) / 0.146),
      cheek = spot((x - 0.43) / 0.13, (p.y + 0.411) / 0.203),
      brow = spot((p.x + 0.19) / 0.31, (p.y - 0.31 - 0.09 * p.x) / 0.24),
      ridge = spot((p.x + 0.023) / 0.075, (p.y + 0.175) / 0.21),
      crease = spot((x - 0.135 - 0.4 * (-p.y - 0.3)) / 0.046, (p.y + 0.391) / 0.121),
      shade = clamp((p.y - 0.49 + 0.29 * p.x) * 1.35)
    dye
      .fromBufferAttribute(pigment, i)
      .lerp(shadow, front * (0.42 * eye + 0.22 * cheek) + 0.27 * shade)
      .lerp(sienna, 0.23 * front * crease)
      .lerp(ochre, front * (0.21 * brow + 0.17 * ridge))
      .lerp(blue, 0.41 * clamp(-2.3 * p.y - 1.04))
      .multiplyScalar(1 + 0.022 * Math.sin(63 * p.y + 9 * p.x) * Math.cos(42 * p.x - 17 * p.z))
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

function sitter(m) {
  studyHead(
    m,
    [-0.309, 2.008, 0.346],
    5,
    [-0.269, -0.54, -0.227],
    {
      size: 0.221,
      skin,
      wig: 0x321d16,
      length: 0.24,
    },
    { tension: 0.53, lean: -0.39, flush: 0.27 }
  )
  const face = m.faces[0]
  face.voice = ['groan', 6.2, 0.079, 13, 0.733, 'sigh']
  face.breathAt = 8.18
  face.breathPeriod = face.voice[3]
  paintFace(m, face)
  const throat = sweep(
    m,
    [
      [-0.291, 1.634, 0.389, 0.175, 0.158],
      [...neck, 0.088, 0.102],
      [-0.3, 1.937, 0.322, 0.106, 0.114],
    ],
    (_, y) => color(skin).multiplyScalar(0.23 + 1.4 * (y - 1.634)),
    14
  )
  bind(throat, 0, face.slot, (_, y) => clamp((y - 1.75) / 0.166))
  // The deltoid rises out of the shaded shoulder before the forearm clears the hoop.
  const umber = color(0x634337),
    reflection = color(0x587078),
    warmth = color(0xe3ad7d)
  const flesh = (x, y, z) => {
    const light = 0.37 + 0.56 * clamp((z - 0.665) * 3.4) + 0.18 * (y - 1.8)
    const tendon = spot((x + 0.628) / 0.025, (z - 1.18) / 0.079)
    const elbowFold = spot((y - 1.925 - 0.19 * (z - 0.91)) / 0.017, (z - 0.927) / 0.074)
    return color(skin)
      .lerp(reflection, 0.29 * clamp((0.8 - z) * 3) * clamp((1.9 - y) * 4))
      .lerp(umber, 0.26 * elbowFold)
      .lerp(warmth, 0.38 * tendon)
      .multiplyScalar(light + 0.029 * Math.cos(55 * x + 8 * z) + 0.017 * Math.sin(73 * y - 24 * x))
  }
  const sides = m.world.cpu ? 14 : 22
  const arm = sweep(
    m,
    [
      [-0.292, 1.573, 0.51, 0.131, 0.164],
      [...shoulder, 0.132, 0.126],
      [-0.388, 1.754, 0.643, 0.121, 0.109],
      [-0.417, 1.791, 0.674, 0.105, 0.103],
      [-0.449, 1.865, 0.724, 0.097, 0.094],
      [-0.477, 1.924, 0.772, 0.088, 0.093],
      [-0.506, 1.987, 0.832, 0.075, 0.078],
      [...elbow, 0.078, 0.084],
      [-0.585, 1.987, 1.031, 0.086, 0.079],
      [-0.61, 1.942, 1.141, 0.065, 0.069],
      [-0.604, 1.879, 1.215, 0.056, 0.059],
      [...wrist, 0.046, 0.051],
    ],
    flesh,
    sides,
    [1, 0, 0]
  )
  modelJoint(arm, sides, 7)
  // Bind entire sections together so the elbow holds its cross section as it bends.
  const joints = bind(arm, 0).attributes.joints
  for (let i = 0; i < joints.count; i++) {
    const section = Math.floor(i / sides)
    if (section < 6) joints.setXYZ(i, 0, upperArm, 255 * MathUtils.smoothstep(section, 0, 4))
    else joints.setXYZ(i, upperArm, forearm, 255 * MathUtils.smoothstep(section, 6, 9))
  }
  return face
}

function hatch(m) {
  // The sides of the cut follow the shell, from -36 degrees to the crown.
  const edge = (j, z, r = 1) => [-r * Math.sin((j * TAU) / 40), 1 + r * Math.cos((j * TAU) / 40), z]
  for (const z of [-0.151, 0.929])
    for (let j = 0; j < 4; j++) {
      m.rod(edge(j, z), edge(j + 1, z), 0.014, 0.014, 0x99764a)
      m.rod(edge(j, z, 0.972), edge(j + 1, z, 0.972), 0.015, 0.015, 0x3f3127)
    }
  for (const j of [0, 4]) {
    m.rod(edge(j, -0.151), edge(j, 0.929), 0.015, 0.015, 0xc49c5c)
    m.rod(edge(j, -0.151, 0.972), edge(j, 0.929, 0.972), 0.017, 0.017, 0x423226)
  }
  m.box([-0.285, 1.609, 0.391], [0.687, 0.077, 1.107], ink, [0, 0, 0.28])
  m.box([0.036, 2.165, 0.389], [0.029, 0.345, 1.079], 0x1b4c67, [0, 0, -0.21])
  m.rod([0.071, 2.333, -0.155], [0.071, 2.333, 0.932], 0.016, 0.016, 0x638fa2)
  for (const z of [-0.04, 0.814]) {
    m.rod([0, 2, z - 0.063], [0, 2, z + 0.063], 0.03, 0.03, gold)
    m.rod([0, 2, z], [0.015, 2.154, z], 0.018, 0.007, 0x846338)
  }
  for (const z of [-1.645, 1.046])
    for (let j = 0; j < 22; j++) {
      const a = (j * TAU) / 22
      m.oval([0.898 * Math.sin(a), 1 + 0.898 * Math.cos(a), z], [0.021, 0.021, 0.013], gold, [], 9)
    }
}

function grip(m) {
  // Draw in the stick frame so each fingertip hooks round the same shaft.
  const centre = new Vector3(-0.003, -0.115, 0.144),
    tip = new Vector3(0.624, -0.746, 0.004)
  const axis = tip.clone().sub(centre).normalize(),
    cross = new Vector3(-axis.y, axis.x, 0).normalize()
  const normal = new Vector3().crossVectors(axis, cross)
  const at = (u, v = 0, z = 0) =>
    centre.clone().addScaledVector(axis, u).addScaledVector(cross, v).addScaledVector(normal, z).toArray()
  m.rod(at(-0.21), tip.toArray(), 0.024, 0.014, 0xaa7436, 14)
  m.rod(at(-0.2, 0.016, 0.016), at(0.842, 0.009, 0.011), 0.003, 0.002, cream)
  for (const u of [-0.21, -0.191, 0.778, 0.797])
    m.rod(at(u), at(u + 0.012), 0.026, 0.026, u < 0 ? gold : 0x643c20, 12)
  m.oval(
    tip.toArray(),
    [0.083, 0.083, 0.083],
    (x, y, z) => color(0xc99145).multiplyScalar(0.83 + 0.13 * Math.cos(x * 99 + y * 35) + 0.55 * z),
    [],
    22
  )
  m.oval([0, 0, 0.134], [0.054, 0.055, 0.058], skin, [], 16)
  m.oval(at(-0.025, 0.059, -0.022), [0.081, 0.061, 0.053], skin, [0, 0, -0.57], 18)
  nativePad(m.shapes.at(-1), supporting())
  for (let j = 0; j < 4; j++) {
    const u = 0.057 - j * 0.038,
      r = 0.0195 - j * 0.001
    m.curl(
      [
        at(u - 0.019, 0.066, -0.024),
        at(u, 0.021, -0.046),
        at(u, -0.032, -0.035),
        at(u, -0.044, 0.006),
        at(u + 0.003, -0.023, 0.041),
        at(u, 0.012, 0.037),
      ],
      [r, r * 1.13, r, r * 0.97, r * 0.93, 0.005],
      j % 2 ? 0xd49b69 : skin,
      24,
      10
    )
    tubeDigit(m.shapes.at(-1), supporting(), j + 1)
    m.oval(at(u, -0.006, 0.055), [0.011, 0.012, 0.004], 0xe8b68b, [0, 0, -0.68], 10)
  }
  m.curl(
    [
      at(0.013, 0.084, -0.005),
      at(0.056, 0.054, 0.024),
      at(0.05, 0.03, 0.062),
      at(0.017, 0.011, 0.069),
      at(0.001, 0.004, 0.062),
    ],
    [0.032, 0.03, 0.026, 0.02, 0.006],
    skin,
    18,
    10
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  m.oval(at(0.021, 0.014, 0.087), [0.016, 0.013, 0.005], 0xf1c299, [], 12)
}

export function drummer(w) {
  const part = (name) => new Model(w, 1594, 759, name)
  const m = part('Ударник в синем барабане')
  const face = sitter(m)
  hatch(m)
  assign(m, 0, 0)
  const shell = m.place(1.14 * reedScale, 0.31)
  shell.material = w.flesh
  const actor = attach(
    w,
    shell,
    ({ b, id }, t) => {
      const beat = t % cycle
      let wince = 0,
        duck = 0
      for (const at of blows) {
        const dt = sinceBlow(beat, at)
        wince += pulse(dt, -0.059, 0.017, 0.084, 0.297)
        duck += pulse(dt, -0.034, 0.094, 0.13, 0.529)
      }
      const watch = drift(t, id, 8, 2.51),
        draw = pulse(beat, 2.72, 3.52, 3.89, 4.68),
        voice = (t % face.breathPeriod) - face.breathAt,
        inhale = pulse(voice, -0.52, 0, 0.22, 0.66),
        breath = Math.max(0.6 * draw, inhale)
      pivot(
        b[face.slot],
        b[0],
        neck,
        0.125 * duck - 0.108 * breath,
        0.125 * watch + 0.108 * duck - 0.033 * inhale,
        -0.079 * duck,
        0,
        0.03 * breath - 0.025 * duck,
        -0.041 * duck
      )
      expression(
        b,
        face,
        Math.max(blink(t, id), wince),
        0.38 + 0.34 * watch - 0.18 * inhale,
        -0.44 - 0.27 * draw + 0.21 * inhale,
        0.48 * breath - 0.76 * duck,
        -0.46 - 0.42 * duck,
        0.08 + 0.58 * breath + 0.27 * duck,
        0.13 + 0.16 * duck,
        0.23 * duck - 0.11 * breath
      )
    },
    { face, u: m.u, v: m.v }
  )
  const arm = part('Колотушка барабана')
  grip(arm)
  const hammer = mount(arm, shell, [-0.582, 1.806, 1.12])
  // The struck skin keeps sounding as the hand recoils.
  const strike = accents(w, 'drum', hammer, cycle, blows, [0.042, 1.06, 1.041], shell)
  const b = actor.b
  const wristTurn = new Euler(0, 0, 0, 'YXZ'),
    handPoint = new Vector3(),
    forearmTurn = new Quaternion()
  const followHand = () => {
    hammer.quaternion.setFromEuler(wristTurn)
    hammer.quaternion.premultiply(forearmTurn.setFromRotationMatrix(b[forearm]))
    hammer.position.set(0, 0, -0.134).applyQuaternion(hammer.quaternion)
    hammer.position.add(handPoint.fromArray(wrist).applyMatrix4(b[forearm]))
  }
  ;(w.afterHands ??= []).push(followHand)
  w.animate.push((t) => {
    const kick = lift(t % cycle)
    pivot(b[upperArm], b[0], shoulder, -0.057 * kick, -0.036 * kick, 0.035 * kick)
    pivot(b[forearm], b[upperArm], elbow, -0.153 * kick)
    // Only the wrist adds rotation. Its centre is the skinned end of the arm.
    wristTurn.set(-0.457 * kick, 0.036 * kick, 0.103 * kick)
    followHand()
    strike(t)
  })
}
