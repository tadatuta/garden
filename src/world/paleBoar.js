import { cueSpeed } from './events.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { calls } from './calls.js'
import { clamp, color, mix, TAU } from '../paint.js'
import { clearHead } from './footing.js'
import { terrainY } from './grove.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const nacre = 0xf5f0d3,
  shadow = 0x76684e,
  blue = 0x0e2834

// On the bank the creature has a scored, pear-shaped shell with rows of
// white bosses. The last row turns under the lip of the shell.
function carapace(m) {
  const rows = m.world.cpu ? 66 : 108,
    n = m.world.cpu ? 64 : 104
  const surface = (u, a) => {
    const t = Math.cos(u),
      r = Math.sin(u)
    const rib = 1 - 0.004 * Math.cos(36 * u) - 0.004 * Math.cos(26 * a)
    const crown = Math.cos(a)
    return [
      -0.29 + 1.018 * t - 0.09 * r * r,
      0.94 + 0.19 * t + r * (0.706 - 0.16 * t + 0.055 * crown) * crown * rib,
      -r * (0.665 - 0.126 * t) * Math.sin(a) * rib,
    ]
  }
  const shell = rings(
    m,
    rows + 1,
    n,
    (i, a) => surface((Math.PI * i) / rows, a),
    (x, y, z, i) => {
      const u = (Math.PI * Math.floor(i / n)) / rows,
        a = (TAU * (i % n)) / n
      const score =
        Math.max(0, Math.cos(36 * u + 0.21 * Math.sin(6 * a))) ** 4 +
        Math.max(0, Math.cos(26 * a + 0.34 * Math.sin(5 * u))) ** 4
      const wash = clamp(0.115 + 0.702 * y - 0.17 * x)
      const scoring = 0.027 + 0.049 * Math.max(0, Math.cos(a))
      return color(0x737267)
        .lerp(color(0xe7e3c7), wash)
        .multiplyScalar(1 - scoring * score + 0.021 * Math.cos(15 * y + 7 * z + Math.sin(x * 22)))
    }
  )
  bind(shell, 1)
  for (const d of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const count = [7, 9, 11, 13, 14, 16][k]
      for (let j = 0; j < count; j++) {
        const id = k * 23 + j + 19 * d
        const u = 0.31 + (2.62 * (j + 0.5 + 0.17 * random(id, 71))) / count
        const a = d * (0.78 + 0.361 * k + 0.082 * random(id, 38))
        const r = (0.01 + 0.0038 * k) * (0.73 + 0.52 * random(id, 14))
        const [x, y, z] = surface(u, a)
        m.oval(
          [x, y, z],
          [r, r, r],
          (_, h) => color(0xb6aa87).lerp(color(0xfffddb), clamp(0.7 + (h - y) / r)),
          [],
          8
        )
      }
    }
  }
  assign(m, 1, 1)
  const keel = []
  for (const u of [1.23, 1.53, 1.85, 2.17, 2.45, 2.71])
    for (const angle of [-0.86, -0.45, 0, 0.45, 0.86])
      keel.push(new Vector3(...surface(u, Math.PI + angle)))
  return keel
}

// The flared neck doubles back into a dark recess. Keep the small blue
// head inside this cup even when it withdraws in response to a visitor.
function hood(m) {
  const stations = [
    [0.4, 0.18],
    [0.56, 0.189],
    [0.685, 0.212],
    [0.797, 0.269],
    [0.91, 0.336],
    [1.023, 0.375],
    [1.103, 0.391],
    [1.149, 0.39],
    [1.177, 0.377],
    [1.19, 0.36],
    [1.175, 0.345],
    [1.138, 0.336],
    [1.045, 0.301],
    [0.979, 0.232],
    [0.952, 0.166],
    [0.951, 0.003],
  ]
  const n = m.world.cpu ? 32 : 56
  const collar = rings(
    m,
    stations.length,
    n,
    (i, t) => {
      const [x, r] = stations[i]
      const pleat = r * (1 + 0.009 * Math.cos(15 * t + 5 * x))
      return [
        x - 0.07 * pleat * Math.cos(t),
        1.128 + 0.114 * (x - 0.57) + pleat * Math.cos(t),
        pleat * 0.93 * Math.sin(t),
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      const inner = clamp((row - 9) * 0.19)
      return color(0x8b816a)
        .lerp(color(nacre), clamp((y - 0.8) * 1.34 + 0.48 * (row === 9)))
        .lerp(color(0x443b2d), inner)
        .multiplyScalar(0.979 + 0.043 * Math.cos(43 * x + 11 * y + z * 13))
    }
  )
  chain(collar, n, [1, 2, 3], [0, 0.19, 0.4])
  const head = m.shapes.length
  sweep(
    m,
    [
      [0.915, 1.168, 0, 0.127, 0.128],
      [1.032, 1.18, 0, 0.201, 0.211],
      [1.167, 1.197, 0, 0.199, 0.19],
      [1.28, 1.22, 0, 0.157, 0.145],
      [1.354, 1.238, 0, 0.113, 0.103],
      [1.45, 1.259, 0, 0.061, 0.055],
      [1.502, 1.27, 0, 0.022, 0.022],
      [1.51, 1.271, 0, 0.001, 0.001],
    ],
    (x, y, z) =>
      color(0x060f19).lerp(color(0x164150), clamp((1.29 - y) * 3 + 0.081 * Math.sin(68 * x + 32 * z))),
    32,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    const eye = m.shapes.length
    const rot = [0, 0.43 * d, 0.1]
    m.oval([1.274, 1.231, 0.153 * d], [0.069, 0.043, 0.016], blue, rot, 16)
    m.oval([1.278, 1.231, 0.161 * d], [0.051, 0.029, 0.017], 0xc7caa3, rot, 18)
    m.oval([1.292, 1.231, 0.17 * d], [0.014, 0.02, 0.009], 0x101a18, rot, 12)
    m.oval([1.301, 1.239, 0.175 * d], [0.007, 0.008, 0.006], 0xfffeed, rot, 9)
    assign(m, eye, d < 0 ? 8 : 9)
    const feeler = m.curl(
      [
        [1.472, 1.267, 0.019 * d],
        [1.526, 1.292, 0.048 * d],
        [1.593, 1.34 + 0.028 * d, 0.104 * d],
        [1.65, 1.383 + 0.09 * d, 0.176 * d],
        [1.692, 1.41 + 0.126 * d, 0.232 * d],
      ],
      [0.01, 0.006, 0.005, 0.003, 0.0004],
      nacre,
      19,
      5
    )
    bind(feeler, 4, d < 0 ? 6 : 7, (x) => clamp((x - 1.474) * 8))
  }
  assign(m, head, 4)
  const jaw = sweep(
    m,
    [
      [1.116, 1.105, 0, 0.112, 0.083],
      [1.23, 1.102, 0, 0.134, 0.074],
      [1.34, 1.145, 0, 0.092, 0.041],
      [1.428, 1.195, 0, 0.048, 0.023],
      [1.481, 1.239, 0, 0.002, 0.003],
    ],
    (x, y) => color(blue).lerp(color(0x3b2521), clamp((y - 1.1 - 0.4 * (x - 1.2)) * 16)),
    19,
    [0, 1, 0]
  )
  bind(jaw, 5)
}

const shoulder = [0.523, 1.038, 0.286],
  elbow = [0.797, 0.57, 0.39],
  wrist = [0.976, 0.093, 0.419]
function limbs(m, beast) {
  for (const foot of beast.feet) {
    const { i, d, hind } = foot
    foot.x = hind ? -0.77 - 0.078 * d : wrist[0]
    foot.z = hind ? 0.344 * d : wrist[2] * d
    const { x, z } = foot
    const rows = hind
      ? [
          [-0.68, 0.89, 0.29, 0.147],
          [-0.61, 0.682, 0.35, 0.172],
          [-0.59, 0.545, 0.41, 0.131],
          [-0.69, 0.42, 0.435, 0.116],
          [-0.824, 0.329, 0.429, 0.086],
          [-0.85, 0.27, 0.411, 0.07],
          [x - 0.051, 0.187, 0.38, 0.052],
          [x, 0.081, 0.344, 0.039],
          [x, 0.061, 0.344, 0.022],
        ]
      : [
          [...shoulder, 0.091],
          [0.615, 0.89, 0.329, 0.131],
          [0.687, 0.789, 0.36, 0.133],
          [0.749, 0.669, 0.379, 0.106],
          [...elbow, 0.097],
          [0.836, 0.472, 0.402, 0.104],
          [0.893, 0.343, 0.412, 0.088],
          [0.947, 0.197, 0.417, 0.053],
          [...wrist, 0.043],
          [x, 0.064, 0.419, 0.032],
        ]
    const arm = sweep(
      m,
      rows.map(([u, h, w, r]) => [u, h, w * d, r]),
      (_, y, z) =>
        color(shadow).lerp(color(nacre), clamp(0.13 + 0.74 * y + 0.13 * Math.sin(z * 19 + y * 5))),
      15,
      [1, 0, 0]
    )
    if (i === 18) {
      chain(arm, 15, [i, i + 1, i + 2], [0.36, 0.525, 0.958])
      bind(m.oval(elbow, [0.079, 0.078, 0.086], 0xd1c8a7, [], 16), i)
    } else chain(arm, 15, [1, i, i + 1, i + 2], hind ? [0, 0.225, 0.42, 0.702] : [0, 0.27, 0.58, 0.89])
    const start = m.shapes.length
    m.oval([x + 0.024, 0.062, z], [0.089, 0.052, 0.078], 0xb9ae89, [], 14)
    for (let k = -1.5; k <= 1.5; k++) {
      const len = (hind ? 0.222 : 0.304) - 0.036 * k * k
      m.curl(
        [
          [x + 0.024, 0.066, z + 0.026 * k],
          [x + 0.114, 0.054, z + 0.053 * k],
          [x + 0.79 * len, 0.051, z + 0.098 * k],
          [x + len, 0.014, z + 0.121 * k],
        ],
        [0.026, 0.021, 0.015, 0.002],
        (u) => color(nacre).lerp(color(0x887453), clamp(((u - x) / len - 0.6) * 2.2)),
        15,
        7
      )
    }
    assign(m, start, i + 2)
  }
}

// Match the two ends of a limb segment, preserving its cross section.
// Only the nearer foreleg folds up over the rim when the animal rests.
function foldedArm() {
  const upper = new Vector3(),
    lower = new Vector3(),
    normal = new Vector3(),
    side = new Vector3(0, 0, 1)
  function frame(a, b, out = new Matrix4()) {
    upper.subVectors(b, a)
    lower.crossVectors(upper, side).normalize()
    return out.makeBasis(lower, upper, normal.crossVectors(lower, upper).normalize()).setPosition(a)
  }
  const s = new Vector3(...shoulder),
    e = new Vector3(...elbow),
    w = new Vector3(...wrist)
  const arm = frame(s, e).invert(),
    forearm = frame(e, w).invert()
  const start = new Vector3(),
    bend = new Vector3(),
    end = new Vector3(),
    target = new Vector3()
  const rotation = new Matrix4()
  return (b, lift, flick) => {
    start.copy(s).applyMatrix4(b[1])
    bend.copy(e).applyMatrix4(b[19])
    end.copy(w).applyMatrix4(b[20])
    const arc = Math.sin(Math.PI * lift)
    bend.lerp(target.set(0.741 + 0.064 * flick, 1.789, 0.404).applyMatrix4(b[1]), lift)
    bend.x += 0.223 * arc
    bend.z += 0.299 * arc
    end.lerp(target.set(0.437 - 0.021 * flick, 1.46 + 0.088 * flick, 0.527).applyMatrix4(b[1]), lift)
    end.x += 0.426 * arc
    end.z += 0.377 * arc
    end.y += 0.207 * arc
    frame(start, bend, b[18]).multiply(arm)
    frame(bend, end, b[19]).multiply(forearm)
    if (lift > 0) {
      pivot(
        rotation,
        b[0],
        wrist,
        0.58 * lift,
        -0.21 * lift,
        (2.39 - Math.atan2(b[20].elements[1], b[20].elements[0])) * lift + 0.22 * flick
      )
      b[20].multiply(rotation)
      target.copy(w).applyMatrix4(b[20])
      const pos = b[20].elements
      pos[12] += end.x - target.x
      pos[13] += end.y - target.y
      pos[14] += end.z - target.z
    }
  }
}

export function paleBoar(m, beast) {
  m.shapes.length = 0
  const keel = carapace(m)
  hood(m)
  limbs(m, beast)
  beast.reach = 1.274
  beast.eye = 1.231
  const period = 13.93,
    startAt = 3.72,
    pitch = 1.17
  beast.voice = ['croak', 8.7, 0.174, period, pitch, 'huff']
  beast.voiceCue = [period, startAt]
  beast.voiceJoint = 4
  beast.voicePoint = [1.449, 1.216, 0]
  const fold = foldedArm()
  const point = new Vector3(),
    lean = new Matrix4()
  let probes = false,
    lastWalk = -10
  return (a, t, eye) => {
    // Keep the gait and the four terrain-aware plantHoof calls. The
    // hooded animal draws back into its shell instead of grazing.
    a.fixed = true
    if (beast.muzzle && !probes) {
      // The tips have their own joints. Include the lower extreme of
      // each whisker in the head probe set, even at full extension.
      for (const d of [-1, 1]) beast.muzzle.push(new Vector3(1.74, 1.315 + 0.126 * d, 0.295 * d))
      probes = true
    }
    animalMotion(a, t, eye)
    const { b, id } = a
    if (a.ground) {
      const runway = (x) => {
        point.set(x, 0, 0).applyMatrix4(a.o.matrixWorld)
        return terrainY(a.ground, point.x, point.z)
      }
      const slope = Math.atan2(runway(0.777) - runway(-0.777), 1.554 * a.o.scale.y)
      pivot(lean, b[0], [0, 0.962, 0], 0, 0, 0.49 * slope)
      b[1].premultiply(lean)
      // A turn can put the low end of the shell uphill. Keep the
      // underside clear without raising the planted toes.
      let lift = 0
      for (const p of keel) {
        point.copy(p).applyMatrix4(b[1]).applyMatrix4(a.o.matrixWorld)
        lift = Math.max(lift, terrainY(a.ground, point.x, point.z) + 0.034 - point.y)
      }
      b[1].elements[13] += lift / a.o.scale.y
    }
    const rest = 1 - (a.stride?.weight ?? 0)
    const u = t % period,
      cycle = Math.floor(t / period)
    const sample = (u - startAt) * pitch * cueSpeed(id, cycle) * 20
    const i = Math.floor(sample),
      env = calls.croak.samples
    const voice =
      cycle % 3 === 1 ? 0.47 * pulse(sample, 1, 7, 18, 31) : mix(env[i] ?? 0, env[i + 1] ?? 0, sample - i)
    const inhale = pulse(u, startAt - 0.72, startAt - 0.12, startAt + 0.32, startAt + 1.35)
    const recoil = pulse(t - (a.noticedAt ?? -99), 0, 0.19, 0.38, 1.2)
    const seek = 0.29 * drift(t, id, 71, 2.94) + alert(a, t, eye)
    const breath = 0.035 * Math.cos(t * 2.77 + a.phase)
    const dip = rest * pulse(u, 7.71, 8.79, 9.84, 11.42)
    const feel = rest * pulse(u, 8.36, 8.83, 9.3, 9.92)
    pivot(b[2], b[1], [0.469, 1.09, 0], 0, 0.38 * seek, 0.1 * inhale - 0.234 * dip + breath)
    pivot(
      b[3],
      b[2],
      [0.816, 1.155, 0],
      0.11 * drift(t, id, 76, 3.3),
      0.41 * seek,
      0.091 * inhale - 0.127 * dip
    )
    pivot(
      b[4],
      b[3],
      [1.073, 1.18, 0],
      0,
      0.21 * seek,
      0.106 * voice + 0.061 * Math.sin(5 * t) * dip,
      -0.107 * recoil + 0.049 * voice + 0.021 * Math.sin(3 * t)
    )
    pivot(b[5], b[4], [1.159, 1.112, 0], 0, 0, -0.281 * voice - 0.025 * inhale)
    const shut = blink(t, id + 33) * 0.96
    for (const d of [-1, 1]) {
      const twitch = (1 - feel) * pulse((t + d * 0.13) % 3.17, 0.12, 0.3, 0.36, 0.71)
      const brush = feel * pulse(u - 0.18 * d, 8.31, 8.77, 9.05, 9.64)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [1.477, 1.273, 0.019 * d],
        0,
        -d * (0.26 * twitch + 0.16 * inhale + 0.11 * brush),
        0.093 * Math.sin(4.21 * t + d) + 0.23 * twitch + 0.14 * voice - 0.12 * brush
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.231 * shut, 0)
        .premultiply(b[4])
    }
    // Unfold the hand while preparing to turn, before the first
    // diagonal needs it for support. Let it curl back after stopping.
    if (a.stride || (a.route && a.wait <= 0)) lastWalk = t
    const settled = a.stride ? 0 : MathUtils.smootherstep(Math.abs(t - lastWalk), 0, 1.09)
    const pause = a.route ? MathUtils.smootherstep(a.wait, 0, 1.03) : 1
    const lift = pause * settled * (1 - pulse(u, 5.09, 6.43, 10.19, 11.67))
    fold(b, lift, lift * (0.25 * Math.sin(3 * t) + 0.74 * voice + 0.4 * inhale))
    clearHead(a)
  }
}
