import { CatmullRomCurve3, MathUtils, Ray, Triangle, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { cueCycle, cueOffset, cueSpeed } from './events.js'
import { attach, bind, pivot, pulse } from './rig.js'
import { join, rings, sweep } from './sculpt.js'

const { clamp, smoothstep, euclideanModulo } = MathUtils
const head = 1,
  ribs = 2,
  muzzle = 3
const neck = [1.131, 1.277, 0.121]
const nose = [1.25, 1.047, 0.149]
const voice = ['brush', 4.8, 0.047, 15.84, 1.48]
const cue = [voice[3], 5.16]
const soot = color(0x20231d),
  warm = color(0x3b362c),
  ash = color(0x54564c),
  innerEar = color(0x4d453c)

// X, back, belly, center Z, and depth of the curved torso.
const back = [
  [0.744, 1.383, 1.369, 0.081, 0.005],
  [0.768, 1.453, 1.334, 0.084, 0.073],
  [0.807, 1.504, 1.282, 0.087, 0.121],
  [0.858, 1.529, 1.255, 0.092, 0.151],
  [0.909, 1.535, 1.219, 0.095, 0.151],
  [0.959, 1.517, 1.19, 0.1, 0.137],
  [1.014, 1.491, 1.175, 0.111, 0.118],
  [1.061, 1.446, 1.163, 0.115, 0.103],
  [1.103, 1.397, 1.161, 0.117, 0.091],
  [1.144, 1.339, 1.173, 0.122, 0.079],
  [1.181, 1.294, 1.201, 0.124, 0.061],
  [1.207, 1.269, 1.222, 0.125, 0.008],
]

const mask = [
  [1.105, 1.267, 0.114, 0.034, 0.038],
  [1.13, 1.251, 0.12, 0.066, 0.064],
  [1.168, 1.222, 0.127, 0.079, 0.076],
  [1.195, 1.185, 0.136, 0.078, 0.068],
  [1.216, 1.141, 0.142, 0.065, 0.052],
  [1.233, 1.099, 0.146, 0.052, 0.043],
  [1.243, 1.064, 0.148, 0.034, 0.032],
  [...nose, 0.008, 0.016],
]

const ears = [
  [
    [1.187, 1.214, 0.081, 0.026, 0.016],
    [1.189, 1.258, 0.057, 0.027, 0.017],
    [1.185, 1.326, 0.045, 0.028, 0.014],
    [1.178, 1.386, 0.038, 0.022, 0.01],
    [1.172, 1.418, 0.038, 0.011, 0.006],
    [1.165, 1.439, 0.04, 0.0012, 0.001],
  ],
  [
    [1.224, 1.201, 0.168, 0.025, 0.016],
    [1.247, 1.246, 0.175, 0.027, 0.017],
    [1.273, 1.31, 0.184, 0.027, 0.014],
    [1.292, 1.369, 0.187, 0.02, 0.01],
    [1.311, 1.411, 0.183, 0.009, 0.006],
    [1.322, 1.432, 0.179, 0.0011, 0.001],
  ],
]

function stations(points, count) {
  const line = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    false,
    'catmullrom',
    0.45
  )
  const width = new CatmullRomCurve3(
    points.map((p) => new Vector3(p[3], p[4], 0)),
    false,
    'catmullrom',
    0.45
  )
  const steps = (points.length - 1) * count
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const p = line.getPoint(t)
    const r = width.getPoint(t)
    return [p.x, p.y, p.z, Math.max(0.0006, r.x), Math.max(0.0006, r.y)]
  })
}

function fur(stain = 0) {
  const dye = color(0)
  return (x, y, z) => {
    const grain = Math.sin(226 * x + 71 * y + 5 * Math.sin(44 * z)) * Math.sin(128 * z - 36 * y)
    const glaze = smoothstep(y, 1.17, 1.46) * (0.7 + 0.3 * Math.cos(27 * x - 11 * y + 10 * z))
    const haze = Math.exp(-(((x - 1.085) / 0.085) ** 2 + ((y - 1.365) / 0.085) ** 2))
    return dye
      .copy(soot)
      .lerp(warm, 0.12 + 0.22 * glaze)
      .lerp(ash, 0.03 + 0.23 * glaze + 0.1 * haze + stain)
      .multiplyScalar(1 + 0.09 * grain + 0.043 * Math.sin(53 * y + 33 * z))
  }
}

function torso(m, detail, sides) {
  const outline = stations(
    back.map(([x, high, low, z, depth]) => [x, (high + low) / 2, z, (high - low) / 2, depth]),
    detail
  )
  const g = rings(
    m,
    outline.length,
    sides,
    (row, t) => {
      const [x, y, z, h, d] = outline[row]
      const c = Math.cos(t)
      return [x, y + h * c, z + d * Math.sin(t) * (1 - 0.13 * c)]
    },
    fur()
  )
  bind(
    g,
    0,
    ribs,
    (x, y) => smoothstep(x, 0.82, 1.03) * (1 - smoothstep(x, 1.08, 1.2)) * smoothstep(y, 1.23, 1.43)
  )
  const skull = sweep(m, stations(mask, detail), fur(0.025), sides)
  bind(skull, 0, head, (x) => smoothstep(x, 1.116, 1.184))

  const tail = [
    [0.766, 1.367, 0.096, 0.042, 0.048],
    [0.738, 1.373, 0.097, 0.034, 0.039],
    [0.716, 1.36, 0.1, 0.019, 0.025],
    [0.703, 1.351, 0.1, 0.002, 0.005],
  ]
  bind(sweep(m, stations(tail, detail), fur(), sides), 0)
}

function earShelves(m, detail, sides) {
  const dye = color(0)
  const outside = fur()
  for (const [i, blade] of ears.entries()) {
    const rows = stations(blade, detail)
    const g = sweep(
      m,
      rows,
      (x, y, z, vertex) => {
        const row = Math.floor(vertex / sides) / (rows.length - 1)
        const angle = (TAU * (vertex % sides)) / sides
        const inside =
          smoothstep(Math.cos(angle + (i ? 0.21 : -0.62)), 0.2, 0.96) *
          smoothstep(row, 0.1, 0.36) *
          (1 - smoothstep(row, 0.72, 0.97))
        return dye.copy(outside(x, y, z)).lerp(innerEar, inside * 0.9)
      },
      sides
    )
    const base = 4 + 2 * i
    bind(g, base, base + 1, (_x, _y, _z, vertex) =>
      smoothstep(Math.floor(vertex / sides) / (rows.length - 1), 0.39, 0.95)
    )
  }
}

const eyes = [
  [1.198, 1.159, 0.082],
  [1.198, 1.159, 0.199],
]

function face(m, sides) {
  bind(m.oval(nose, [0.015, 0.01, 0.021], 0x201d19, [0, 0, -1.12], 18), muzzle)
  for (const [i, eye] of eyes.entries()) {
    const side = i ? 1 : -1
    const [x, y, z] = eye
    const rim = 8 + i * 2
    const angle = [0, side * 0.24, -0.6]
    bind(m.oval([x, y, z - side * 0.003], [0.026, 0.019, 0.008], 0x39392f, angle, 20), head)
    bind(m.oval(eye, [0.02, 0.014, 0.009], 0x211e18, angle, 20), rim)
    bind(
      m.oval([x + 0.003, y + 0.001, z + side * 0.008], [0.01, 0.01, 0.0035], 0x171a17, angle, 18),
      rim + 1
    )
    bind(
      m.oval([x + 0.001, y + 0.005, z + side * 0.01], [0.003, 0.003, 0.0015], 0x878979, angle, 14),
      rim + 1
    )

    const cheek = 0.147 + side * 0.028
    const line = [
      [1.248, 1.053, cheek - side * 0.005, 0.0017],
      [1.234, 1.059, cheek + side * 0.01, 0.0022],
      [1.219, 1.072, cheek + side * 0.008, 0.0012],
    ]
    const shade = color(0x211d19)
    bind(
      sweep(m, line, () => shade, 6),
      head,
      muzzle,
      (x) => smoothstep(x, 1.222, 1.25)
    )
    const whisker = color(0x665c4b)
    for (let j = 0; j < (m.world.cpu ? 2 : 3); j++) {
      bind(
        sweep(
          m,
          [
            [1.238 + 0.004 * j, 1.072 + 0.004 * j, cheek, 0.0014],
            [1.234 + 0.009 * j, 1.066 + 0.005 * j, cheek + side * 0.023, 0.0009],
            [1.219 + 0.016 * j, 1.064 + 0.008 * j, cheek + side * 0.046, 0.00025],
          ],
          () => whisker,
          Math.min(sides, 5)
        ),
        muzzle
      )
    }
  }
}

// Only the rigid roof of the beak supports the hare. Project the pads onto
// the bird's own triangles so their soles fit either level of detail.
function billRoof(bird, anchors) {
  const {
    index,
    attributes: { position },
  } = bird.geometry
  const low = anchors[0][0] - 0.14
  const high = anchors[2][0] + 0.09
  const triangle = new Triangle()
  const triangles = []
  for (let i = 0; i < index.count; i += 3) {
    triangle.a.fromBufferAttribute(position, index.getX(i))
    triangle.b.fromBufferAttribute(position, index.getX(i + 1))
    triangle.c.fromBufferAttribute(position, index.getX(i + 2))
    const { a, b, c } = triangle
    if (Math.min(a.x, b.x, c.x) > high || Math.max(a.x, b.x, c.x) < low) continue
    if (Math.max(a.y, b.y, c.y) < 0.87 || Math.min(a.z, b.z, c.z) > 0.25) continue
    triangles.push(triangle.clone())
  }
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  const point = new Vector3()
  return (x, z) => {
    let top = 0
    ray.origin.set(x, 1.7, z)
    for (const { a, b, c } of triangles) {
      if (ray.intersectTriangle(a, b, c, false, point)) top = Math.max(top, point.y)
    }
    return top
  }
}

function paws(m, anchors, top, detail, sides) {
  const supports = []
  for (const side of [-1, 1]) {
    const near = side === 1
    const hip = [0.854, 1.382, 0.092 + side * 0.092]
    const knee = [0.926 + (near ? 0.006 : -0.016), 1.291, 0.085 + side * 0.107]
    const x = anchors[0][0] + (near ? 0.013 : -0.025)
    const z = anchors[0][2] + side * (near ? 0.046 : 0.042)
    const heel = [x - 0.042, top(x - 0.042, z) + 0.056, z]
    const haunch = sweep(
      m,
      stations(
        [
          [...hip, 0.059, 0.064],
          [0.904, 1.374, hip[2] + side * 0.02, 0.086, 0.072],
          [...knee, 0.066, 0.055],
          [0.86, 1.292, z + side * 0.027, 0.042, 0.034],
          [...heel, 0.031, 0.025],
          [heel[0] + 0.004, heel[1] - 0.012, heel[2], 0.027, 0.021],
        ],
        detail
      ),
      fur(0.036),
      sides
    )
    join(haunch, hip, [0.113, 0.115, 0.1], 0.49)
    bind(haunch, 0)
    sole('hind', x, z, 0.063, 0.03, 0.015, 12 + Number(near))

    const perch = near ? anchors[2] : anchors[1]
    const toeX = perch[0] + (near ? -0.029 : 0.05)
    const toeZ = perch[2] + side * 0.035
    const wrist = [toeX - 0.044, top(toeX - 0.044, toeZ) + 0.04, toeZ]
    const shoulder = [1.05 + (near ? 0.026 : -0.014), 1.303, 0.115 + side * 0.063]
    const endX = wrist[0] + 0.027
    const leg = sweep(
      m,
      stations(
        [
          [...shoulder, 0.047, 0.039],
          [shoulder[0] - 0.029, 1.229 + (near ? -0.018 : 0.026), wrist[2] + side * 0.035, 0.027, 0.025],
          [...wrist, 0.018, 0.017],
          [endX, top(endX, toeZ) + 0.032, toeZ, 0.011, 0.012],
        ],
        detail
      ),
      fur(),
      sides
    )
    join(leg, shoulder, [0.058, 0.081, 0.062], 0.54)
    bind(leg, 0)
    sole('front', toeX, toeZ, 0.049, 0.02, 0.01, 14 + Number(near))

    function sole(limb, x, z, length, radius, height, bone) {
      supports.push({
        name: (near ? 'near ' : 'far ') + limb + ' paw',
        point: [x, top(x, z), z],
        bone,
      })
      pad(x - 0.014, z, length, radius, height)
      for (let digit = 0; digit < 4; digit++) {
        const outer = (digit - 1.5) / 1.5
        const tip = x + 0.023 - 0.007 * Math.abs(outer)
        const spread = z + radius * 0.69 * outer
        pad(tip, spread, length * 0.4, radius * 0.27, height * 0.49, true)
      }

      function pad(x, z, length, width, h, digit = false) {
        const rows = m.world.cpu ? 7 : 13
        const facets = m.world.cpu ? 8 : 14
        const dye = fur(digit ? -0.015 : 0.013)
        const claw = color(0x302d25)
        const g = rings(
          m,
          rows,
          facets,
          (j, angle) => {
            const t = j / (rows - 1)
            const span = Math.max(0.02, Math.sin(Math.PI * t) ** 0.42)
            const px = x + (t - 0.5) * 2 * length
            const pz = z + width * span * Math.sin(angle)
            const round = 1 - smoothstep(t, 0, 0.24) + smoothstep(t, 0.83, 1)
            return [px, top(px, pz) + 0.0016 + 0.008 * round + h * span * (1 + Math.cos(angle)), pz]
          },
          (x, y, z, i) => {
            const shade = dye(x, y, z)
            return digit ? shade.lerp(claw, smoothstep(i / (facets * rows), 0.63, 0.95)) : shade
          }
        )
        bind(g, bone)
      }
    }
  }
  return supports
}

export function westHare(w, bird) {
  const u = 558.8,
    v = 394
  const m = new Model(w, u, v, 'Западная граница Круга · заяц на клюве')
  const anchors = bird.userData.perches.bill
  const top = billRoof(bird, anchors)
  const detail = w.cpu ? 3 : 5
  const sides = w.cpu ? 16 : 32
  torso(m, detail, sides)
  earShelves(m, detail, sides)
  face(m, sides)
  const supports = paws(m, anchors, top, detail, sides)
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  o.material = w.coat
  bird.add(o)
  const a = attach(w, o, pose, {
    u,
    v,
    supports,
    carrier: true,
    key: 'bill-hare',
    beast: {
      kind: 'rabbit',
      reach: nose[0],
      eye: eyes[0][1],
      voice,
      voiceCue: cue,
      voicePoint: nose,
      voiceJoint: muzzle,
    },
  })
  o.actor = a
  const visitor = new Vector3()
  const centre = new Vector3(...neck)

  function pose(actor, time, eyePosition) {
    const { b } = actor
    const phase = euclideanModulo(time, cue[0])
    const breath = Math.sin((TAU * 5 * phase) / cue[0])
    const soundTime = cueOffset(time, cue) * voice[4] * cueSpeed(actor.id, cueCycle(time, ...cue))
    const sniff = pulse(soundTime, 0, 0.18, 0.31, 0.65) + 0.72 * pulse(soundTime, 0.76, 0.91, 1.05, 1.48)
    const blink = Math.max(
      pulse(phase, 2.36, 2.44, 2.49, 2.59),
      pulse(phase, 7.12, 7.18, 7.23, 7.35),
      pulse(phase, 11.31, 11.4, 11.46, 11.57),
      pulse(phase, 14.14, 14.22, 14.27, 14.39)
    )
    const twitch = pulse(phase, 3.54, 3.64, 3.7, 4.08) - 0.77 * pulse(phase, 10.52, 10.67, 10.76, 11.06)
    const since = time - (actor.noticedAt ?? -20)
    const stay = pulse(phase, 0, 0.43, cue[0] - 0.42, cue[0])
    const glance = stay * pulse(since, 0, 0.22, 0.88, 1.53)
    const turn = stay * pulse(since, 0.15, 0.43, 0.93, 1.47)
    if (eyePosition && glance) o.worldToLocal(visitor.copy(eyePosition)).sub(centre)
    const side = clamp(Math.atan2(visitor.z, Math.max(0.25, visitor.x)), -0.92, 0.92)
    const lift = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.18, 0.86)

    pivot(b[ribs], b[0], [0.98, 1.23, 0.103], 0, 0, 0.015 * breath, 0.0015 * breath, 0.005 * breath)
    pivot(
      b[head],
      b[0],
      neck,
      0.055 * side * turn,
      -0.29 * side * turn,
      0.009 * breath - 0.027 * sniff + (0.14 + 0.12 * lift) * turn
    )
    pivot(b[muzzle], b[head], nose, 0, 0, -0.043 * sniff, 0.002 * sniff, 0.004 * sniff)
    for (const [i, blade] of ears.entries()) {
      const side = i ? 1 : -1
      const joint = 4 + 2 * i
      const flick = side * twitch * (i ? 0.14 : 0.1)
      pivot(
        b[joint],
        b[head],
        blade[0],
        side * 0.02 * breath + 0.07 * turn,
        0.14 * side * turn,
        flick - (i ? 0.048 : 0.082) * sniff
      )
      pivot(b[joint + 1], b[joint], blade[2], 0.08 * twitch, 0, 1.15 * flick + 0.024 * breath)

      const eye = eyes[i]
      const lid = 8 + 2 * i
      const close = 0.91 * blink * (i ? 1 : 0.97)
      b[lid]
        .makeScale(1, 1 - close, 1)
        .setPosition(0, (eye[1] - 0.001) * close, 0)
        .premultiply(b[head])
      pivot(b[lid + 1], b[lid], eye, 0, 0, 0, 0.005 * glance, (0.0014 + 0.004 * lift) * glance)
    }
  }
  pose(a, 0)
  return o
}
