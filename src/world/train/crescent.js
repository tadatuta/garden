import { cueSpeed } from '../events.js'
import { CatmullRomCurve3, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { sweep, tone, placeParts } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const bay = color(0x894429),
  chestnut = color(0xbb7140),
  sepia = color(0x44261b),
  ash = color(0x302522),
  straw = color(0xebcb94),
  flax = color(0xf9e5ba)
const nose = 24,
  tuft = 25

// Two fine black arcs above the riders. The upper one turns down
// quite sharply. The other has a flatter crest and a much shorter hook.
function horns(m, { reach, eye }) {
  const black = color(0x171511),
    umber = color(0x59371d),
    light = color(0xac8351)
  for (const d of [-1, 1]) {
    const path = [
      [reach + 0.079, eye + 0.082, d * 0.078],
      [1.34, 2.456, d * 0.099],
      [1.468, 2.732, d * 0.106],
      [1.621, 3.051, d * 0.117],
      [1.791, 3.335, d * 0.132],
      ...(d > 0
        ? [
            [1.982, 3.702, 0.157],
            [2.167, 3.951, 0.182],
            [2.395, 4.108, 0.204],
            [2.595, 4.168, 0.219],
            [2.774, 4.171, 0.229],
            [2.899, 4.12, 0.235],
            [2.966, 4.028, 0.236],
            [2.962, 3.948, 0.235],
          ]
        : [
            [2.034, 3.639, -0.165],
            [2.265, 3.835, -0.19],
            [2.502, 3.932, -0.213],
            [2.716, 3.95, -0.225],
            [2.854, 3.932, -0.231],
            [2.892, 3.912, -0.231],
            [2.872, 3.889, -0.231],
          ]),
    ]
    const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)))
    const rows = m.world.cpu ? 89 : 153,
      sides = m.world.cpu ? 10 : 16
    const stations = Array.from({ length: rows }, (_, i) => {
      const u = i / (rows - 1),
        p = curve.getPointAt(u)
      // Growth rings are strongest around the base, fading to a smooth tip.
      const ridge = bell(Math.sin(24 * Math.PI * u + 0.47 * Math.sin(11 * u)) / 0.51)
      const r =
        (0.018 + 0.016 * (1 - u) + 0.034 * Math.exp(-6 * u)) *
        (1 + 0.109 * ridge * (1 - u)) *
        (1 - 0.961 * ease(u, 0.959, 1))
      return [p.x, p.y, p.z, r, 0.89 * r]
    })
    const dye = color(0)
    const shaft = sweep(
      m,
      stations,
      (_x, _y, _z, i) => {
        const u = Math.floor(i / sides) / (rows - 1),
          angle = (TAU * (i % sides)) / sides
        const grain = 0.5 + 0.5 * Math.cos(7 * angle - 8 * u + 0.86 * Math.cos(17 * u))
        const reflection = bell(Math.sin(angle - 1.96 + 0.25 * Math.sin(u * 9)) / 0.24)
        return dye
          .copy(black)
          .lerp(umber, (0.61 + 0.34 * grain) * (1 - ease(u, 0.047, 0.59)))
          .lerp(light, reflection * (0.089 + 0.196 * grain) * (1 - 0.65 * u))
          .multiplyScalar(0.821 + 0.24 * grain + 0.084 * random(i, 9))
      },
      sides
    )
    bind(shaft, 4)
  }
}

function hide(m) {
  const g = m.shapes[0]
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      w = Math.abs(z)
    const rear = ease(-x, 0.59, 0.972),
      low = 1 - ease(y, 1.032, 1.246)
    const ham = bell((x + 0.769 - 0.273 * (y - 1.09)) / 0.193) * bell((y - 1.179) / 0.336)
    const hollow = bell((x + 0.466 + 0.348 * (y - 1.135)) / 0.071) * bell((y - 1.117) / 0.224)
    const hind = rear * bell((w - 0.219 + 0.103 * (1.3 - y)) / 0.151) * bell((y - 1.302) / 0.364)
    const cleft = rear * bell(z / 0.089) * bell((y - 1.185) / 0.262)
    const knuckle = rear * bell((y - 0.558) / 0.076)
    const tendon = rear * bell((w - 0.246) / 0.029) * bell((y - 0.443) / 0.19)
    const shoulder = bell((x - 0.626 + 0.494 * (y - 1.324)) / 0.176) * bell((y - 1.148) / 0.271)
    const throat = ease(x, 0.599, 0.983) * ease(y, 1.518, 2.102)
    // Preserve the saddle and the ribs under the knees. Carry the curve
    // of the thigh down to the stifle, tightening above the hock.
    p.setXYZ(
      i,
      x + low * (0.046 * cleft - 0.056 * hind - 0.029 * knuckle - 0.01 * tendon),
      y,
      z * (1 - 0.152 * throat) +
        Math.sign(z) * low * ease(w, 0.134, 0.295) * (0.036 * ham - 0.016 * hollow + 0.018 * shoulder)
    )
    const grain = fb(26 * z - 8 * y + 15 * x, 8 * y + 7 * x)
    const dapple = Math.sin(37 * y + 11 * x + 2 * grain) * Math.cos(47 * z - 16 * y)
    const edge =
      rear * bell((w - 0.212 + 0.161 * (1.26 - y) + 0.012 * grain) / 0.089) * bell((y - 1.295) / 0.39)
    const glint = bell((x + 0.794 - 0.267 * (y - 1.231)) / 0.121) * bell((y - 1.365) / 0.219)
    const shade = 1 - ease(y + 0.049 * grain, 0.316, 1.098)
    dye
      .copy(bay)
      .lerp(
        sepia,
        clamp(
          0.65 * shade + 0.61 * cleft + 0.413 * hollow + 0.412 * ease(y, 1.486, 1.812) + 0.082 * throat
        )
      )
      .lerp(
        chestnut,
        clamp(0.63 * hind + 0.47 * ham + 0.367 * shoulder + 0.151 * throat + 0.49 * knuckle)
      )
      .lerp(straw, 0.42 * edge + 0.28 * glint + 0.298 * tendon)
      .lerp(ash, 0.59 * (1 - ease(y, 0.216, 0.844)))
      .multiplyScalar(1 + 0.123 * grain + 0.047 * dapple)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  // Close the open ring of the rump behind the short tail.
  const idx = Array.from(g.index.array),
    rim = []
  for (let k = 0; k < idx.length; k += 12) {
    const a = idx[k]
    if (a < 24 && idx[k + 3] === (a + 1) % 24) rim.push(a, idx[k + 1])
  }
  for (let k = 2; k < rim.length; k++) idx.push(rim[0], rim[k], rim[k - 1])
  g.setIndex(idx)
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (
      x > -0.68 ||
      y < 0.69 ||
      y > 1.654 ||
      n.getX(i) > -0.384 ||
      random(i, 76) > (m.world.cpu ? 0.41 : 0.84)
    )
      continue
    const dy = 0.015 + 0.022 * random(i, 36)
    const dz = dy * Math.sign(z) * (0.42 - 0.927 * ease(y, 0.9, 1.453))
    const dx = -(n.getY(i) * dy + n.getZ(i) * dz) / n.getX(i)
    dye.fromBufferAttribute(c, i).lerp(i % 3 ? straw : sepia, 0.137 + 0.213 * random(i, 24))
    const hair = m.curl(
      [
        [x + dx + 0.006, y + dy, z + dz],
        [x - 0.001, y, z],
        [x - dx + 0.005, y - dy, z - dz],
      ],
      [0.0003, 0.0022, 0.0002],
      () => dye,
      4,
      4
    )
    bind(hair, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function shoe(g) {
  const { position: p, color: c } = g.attributes
  const hoof = p.getY(0) < 0.03,
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = Math.sin(117 * (x + 0.34 * y) + 83 * z)
    const edge = bell((Math.abs(z) - 0.315) / 0.024) * bell((y - 0.078) / 0.051)
    if (hoof)
      dye
        .copy(ash)
        .lerp(straw, 0.063 + 0.236 * edge + 0.81 * y + 0.047 * grain)
        .multiplyScalar(0.57 + 0.43 * ease(y, 0.003, 0.038))
    else dye.copy(ash).lerp(bay, 0.339 + 0.135 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

// The head is behind the white animal. Give it a narrower muzzle and
// outward pointing ears like those of the other horned mounts.
function head(g, joint, { reach, eye }) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    skull = joint === 4 && p.count > 1000
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const h = y - 0.086,
        w = Math.abs(z) - 0.131
      const f = ease(h + 0.25 * w, 0.007, 0.281)
      p.setXYZ(
        i,
        x + 0.051 * f,
        0.086 + 0.927 * h - 0.397 * w,
        Math.sign(z) * (0.131 + 0.421 * h + 0.912 * w)
      )
      dye.lerp(sepia, 0.729 * ease(f, 0.632, 1)).lerp(straw, 0.21 * bell((f - 0.466) / 0.32))
    } else {
      const bridge = ease(x, 0.171, 0.612)
      const cheek = bell((x - 0.011) / 0.147) * bell((y + 0.156) / 0.123)
      const brow = bell((x - 0.077) / 0.115) * bell((y - 0.081) / 0.047)
      const orbit = bell((x - 0.113) / 0.112) * bell(y / 0.068)
      const crest = bell((x - 0.293) / 0.159) * ease(y + 0.517 * x, -0.039, 0.085)
      const dx = x - 0.543,
        dy = y + 0.27
      const fold = bell(dx / 0.091) * bell(dy / 0.079) * ease(Math.abs(z), 0.021, 0.096)
      const lip = bell((y + 0.215 + 0.34 * x) / 0.029) * ease(x, 0.328, 0.527)
      p.setXYZ(
        i,
        x - 0.121 * bridge + 0.011 * lip,
        y - 0.114 * bridge + 0.022 * crest,
        z * (0.893 + 0.053 * cheek - 0.082 * bridge + 0.149 * fold + 0.076 * lip)
      )
      if (joint === 4) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.59 * fold)))
      if (skull || joint === 5) {
        const hole = bell((0.65 * dx - 0.76 * dy) / 0.063) * bell((0.76 * dx + 0.65 * dy) / 0.034)
        const mask = ease(x - 0.314 * y + 0.013 * Math.sin(56 * z + 24 * x), 0.464, 0.64)
        dye
          .lerp(bay, 0.53)
          .lerp(chestnut, 0.531 * cheek + 0.408 * crest)
          .lerp(sepia, 0.73 * orbit)
          .lerp(straw, 0.471 * brow + 0.26 * lip + 0.331 * crest * bell(z / 0.038))
          .lerp(ash, 0.792 * mask)
          .multiplyScalar(1 - 0.814 * hole + 0.049 * Math.cos(114 * y - 39 * x))
      } else if (joint >= 8 && dye.r > 0.37 && dye.r < 0.451) dye.lerp(chestnut, 0.366)
      else if (joint === 4 && x < 0.207 && Math.abs(y) < 0.088 && p.count > 36) {
        dye.lerp(chestnut, 0.17 + 0.47 * ease(Math.abs(x - 0.102) + 0.66 * Math.abs(y), 0.053, 0.127))
      } else if (joint === 4 && y > 0.044) dye.lerp(straw, 0.316)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach, eye, 0)
}

function mane(m, { reach, eye }) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (i) => (j.getX(i) === 3 ? 255 - j.getZ(i) : j.getZ(i)) / 255
  for (let i = 0; i < 47; i++) {
    const t = i / 46,
      row = 12.96 + 4.03 * t,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const v = (i % 3 ? -1 : 1) * (0.26 - 0.127 * t),
      f = 0.021 * Math.sin(3.71 * i) + 0.009 * Math.cos(i * 1.62)
    const path = [
      [x + 0.025, y - 0.047, 0],
      [x - 0.022, y + 0.042 + f, 0.19 * v],
      [x - 0.061 + f, y + 0.022, 0.62 * v],
      [x - 0.083 + f, y - 0.044, 0.93 * v],
      [x - 0.101, y - 0.12 + f, 1.09 * v],
      [x - 0.133 + f, y - 0.181 + f, 1.19 * v],
    ]
    const w = mix(weight(k), weight(k + 24), row % 1)
    const lock = m.curl(
      path,
      [0.022, 0.034, 0.03, 0.019, 0.012, 0.0004],
      tone(i % 7 ? 0x48231b : 0x7a4126, 0.93 + 0.17 * Math.cos(i * 1.61)),
      14,
      6
    )
    bind(lock, 2, 3, w)
    if (i % 3 === 0) {
      const edge = path.map(([x, y, z], k) => [x - 0.018 + f * Math.sin(k), y - 0.003 * k, z + 0.012])
      bind(m.curl(edge, [0.003, 0.007, 0.005, 0.003, 0.002, 0.0004], 0x965832, 14, 4), 2, 3, w)
    }
  }
  // Narrow curls between the two roots.
  const start = m.shapes.length
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.005,
      f = 0.017 * Math.sin(i * 1.86)
    const curl = m.curl(
      [
        [-0.133, 0.086, z],
        [-0.074, 0.186 + f, z],
        [0.021, 0.212 + f, z],
        [0.115, 0.172 + f, z],
        [0.201, 0.124, 0.94 * z - 0.012],
        [0.261 + f, 0.054 + f, z - 0.031],
      ],
      [0.014, 0.026, 0.021, 0.018, 0.011, 0.0004],
      tone(i % 4 ? 0x582a1b : 0x9a5633, 0.954 + 0.149 * Math.cos(2.19 * i)),
      16,
      6
    )
    bind(curl, 4, tuft, (x) => ease(x, 0.088, 0.233))
  }
  placeParts(m, start, [reach, eye, 0], [0, -0.086, 0])
}

// The pale brush just clears the top of the thigh. Leave a dark
// underside where the tips turn away from the rump.
function brush(m) {
  const start = m.shapes.length
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24,
      u = Math.sin(a),
      v = Math.cos(a),
      f = 0.009 * Math.sin(3.87 * i)
    const path = [
      [-0.944, 1.552, 0.037 * v],
      [-1.079 + 0.021 * u, 1.519 - 0.022 * u, 0.061 * v],
      [-1.146 + 0.047 * u, 1.436, 0.075 * v - 0.009],
      [-1.191 + 0.041 * u + f, 1.307, 0.057 * v - 0.024],
      [-1.252 + 0.027 * u + f, 1.211, 0.041 * v - 0.035],
      [-1.309 + 0.021 * u + 2 * f, 1.172 + 0.024 * u + f, 0.025 * v - 0.031],
    ]
    const dye = color(0)
    const paint = (edge) => (x, y) =>
      dye
        .copy(sepia)
        .lerp(straw, 0.411 + 0.363 * ease(y + f, 1.167, 1.301) - 0.193 * u)
        .lerp(flax, edge + 0.376 * bell((v + 0.61) / 0.46))
        .multiplyScalar(0.935 + 0.123 * Math.sin(2.8 * i))
    m.curl(path, [0.026, 0.034, 0.029, 0.028, 0.018, 0.0004], paint(0), 18, 6)
    m.curl(
      path.map(([x, y, z], k) => [x + 0.022 * u, y - 0.003 * k + f, z + 0.021 * v]),
      [0.004, 0.009, 0.007, 0.005, 0.003, 0.0002],
      paint(0.424),
      18,
      4
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (_, y) => 1 - ease(y, 1.232, 1.466))
}

export function crescent(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints,
      joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 4 && joint <= 9) head(g, joint, beast)
    if (joint >= 12) shoe(g)
    return true
  })
  hide(m)
  brush(m)
  mane(m, beast)
  horns(m, beast)
  beast.voiceCue = [26.4, 13.1]
  beast.voice = ['huff', 8.4, 0.106, beast.voiceCue[0], 0.925]
  beast.voicePoint = [beast.reach + 0.425, beast.eye - 0.377, 0.037]
  beast.voiceJoint = 4
}

const delta = new Matrix4()
export function react(a, t) {
  const { b, id, phase, beast } = a
  const {
    eye,
    reach,
    voice,
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const now = t % period,
    s = (now - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  const listen = pulse(now, 10.61, 10.93, 11.81, 12.69)
  const draw = pulse(s, -0.584, -0.173, -0.029, 0.199)
  const puff =
    0.46 * pulse(s, 0.086, 0.341, 0.412, 0.623) +
    pulse(s, 0.764, 1.048, 1.167, 1.483) +
    0.19 * pulse(s, 1.38, 1.454, 1.538, 1.63)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = a.stride?.angle ?? (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = (a.stride?.weight ?? a.gaitWeight ?? (a.pace ? 1 : 0)) * (1 - (a.settle?.(t) ?? 0))
  const beat = gait * Math.sin(2 * step - 0.81)
  // The long horns ride almost level. Absorb most of the stride in the
  // neck and retain the blink relative to the new orientation of the poll.
  const turn = 0.022 * drift(t, id, 12, 3.13) + 0.021 * listen
  const lift = 0.007 * beat + 0.007 * (breath - 0.5) + 0.011 * draw - 0.007 * puff
  delta.copy(b[4]).invert()
  pivot(b[2], b[1], [0.528, 1.383, 0], 0, 0.54 * turn, 0.53 * lift)
  pivot(b[3], b[2], [0.89, 1.717, 0], 0, 0.32 * turn, 0.47 * lift)
  pivot(
    b[4],
    b[3],
    [reach - 0.126, eye - 0.049, 0],
    0.018 * drift(t, id, 28, 2.71),
    0.14 * turn,
    0.004 * beat - 0.004 * puff
  )
  delta.premultiply(b[4])
  b[8].premultiply(delta)
  b[9].premultiply(delta)
  const [x, y, z] = voicePoint,
    flare = 0.038 * breath + 0.093 * draw + 0.138 * puff
  b[nose]
    .makeScale(1 + flare, 1 + 1.42 * flare, 1 + 0.93 * flare)
    .setPosition(-x * flare, -y * 1.42 * flare, -z * 0.93 * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.078, eye - 0.175, 0], 0, 0, -0.009 * breath - 0.041 * puff)
  pivot(
    b[tuft],
    b[4],
    [reach + 0.087, eye + 0.159, 0],
    0.061 * beat,
    0.081 * listen,
    0.102 * beat + 0.071 * puff
  )
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (5.139 + 0.768 * d), 1.052, 1.23, 1.294, 1.54)
    const ear = drift(t, id, 13 + d, 1.981, 0.281)
    const hear = d < 0 ? listen : 0.4 * draw
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.096, eye + 0.113, 0.133 * d],
      d * (0.227 * flick + 0.186 * hear + 0.15 * ear),
      -d * (0.431 * hear + 0.21 * ear),
      0.182 * flick + 0.117 * ear - 0.171 * draw
    )
  }
  const swish = pulse((t + phase) % 6.48, 1.158, 1.494, 2.174, 2.935)
  const wave = (0.021 + 0.154 * swish) * Math.sin(4.1 * t + phase)
  pivot(b[10], b[1], [-0.993, 1.531, 0], 0.047 * beat, 0.64 * wave, 0.071 * beat - 0.09 * swish)
  pivot(
    b[11],
    b[10],
    [-1.171, 1.361, -0.022],
    0.121 * beat + 0.69 * wave,
    wave,
    0.104 * gait * Math.sin(2 * step - 1.68) - 0.162 * swish
  )
}
