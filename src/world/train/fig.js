import { BufferAttribute, Quaternion, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind } from '../rig.js'
import { placeParts, rings, sweep } from '../sculpt.js'

function whiskers(m, slot) {
  // A parted moustache turns up beside the lips. Three strokes of
  // pewter hair fall from the temple in a loose corkscrew on each side.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const path = Array.from({ length: 37 }, (_, i) => {
        const u = i / 36,
          t = TAU * (1.32 * u + j * 0.087)
        const a = 0.607 + 0.735 * u + 0.113 * Math.sin(t)
        const r = 0.737 + 0.073 * Math.sin(Math.PI * u) + 0.025 * Math.cos(t)
        return [
          d * r * Math.sin(a),
          0.684 - 0.939 * u + 0.041 * Math.cos(t),
          1.14 * r * Math.cos(a) - 0.057,
        ]
      })
      const dye = [0x41291d, 0x987558, 0x573320][j]
      bind(m.curl(path, [0.012, 0.064, 0.073, 0.034, 0.003], dye, 46, 7), slot, 2)
    }
    for (let j = 0; j < 2; j++) {
      const whisker = [
        [0.016, -0.361, 0.681],
        [0.088, -0.381, 0.699],
        [0.164, -0.404, 0.675],
        [0.245, -0.45, 0.631],
        [0.327, -0.457, 0.592],
        [0.382, -0.401, 0.568],
        [0.366, -0.352, 0.567],
      ].map(([x, y, z]) => [x * d, y + 0.03 * j + 0.009 * d, z - 0.009 * j])
      bind(
        m.curl(
          whisker,
          [0.008, 0.042 - 0.018 * j, 0.037 - 0.016 * j, 0.022, 0.002],
          j ? 0x856144 : 0x30211b,
          21,
          7
        ),
        slot,
        2
      )
    }
  }
}

function circlet(m) {
  // Two willow twigs twist over the brow. The open tips of the fig
  // leaves fold back, showing the paler underside and central vein.
  for (const d of [-1, 1]) {
    const twig = Array.from({ length: 97 }, (_, i) => {
      const t = (TAU * i) / 96,
        r = 0.601 + d * 0.041 * Math.cos(t * 9)
      return [r * Math.sin(t), 0.921 + d * 0.047 * Math.sin(t * 9), 1.12 * r * Math.cos(t) - 0.057]
    })
    m.curl(twig, [0.059, 0.065, 0.059], d < 0 ? 0x78502a : 0xbb873f, 112, 7)
  }
  for (let i = 0; i < 11; i++) {
    const a = (TAU * i) / 11
    const start = m.shapes.length
    const lift = 0.121 * Math.cos(5 * a)
    const stalk = [
      [-0.261, 0.902, 0.45, 0.012, 0.012],
      [-0.17, 1.019, 0.611, 0.13, 0.042],
      [-0.093, 1.095, 0.759, 0.321, 0.053],
      [0.002, 1.141, 0.831, 0.196, 0.058],
      [0.126, 1.21, 0.92, 0.283, 0.043],
      [0.197, 1.267 + lift * 0.21, 0.986, 0.137, 0.033],
      [0.291, 1.291 + lift * 0.5, 1.062, 0.162, 0.025],
      [0.413, 1.234 + lift, 1.126, 0.002, 0.002],
    ]
    const leaf = sweep(
      m,
      stalk,
      (x, y, z, k) =>
        color(
          [0x597632, 0x4c642a, 0x344c2c, 0x253b2c, 0x405630, 0x7e923b, 0x91a046, 0x72852d][k % 8]
        ).multiplyScalar(0.94 + lift),
      8,
      [0, -0.69, 0.72]
    )
    const p = leaf.attributes.position
    const rib = stalk.map((_, j) => [p.getX(j * 8), p.getY(j * 8), p.getZ(j * 8)])
    m.curl(rib, [0.021, 0.015, 0.009, 0.001], 0xd3b75d, 17, 5)
    placeParts(m, start, [0, 0, -0.057], [0, a, 0])
  }
}

// The skin, narrow pith and exposed seed bed share one contour.
// Pinch the shoulder into a long crooked neck. The cut faces out
// into the file and the stem bends away from the donkey's ears.
function wildFig(m) {
  const start = m.shapes.length
  const profile = (r, t, depth = 0) => {
    const h = -r * Math.cos(t),
      width = 1 - 0.562 * h - 0.193 * h * h
    return [
      1.137 * r * Math.sin(t) * width - 0.182 * h - 0.159 * h ** 3,
      1.657 + 1.657 * h,
      0.391 + depth * width,
    ]
  }
  const rind = color(0xbac067),
    cream = color(0xffedbc),
    olive = color(0x637033)
  const bronze = color(0x98391d),
    honey = color(0xf6ac36),
    heart = color(0x681e22)
  const n = m.world.cpu ? 56 : 96
  // Work from the curved back of the half fruit into the hollow.
  const flesh = [
    [0.998, 0],
    [0.965, 0.015],
    [0.852, 0.021],
    [0.811, 0.025],
    [0.782, 0.029],
    [0.723, 0.027],
    [0.602, 0.03],
    [0.48, 0.022],
    [0.352, 0.01],
    [0.255, -0.008],
    [0.202, -0.073],
    [0.108, -0.098],
    [0, -0.109],
  ]
  const pulp = [
    rind,
    cream,
    cream,
    honey,
    bronze,
    honey,
    bronze,
    honey,
    bronze,
    honey,
    heart,
    bronze,
    heart,
  ]
  rings(
    m,
    22 + flesh.length,
    n,
    (j, t) => {
      if (j >= 22) return profile(flesh[j - 22][0], t, flesh[j - 22][1])
      const a = (0.5 * Math.PI * j) / 22
      const grain = 1 + 0.016 * Math.cos(9 * t + 0.16 * Math.sin(4 * a)) * Math.sin(2 * a)
      return profile(grain * Math.sin(a), t, -1.259 * grain * Math.cos(a))
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      if (j < 22) {
        const flute = Math.sin(31 * x + 3 * Math.sin(y * 3) + 19 * z)
        const light = clamp(0.32 + 0.21 * y - 0.145 * x + 0.059 * flute)
        return olive
          .clone()
          .lerp(rind, clamp(1.83 * light))
          .lerp(cream, clamp(1.56 * (light - 0.39)))
      }
      const k = j - 22
      const ray = Math.sin(0.5 * Math.PI * i + 0.76 * k + Math.sin(7 * x + 4 * y))
      return pulp[k]
        .clone()
        .lerp(k < 3 ? rind : k > 8 ? heart : honey, 0.18 + 0.169 * ray)
        .multiplyScalar(1 + 0.11 * ray)
    }
  )
  // Pale veins converge on the amber hollow. Each seed leans
  // towards it, following the radial change of the pear-shaped cut.
  for (let i = 0; i < 30; i++) {
    const t = (TAU * i) / 30 + 0.027 * Math.sin(9 * i)
    const ray = [0.823, 0.697, 0.538, 0.395, 0.249].map((r, j) =>
      profile(r, t + 0.018 * j, 0.022 - 0.002 * j * j)
    )
    m.curl(ray, [0.006, 0.014, 0.011, 0.003], i % 3 ? 0xfac164 : 0xffdc87, 10, 5)
    for (let j = 0; j < 3; j++) {
      const r = 0.714 - 0.184 * j + 0.042 * Math.sin(i * 17 + j * 3)
      const a = t - 0.102 + j * 0.019
      const p = profile(r, a, 0.029)
      const q = profile(r - 0.057, a)
      const turn = Math.atan2(p[0] - q[0], q[1] - p[1])
      m.oval(
        p,
        [0.024, 0.043 + 0.008 * Math.cos(i), 0.018],
        (i + j) % 3 ? 0xffe191 : 0xffc449,
        [0, 0, turn],
        6
      )
    }
  }
  const stem = [
    [-0.289, 3.191, 0.298, 0.131],
    [-0.351, 3.36, 0.293, 0.097],
    [-0.435, 3.564, 0.293, 0.076],
    [-0.59, 3.676, 0.237, 0.066],
    [-0.741, 3.692, 0.177, 0.084],
    [-0.747, 3.697, 0.177, 0.001],
  ]
  sweep(
    m,
    stem,
    (x, y, z, i) => color([0xd9bd60, 0x9c8437, 0x675127, 0x4f3520, 0x8f7330][Math.floor((i % 10) / 2)]),
    10
  )
  placeParts(m, start, [0, 1.068, -0.057], [-0.047, -1.29, 0.184])
}

function answer(a) {
  const axis = a.body.arms.map(({ wrist, elbow }) =>
    new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  )
  const q = new Quaternion(),
    offset = new Vector3(),
    aim = new Vector3()
  const { mount } = a
  a.elbowDirection = { [-1]: [-0.63, -1, -0.27], 1: [0.48, -1, 0.02] }
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const beat = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = (mount.gaitWeight ?? 1) * Math.sin(beat + 0.41 * d)
    // Fan the near elbow out, drawing the fist beside the shoulder.
    // The forearm rolls upright with each short burst of laughter.
    const lift = d < 0 ? 0.37 * glance + 0.71 * braced + 0.106 * lip : 0
    aim.set(0.08 * d + 0.29 * lift, -0.24 + 1.35 * lift, 1 - 0.878 * lift).normalize()
    q.setFromUnitVectors(axis[d < 0 ? 0 : 1], aim)
    offset.fromArray(wrist).applyQuaternion(q)
    aim.set(
      d * (0.26 + 0.14 * lift + 0.01 * step),
      0.339 + 0.022 * step + 0.32 * lift,
      0.387 - 0.146 * lift - 0.023 * braced
    )
    target.makeRotationFromQuaternion(q).setPosition(aim.sub(offset))
  }
}

export function fig(w, a) {
  const { b, mount } = a
  a.o.name = 'Всадник с разрезанной смоквой'
  a.o.rotation.x = -0.066
  // A wiry older man, deeply set eyes, long bridge and a wry smile.
  b[27].elements.splice(0, 8, 0.83, -0.41, 0.64, -0.19, -0.39, 0.78, -0.45, 0.37)
  b[30].fromArray([
    -0.53, 0.32, 0.86, 0.58, -0.72, 0.93, 0.64, 0.54, 0.61, 0.31, 0.74, -0.63, -0.4, 0.37, 0.64, 0.88,
  ])
  b[31].elements.splice(0, 7, 0.78, -0.52, -0.61, 0.72, -0.78, -0.34, 0.52)
  b[31].elements[13] = 1
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.26],
    voice: 'chuckle',
    rate: 0.88,
    look: -1.21,
    pitch: -0.63,
    brace: 0.69,
    clutch: 0.78,
    breath: 4.65,
  }
  answer(a)
  const { slot } = a.body.face
  const m = new Model(w, a.u, a.v, 'Смоква на венке из листьев')
  whiskers(m, slot)
  circlet(m)
  wildFig(m)
  assign(m, 0, slot)
  const crown = m.mesh(w.flesh)
  const g = crown.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  crown.name = m.name
  crown.onBeforeRender = a.o.onBeforeRender
  a.o.add(crown)
}
