import { cueSpeed } from './events.js'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { calls } from './calls.js'
import { clamp, color } from '../paint.js'
import { clearHead, plantHoof } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse, random } from './rig.js'
import { sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)

// The pale flank follows the belly into the dark rump and paddle.
function coat(m, beast) {
  const skin = m.shapes[0]
  m.shapes = m.shapes.filter((g) => g === skin || g.attributes.joints.getX(0) >= 12)
  const back = color(0x2a2a24),
    belly = color(0xb5af90),
    dye = color(0)
  for (const g of m.shapes) {
    const { position: p, color: c } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const chest = ease(x, -1, 0.38)
      const leg = 1 - ease(y, 0.15, 0.56)
      const hind = 1 - ease(x, -0.65, -0.14)
      const rib = bell((x + 0.13) / 0.45)
      const centre = 0.817 - 0.025 * rib
      const flank = bell((x - 0.09) / 0.82) * bell((y - 0.55 - 0.1 * x) / 0.35)
      const grain = Math.sin(78 * y - 25 * x + Math.sin(32 * z)) * Math.cos(37 * z + 13 * x)
      const lift = ease(y, 0.19, 0.6)
      const arch = 0.192 * chest + (0.038 + 0.028 * ease(y, 0.53, 0.96)) * rib - 0.061 * hind
      // Widen the lower legs and webbing independently of the spread of the paws.
      const side = Math.sign(z)
      const ankle = bell((y - 0.205) / 0.127)
      const centreX = x < 0 ? -0.806 - 0.117 * side : 0.625 + 0.124 * side
      const web = 1 - ease(y, 0.08, 0.24)
      p.setXYZ(
        i,
        x + 0.076 * leg * hind + (x - centreX) * 0.36 * ankle,
        (0.793 + 0.184 * web) * y +
          lift * (arch + (y - centre) * (0.276 * chest + 0.445 * rib) - 0.245 * ease(x, 0.77, 1.13)),
        z * (1.24 + 0.232 * chest + 0.438 * rib - 0.22 * hind) +
          side * 0.026 * leg +
          (z - side * 0.182) * 0.37 * ankle
      )
      dye
        .copy(back)
        .lerp(belly, clamp(0.025 + 0.81 * flank + 0.16 * chest * leg + 0.055 * chest * lift))
        .multiplyScalar(1 + 0.094 * grain - 0.32 * leg)
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
  }
  beast.h = 0.753
  for (const foot of beast.feet) {
    foot.z = foot.d * (foot.hind ? 0.221 : 0.302)
    if (foot.hind) foot.x += 0.076
    // The first oval is the broad pad. Seat the claws at the ends of
    // the three reshaped toes, including on the coarser mesh.
    const pads = m.shapes.filter((g) => g !== skin && g.attributes.joints.getX(0) === foot.i + 2)
    for (const g of pads.slice(1)) {
      const p = g.attributes.position
      let tip = 0
      for (let i = 1; i < p.count; i++) if (p.getX(i) > p.getX(tip)) tip = i
      const x = p.getX(tip),
        y = p.getY(tip),
        z = p.getZ(tip)
      bind(
        m.curl(
          [
            [x - 0.029, y + 0.011, z],
            [x, y + 0.009, z],
            [x + 0.018, y - 0.007, z],
          ],
          [0.014, 0.012, 0.001],
          0xc3b99c,
          7,
          5
        ),
        foot.i + 2
      )
    }
  }

  // Lay small uneven marks against the tangent plane, inheriting both
  // weights of the underlying skin so they follow the roll of the flank.
  const { position: p, normal: n, joints: j } = skin.attributes
  const up = new Vector3(0, 0, 1),
    v = new Vector3(),
    q = new Quaternion(),
    placed = []
  for (let k = 0; k < p.count; k++) {
    const i = (k * 239) % p.count
    if (j.getX(i) !== 1 || (j.getY(i) >= 12 && j.getZ(i) > 16) || Math.abs(n.getZ(i)) < 0.48) continue
    v.fromBufferAttribute(p, i)
    if (v.x < -0.64 || v.x > 0.71 || v.y < 0.47 || v.y > 1.188 || Math.abs(v.z) < 0.21) continue
    if (placed.some((w) => w.distanceToSquared(v) < 0.015)) continue
    placed.push(v.clone())
    const r = 0.015 + 0.021 * random(k, 13)
    const spot = m.oval(
      [0, 0, 0],
      [r * (0.62 + 0.32 * random(k, 17)), r, 0.005],
      0x3c3b30,
      [0, 0, 1.4 * random(k, 7)],
      8
    )
    spot.applyQuaternion(q.setFromUnitVectors(up, new Vector3().fromBufferAttribute(n, i)))
    spot.translate(v.x, v.y, v.z)
    bind(spot, 1, j.getY(i), j.getZ(i) / 255)
  }
}

function head(m) {
  const start = m.shapes.length
  // The forehead is domed and turns down directly into the blunt nose.
  const skull = color(0x24251f),
    cheek = color(0x665f4e)
  sweep(
    m,
    [
      [0.709, 0.865, 0, 0.088, 0.109],
      [0.776, 0.891, 0, 0.232, 0.216],
      [0.868, 0.928, 0, 0.309, 0.301],
      [0.988, 0.956, 0, 0.344, 0.367],
      [1.113, 0.955, 0, 0.35, 0.397],
      [1.226, 0.936, 0, 0.332, 0.369],
      [1.308, 0.902, 0, 0.287, 0.304],
      [1.368, 0.869, 0, 0.228, 0.233],
      [1.423, 0.833, 0, 0.169, 0.146],
      [1.47, 0.797, 0, 0.113, 0.093],
      [1.513, 0.787, 0, 0.066, 0.052],
      [1.537, 0.787, 0, 0.001, 0.001],
    ],
    (x, y, z) =>
      skull
        .clone()
        .lerp(
          cheek,
          clamp(
            0.1 +
              0.24 * bell((x - 1.19) / 0.175) * bell((y - 0.844) / 0.16) +
              0.081 * Math.sin(84 * y + 15 * x) * Math.cos(48 * z)
          )
        ),
    m.world.cpu ? 24 : 44,
    [0, 1, 0]
  )
  bind(m.oval([1.3, 0.684, 0], [0.193, 0.076, 0.146], 0x34332b, [0, 0, 0.147], 21), 5)
  bind(m.oval([1.364, 0.72, 0], [0.128, 0.032, 0.115], 0x493731, [0, 0, 0.09], 18), 5)
  m.oval([1.516, 0.79, 0], [0.051, 0.053, 0.092], 0x201e18, [], 19)
  for (const d of [-1, 1]) {
    m.oval([1.555, 0.805, 0.048 * d], [0.011, 0.02, 0.02], 0x0d0c09, [0.41 * d, -0.296 * d, 0], 12)
    m.oval([1.434, 0.774, 0.086 * d], [0.077, 0.065, 0.077], 0x3c392d, [], 17)
    m.curl(
      [
        [1.284, 0.682, 0.178 * d],
        [1.376, 0.698, 0.137 * d],
        [1.438, 0.705, 0.103 * d],
        [1.503, 0.729, 0.032 * d],
      ],
      [0.001, 0.011, 0.006, 0.001],
      0x201914,
      12,
      5
    )
    const eye = m.shapes.length
    const axis = [0, 0.693 * d, 0]
    m.oval([1.305, 0.928, 0.275 * d], [0.077, 0.052, 0.03], 0x494635, axis, 18)
    m.oval([1.321, 0.927, 0.289 * d], [0.059, 0.043, 0.027], 0x272219, axis, 18)
    m.oval([1.333, 0.929, 0.299 * d], [0.043, 0.037, 0.023], 0x100f0d, axis, 20)
    m.oval([1.354, 0.944, 0.307 * d], [0.007, 0.012, 0.007], 0xe4dcc2, axis, 10)
    assign(m, eye, d < 0 ? 8 : 9)
    // Short tactile bristles, swept back from the pads to the cheeks.
    const whiskers = m.shapes.length
    for (let i = 0; i < 9; i++) {
      const y = 0.757 + 0.049 * random(i, d)
      const x = 1.406 + 0.07 * random(i, 41)
      m.curl(
        [
          [x, y, d * 0.136],
          [x + 0.014, y + 0.014, d * 0.166],
          [x - 0.013, y + 0.012, d * 0.203],
          [x - 0.075 + 0.05 * random(i, 12), y - 0.026 + 0.009 * i, d * (0.238 + 0.046 * random(i, 7))],
        ],
        [0.0026, 0.0019, 0.0011, 0.0002],
        i % 3 ? 0x655c49 : 0x493c2f,
        9,
        4
      )
    }
    assign(m, whiskers, d < 0 ? 6 : 7)
  }
  assign(m, start, 4)
}

function paddle(m) {
  const g = sweep(
    m,
    [
      [-0.784, 0.637, 0, 0.178, 0.171],
      [-0.937, 0.626, 0, 0.224, 0.193],
      [-1.081, 0.583, 0, 0.184, 0.143],
      [-1.271, 0.494, 0.024, 0.146, 0.103],
      [-1.481, 0.378, 0.057, 0.111, 0.07],
      [-1.69, 0.319, 0.083, 0.083, 0.049],
      [-1.831, 0.288, 0.06, 0.046, 0.031],
      [-1.891, 0.289, 0.033, 0.002, 0.002],
    ],
    (x, y, z) =>
      color(0x292821).lerp(
        color(0x5a5341),
        clamp(0.09 + 0.095 * Math.sin(85 * z + 8 * x) + 0.12 * bell((y - 0.46) / 0.147))
      ),
    m.world.cpu ? 14 : 24,
    [0, 1, 0]
  )
  bind(g, 10, 11, (x) => ease(-x, 1.15, 1.61))
}

export function marshDog(m, beast) {
  coat(m, beast)
  head(m)
  paddle(m)
  const period = 18.14,
    startAt = 5.26,
    pitch = 0.812
  beast.reach = 1.115
  beast.eye = 0.927
  beast.voice = ['bark', 9.4, 0.143, period, pitch, 'huff']
  beast.voicePoint = [1.472, 0.709, 0]
  beast.voiceJoint = 5
  beast.voiceCue = [period, startAt]
  const nearPaw = beast.feet.find((f) => f.d === 1 && !f.hind)
  return (a, t, eye) => {
    a.fixed = true
    animalMotion(a, t, eye)
    const { b, id, stride } = a
    // Keep the near paw braced against the bank during the low head turn.
    if (!stride) {
      b[nearPaw.i].copy(b[1])
      b[nearPaw.i + 1].identity()
      plantHoof(a, nearPaw, 0, 0)
    }
    const step = stride?.angle ?? 0,
      walk = stride?.weight ?? 0
    const cycle = Math.floor((t - startAt) / period)
    const u = (t - startAt - cycle * period) * pitch * cueSpeed(id, cycle)
    const frame = u * 20,
      k = Math.floor(frame),
      env = calls.bark.samples
    const call =
      cycle % 3 === 1
        ? 0.32 * pulse(u, 0.77, 0.98, 1.18, 1.57)
        : MathUtils.lerp(env[k] ?? 0, env[k + 1] ?? 0, frame - k)
    const time = t % period
    const notice = pulse(t - (a.noticedAt ?? -99), 0, 0.34, 1.6, 2.39)
    const lift = pulse(time, 3.88, 5.22, 6.69, 7.73)
    const search = pulse(time, 9.15, 11.3, 13.62, 15.31) * (1 - walk) * (1 - notice)
    const roll = 0.088 * drift(t, id, 34, 2.14) + 0.172 * notice
    const turn = 0.25 * drift(t, id, 5, 3.16) + 0.44 * search * Math.sin(2.31 * t) + alert(a, t, eye)
    const nod =
      -0.165 +
      0.351 * lift +
      0.135 * notice -
      0.238 * search +
      0.128 * call +
      0.069 * drift(t, id, 9, 1.89) +
      0.06 * walk * Math.cos(2 * step)
    pivot(b[2], b[1], [0.442, 0.825, 0], 0, 0.22 * turn, 0.31 * nod)
    pivot(b[3], b[2], [0.758, 0.853, 0], 0, 0.31 * turn, 0.31 * nod)
    pivot(b[4], b[3], [0.887, 0.879, 0], roll, 0.47 * turn, 0.48 * nod)
    pivot(b[5], b[4], [1.191, 0.674, 0], 0, 0, -0.361 * call)
    const close = 0.94 * blink(t, id + 33)
    for (const d of [-1, 1]) {
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - close, 1)
        .setPosition(0, 0.928 * close, -0.013 * d * close)
        .premultiply(b[4])
      const fan = 0.079 * Math.sin(19 * t + d * 0.29) * search + 0.18 * call + 0.129 * notice
      pivot(b[d < 0 ? 6 : 7], b[4], [1.467, 0.774, d * 0.145], -0.022 * d, d * fan, 0)
    }
    const wave = 0.16 * Math.sin(2.1 * t) + 0.17 * walk * Math.sin(step) + 0.23 * lift
    pivot(b[10], b[1], [-0.916, 0.623, 0], 0, wave, -0.042 * lift)
    pivot(
      b[11],
      b[10],
      [-1.285, 0.488, 0.021],
      0.126 * Math.sin(t * 2.34),
      0.267 * Math.sin(2.1 * t - 0.91),
      0.062 * Math.sin(t * 3.11)
    )
    clearHead(a)
  }
}
