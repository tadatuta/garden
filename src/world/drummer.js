import { Vector3 } from 'three'
import { color, clamp, TAU } from '../paint.js'
import { Model, cream, gold, ink } from './art.js'
import { accents, mount } from './chorus.js'
import { portrait } from './portrait.js'
import { expression } from './acting.js'
import { assign, attach, bind, blink, drift, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'

const skin = 0xd8a373,
  cycle = 4.8,
  blows = [1.185, 2.386, 4.797]
const neck = [-0.314, 1.837, 0.342],
  elbow = [-0.55, 2.008, 0.921],
  wrist = [-0.582, 1.806, 1.254]
function lift(t) {
  return (
    0.86 * pulse(t, 0.032, 0.41, 0.872, blows[0]) +
    0.68 * pulse(t, 1.22, 1.561, 2.124, blows[1]) +
    pulse(t, 2.42, 3.04, 4.368, blows[2])
  )
}

function sitter(m) {
  portrait(m, [-0.309, 2.008, 0.346], 5, [-0.269, -0.54, -0.227], {
    size: 0.221,
    skin,
    wig: 0x321d16,
    length: 0.24,
  })
  const face = m.faces[0]
  face.voice = ['groan', 6.2, 0.079, 13, 0.733, 'sigh']
  face.breathAt = 8.18
  // Reflected blue under the jaw, umber hollows under the eyes.
  const { position, color: pigment } = m.shapes[0].attributes
  const p = new Vector3(),
    dye = color(skin),
    shadow = color(0x46352e),
    blue = color(0x393d42)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const x = Math.abs(p.x),
      front = clamp(p.z * 2)
    const eye = Math.exp(-(((x - 0.273) / 0.195) ** 2 + ((p.y + 0.024) / 0.146) ** 2))
    const cheek = Math.exp(-(((x - 0.43) / 0.13) ** 2 + ((p.y + 0.411) / 0.203) ** 2))
    dye
      .fromBufferAttribute(pigment, i)
      .lerp(shadow, front * (0.39 * eye + 0.21 * cheek))
      .lerp(blue, 0.41 * clamp(-2.3 * p.y - 1.04))
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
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
  // A bent arm reaches up through the hatch, over the hoop, then drops to the fist.
  const arm = sweep(
    m,
    [
      [-0.321, 1.641, 0.553, 0.134],
      [-0.417, 1.791, 0.674, 0.102],
      [-0.477, 1.924, 0.772, 0.093],
      [-0.506, 1.987, 0.832, 0.074],
      [...elbow, 0.087],
      [-0.585, 1.987, 1.031, 0.081],
      [-0.61, 1.942, 1.141, 0.069],
      [-0.604, 1.879, 1.215, 0.059],
      [...wrist, 0.051],
    ],
    (x, y, z) =>
      color(skin).multiplyScalar(
        0.38 + 0.57 * clamp((z - 0.665) * 3.4) + 0.18 * (y - 1.8) + 0.043 * Math.cos(55 * x + 8 * z)
      ),
    16,
    [1, 0, 0]
  )
  bind(arm, 0, 1, (_, y, z) => clamp((z - 0.845) / 0.21))
  return face
}

function hatch(m) {
  // The sides of the cut follow the shell, from -36 degrees to the crown.
  const edge = (j, z) => [-Math.sin((j * TAU) / 40), 1 + Math.cos((j * TAU) / 40), z]
  for (const z of [-0.151, 0.929])
    for (let j = 0; j < 4; j++) m.rod(edge(j, z), edge(j + 1, z), 0.014, 0.014, 0x99764a)
  for (const j of [0, 4]) m.rod(edge(j, -0.151), edge(j, 0.929), 0.015, 0.015, 0xc49c5c)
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
  m.oval(at(0.021, 0.014, 0.087), [0.016, 0.013, 0.005], 0xf1c299, [], 12)
}

export function drummer(w) {
  const part = (name) => new Model(w, 1594, 759, name)
  const m = part('Ударник в синем барабане')
  const face = sitter(m)
  hatch(m)
  assign(m, 0, 0)
  const shell = m.place(1.14, 0.31)
  shell.material = w.tableau
  attach(
    w,
    shell,
    ({ b, id }, t) => {
      const beat = t % cycle
      pivot(b[1], b[0], elbow, -0.17 * lift(beat))
      let wince = 0,
        duck = 0
      for (const at of blows) {
        const dt = ((beat - at + cycle + 0.1) % cycle) - 0.1
        wince += pulse(dt, -0.059, 0.017, 0.084, 0.297)
        duck += pulse(dt, -0.034, 0.094, 0.13, 0.529)
      }
      const watch = drift(t, id, 8, 2.51),
        inhale = pulse(beat, 2.72, 3.52, 3.89, 4.68)
      pivot(
        b[face.slot],
        b[0],
        neck,
        0.125 * duck - 0.091 * inhale,
        0.15 * watch + 0.132 * duck,
        -0.079 * duck,
        0,
        0.021 * inhale - 0.034 * duck,
        -0.041 * duck
      )
      expression(
        b,
        face,
        Math.max(blink(t, id), wince),
        0.46 + 0.36 * watch,
        -0.49 - 0.32 * inhale,
        0.41 * inhale - 0.76 * duck,
        -0.46 - 0.42 * duck,
        0.11 + 0.55 * inhale + 0.37 * duck
      )
    },
    { face, u: m.u, v: m.v }
  )
  const arm = part('Колотушка барабана')
  grip(arm)
  const hammer = mount(arm, shell, [-0.582, 1.806, 1.12])
  const strike = accents(w, 'drum', hammer, cycle, blows)
  const hinge = new Vector3(...elbow),
    offset = new Vector3(...wrist).sub(hinge),
    forearm = new Vector3(),
    axis = new Vector3(1, 0, 0)
  w.animate.push((t) => {
    const kick = lift(t % cycle)
    forearm
      .copy(offset)
      .applyAxisAngle(axis, -0.17 * kick)
      .add(hinge)
    hammer.rotation.set(-0.667 * kick, 0, 0.135 * kick)
    hammer.position.set(0, 0, -0.134).applyEuler(hammer.rotation).add(forearm)
    strike(t)
  })
}
