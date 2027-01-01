import * as T from 'three'
import { Studio, point, rind } from './studio.js'
import { sheet, perch } from './register.js'
import { clamp } from '../paint.js'
import { palm, limb, modelTorso, refineTorso, groupedTorso, skinWash } from './anatomy.js'
import { drift, pulse, random } from '../world/rig.js'

const ochre = 0xbc8e64,
  cream = 0xe1cba2,
  slate = 0x3f403a,
  grey = 0x95978a
import { portrait } from './portraits.js'
export { portrait }
// These sitters were sculpted directly in the perspective of the plate.
// Keep their footholds and the painted contact between two hands intact.
const partners = [
  [475, 557],
  [727, 802],
  [1380, 1459],
  [1181, 1303],
  [322, 396],
  [589, 635],
]
function articulate(w, s, parts, anchor, phase, support) {
  const trunk = s.finish(anchor)
  const head = parts.find((p) => p.head)
  const id = head?.x ?? anchor[0]
  const pair = partners.find((p) => p.includes(id))
  const leader = pair?.[0] ?? id
  const delay = id === leader ? 0 : 0.64
  const turn = pair ? Math.sign((pair[0] + pair[1]) / 2 - id) : 0
  const period = 8.21 + random(leader, 11) * 4.29
  for (const part of parts) {
    part.object.position.sub(trunk.position)
    trunk.add(part.object)
  }
  // Finish assembling the portrait in drawing space before changing frames.
  if (support) support.attach(trunk)
  const hushed = head?.actor.hushed
  if (hushed) head.object.rotation.x = 0.33
  const target = new T.Vector3()
  let noticed = -50
  w.animate.push((t, eye) => {
    const k = (t + random(leader, 27) * period - delay + period) % period
    const engaged = pulse(k, 0.13, 0.88, 2.76, 3.57)
    const nod = pulse(k, 0.87, 1.27, 1.42, 1.97)
    trunk.scale.y = 1 + 0.006 * Math.sin((1.31 + 0.38 * random(id, 1)) * t + phase)
    // Keep the seated weight over the support as the bird rolls.
    const balance = support ? (hushed ? 0.09 : 0.07) : 1
    trunk.rotation.y = balance * (0.033 * drift(t, id, 8, 4.17) + 0.034 * turn * engaged)
    trunk.rotation.z = balance * 0.012 * drift(t, id, 4, 5.38)
    for (const part of parts) {
      const o = part.object
      if (!part.head) {
        const motion = drift(t, part.x, 9, 3.15)
        o.rotation.set(
          0.11 * motion - 0.12 * nod,
          0.159 * drift(t, part.x, 7, 2.92),
          0.126 * motion + 0.14 * engaged
        )
        if (id === 475 && part.x === 548) {
          // The raised palm rests against the other rider's shoulder.
          o.rotation.x *= 0.26
          o.rotation.y *= 0.26
          o.rotation.z *= 0.26
        }
        if (hushed) {
          o.rotation.x *= 0.055
          o.rotation.y *= 0.0375
          o.rotation.z *= 0.0425
        }
        continue
      }
      let yaw = 0.245 * drift(t, id, 26, 3.16, 0.23) + turn * 0.174 * engaged
      let pitch = 0.121 * drift(t, id, 23, 2.62) + 0.151 * nod
      const actor = part.actor
      actor.reaction = actor.lookX = actor.lookY = 0
      actor.engaged = engaged
      if (eye && (t - noticed < 2.6 || (t - noticed > 16 && t > (w.nextCoveLook ?? 0.86)))) {
        trunk.worldToLocal(target.copy(eye)).sub(o.position)
        // Measure from the painted profile. Crossing the trunk's rear axis
        // must not send a following head to the opposite neck limit.
        const bearing = Math.atan2(target.x, target.z) - part.yaw
        const angle = Math.atan2(Math.sin(bearing), Math.cos(bearing))
        const radius = Math.hypot(target.x, target.z)
        if (
          t - noticed > 16 &&
          Math.abs(angle) < 0.94 &&
          target.length() < 2.84 &&
          target.length() > 0.29
        ) {
          noticed = t
          w.nextCoveLook = t + 5.43 + random(id, 2) * 2.74
        }
        // Release the gaze before the visitor passes behind or overhead.
        const visible =
          (1 - T.MathUtils.smootherstep(Math.abs(angle), 1.04, 2.17)) *
          T.MathUtils.smootherstep(radius, 0.06, 0.29)
        const look = visible * pulse(t - noticed, 0.082, 0.53, 1.573, 2.56)
        const follow = visible * pulse(t - noticed, 0.23, 0.73, 1.71, 2.6)
        const elevation = Math.atan2(target.y, radius)
        actor.reaction = look
        actor.lookX = look * clamp((angle - yaw) * 2.2, -0.93, 0.93)
        actor.lookY = look * clamp(elevation * 2, -0.94, 0.94)
        yaw += (clamp(angle, -0.53, 0.53) - yaw) * follow
        pitch += (clamp(-elevation, -0.31, 0.34) - pitch) * follow
      }
      const tilt = 0.088 * drift(t, id, 55, 3.21) + turn * 0.059 * engaged
      // The listener's temples stay between the palms, even during a glance.
      if (hushed) o.rotation.set(0.33 + 0.04 * pitch, 0.045 * yaw, 0.055 * tilt, 'YXZ')
      else o.rotation.set(pitch, yaw, tilt, 'YXZ')
    }
  })
}
export function pose(w, name, d, skin = ochre) {
  const s = new Studio(w, name)
  const parts = [],
    joints = [],
    skinParts = new Set()
  const tint = (u, v, z) => [skin, 0.51 * clamp(0.83 + (d - z) * 4.6)]
  function path(points, tone = tint, n = 9) {
    limb(s, points, d, tone, n)
    if (n > 6 && points[0][2] >= 9) skinParts.add(s.shapes.at(-1))
    joints.push(points[0], points.find((p) => p[4] === 'wrist') ?? points.at(-1))
  }
  let body
  function torso(rows) {
    s.loft(
      'v',
      rows.map(([y, x1, x2, r, z = 0]) => [y, x1, x2, d + z, r]),
      (u, v, z) => [skin, clamp(0.34 + (d - z) * 3.7, 0, 0.64)],
      40
    )
    body = refineTorso(s.shapes.pop())
    s.shapes.push(body)
    skinParts.add(body)
  }
  function face(x, y, w, h, hair, angle = 0, off = 0, neckBase) {
    const anchor = [x + 0.44 * h * Math.sin(angle), y + 0.637 * h, d + off]
    const { mesh, yaw, actor } = portrait(s, x, y, d + off, w, h, hair, angle, skin, anchor)
    parts.push({ head: true, x, yaw, actor, object: mesh })
    const drop = h * 0.9
    const neckX = (step) =>
      neckBase ? T.MathUtils.lerp(x, neckBase[0], step / 0.67) : x + drop * Math.sin(angle) * step
    s.hose(
      [
        [x, y + h * 0.53, d + off],
        [neckX(0.48), y + drop * 0.97, d + off * 0.75],
        [neckX(0.67), neckBase?.[1] ?? y + drop * 1.28, d + off * 0.52],
      ],
      [w * 0.42, w * 0.49, w * 0.54],
      tint,
      16
    )
    // Two ribbons of light pass obliquely down from behind the jaw
    // to the clavicles. The notch remains between them as the head turns.
    const neck = s.shapes.at(-1)
    skinParts.add(neck)
    const { position, dye, normal } = neck.attributes
    const axis = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).applyAxisAngle(
      new T.Vector3(1, 0, 0),
      perch.pitch
    )
    const n = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const t = clamp((y + 1.155 * h - (1 - neck.attributes.uv.getY(i)) * sheet[1]) / (0.625 * h))
      const u = Math.abs(n.fromBufferAttribute(normal, i).dot(axis))
      const tendon = Math.exp(-(((u - 0.22 - 0.49 * t) / 0.181) ** 2))
      const shadow = Math.exp(-(((u - 0.55 - 0.34 * t) / 0.212) ** 2))
      const lift = 1 + 0.093 * tendon - 0.12 * shadow - 0.126 * t * t
      dye.setXYZ(i, dye.getX(i) * lift, dye.getY(i) * lift, dye.getZ(i) * lift)
    }
  }
  function hand(x, y, tx, ty, off = -0.158, scale = 1, open = 0) {
    // Many hands were traced separately from the wrist. The closest
    // forearm station in the drawing is the pivot, also in depth.
    const dist = ([u, v, , z = 0]) => Math.hypot(u - x, v - y, (z - off) * 57)
    const wrist = joints.reduce((best, q) => (!best || dist(q) < dist(best) ? q : best), null)
    const [u, v, r, z] = wrist && dist(wrist) < 29 ? wrist : [x, y, 6 * scale, off]
    const depth = d + (z ?? 0)
    const object = palm(s, u, v, tx, ty, depth, scale, open, skin)
    const radius = Math.max(5 * scale, r * 0.97)
    s.egg(u, v, depth, radius, radius, radius * 0.94, [skin, 0.26], 0, 14)
    skinParts.add(s.shapes.at(-1))
    parts.push({ x, object })
  }
  function finish(anchor, phase = 0, support) {
    if (body) modelTorso(body, parts.find((p) => p.head)?.x)
    for (const g of s.shapes) if (skinParts.has(g)) skinWash(g)
    articulate(w, s, parts, [anchor[0], anchor[1], d], phase, support)
  }
  return { s, path, face, hand, torso, finish }
}

function inTheCrown(w) {
  let f = pose(w, 'Руки над хохолком', 9.84, grey)
  f.torso([
    [76, 382, 404, 8],
    [98, 348, 405, 27],
    [130, 318, 393, 32],
    [219, 293, 361, 27],
    [262, 313, 321, 2],
  ])
  f.path([
    [339, 121, 16],
    [296, 93, 10],
    [263, 70, 11],
    [230, 48, 6],
  ])
  f.path([
    [382, 116, 15],
    [450, 101, 11],
    [481, 93, 9],
    [529, 77, 6],
  ])
  f.hand(231, 47, 215, 39, 0, 1.15, 2.36)
  f.hand(528, 77, 548, 72, 0, 1.11, 2.17)
  f.face(396, 82, 28, 31, 0x292a20, -0.47)
  f.finish([330, 238], 0.9)
  f = pose(w, 'Слушатель в веере удода', 9.04)
  f.torso([
    [135, 318, 353, 18],
    [149, 307, 380, 30],
    [183, 309, 391, 36],
    [256, 327, 379, 28],
    [284, 333, 387, 24, 0.14],
    [308, 342, 376, 14, 0.32],
    [322, 354, 359, 2, 0.36],
  ])
  f.path([
    [320, 158, 18],
    [279, 221, 13, -0.09],
    [274, 220, 10, -0.111],
    [282, 173, 10, -0.18],
    [288, 146, 7, -0.2],
  ])
  f.path([
    [366, 151, 18],
    [401, 143, 13],
    [438, 147, 11],
    [455, 172, 11, -0.1],
    [471, 205, 7, -0.14],
  ])
  f.hand(288, 145, 285, 121, -0.18, 0.85, 0.37)
  f.hand(469, 202, 484, 222, -0.14, 1.04, 1.62)
  f.face(322, 130, 34, 42, 0x46321f, 0.32, -0.109)
  for (const j of [-1, 1]) {
    f.path(
      [
        [350 + j * 16, 259, 21, 0.057],
        [356 + j * 27, 285, 23, 0.21],
        [351 + j * 42, 263, 17, 0.369, 'knee'],
        [351 + j * 34, 323, 14, 0.51],
        [331 + j * 26, 356, 7, 0.57, 'ankle'],
        [345 + j * 15, 374, 3, 0.55],
      ],
      [0x986639, 0.38]
    )
  }
  f.finish([352, 289], 2.3)
}

function glass(w, s, x, y, d, r, tip, h) {
  const t = new Studio(w, 'Сосуд · тонкое стекло')
  const rows = [
    [y - h, x + tip - 0.5, x + tip + 0.5, d, 0.41],
    [y - h * 0.47, x - r * 0.51, x + r * 1.03, d, 0.6 * r],
    [y, x - r, x + r, d, r],
    [y + r * 0.6, x - r * 0.75, x + r * 0.85, d, r * 0.81],
    [y + r, x - 0.5, x + 0.5, d, 1],
  ]
  t.loft('v', rows, cream, 26)
  glaze(t.finish())
  s.egg(x + tip, y - h, d, 6, 7, 5, cream)
}
export function glaze(m, globe = false) {
  m.material = new T.ShaderMaterial({
    uniforms: { sun: m.material.uniforms.sun },
    defines: globe ? { THIN_GLOBE: 1 } : {},
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 vn,dir;
      void main(){vec4 wp=modelMatrix*vec4(position,1.);vn=mat3(modelMatrix)*normal;
      dir=cameraPosition-wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `varying vec3 vn,dir;uniform vec3 sun;
      void main(){vec3 n=normalize(vn),v=normalize(dir);
      float fres=1.-abs(dot(n,v));float light=pow(max(0.,dot(reflect(-v,n),sun)),65.);
      #ifdef THIN_GLOBE
        // A grazing ray crosses both sides from outside but only the far
        // wall from inside. Keep the transmitted faces legible in both cases.
        float rim=pow(fres,3.);
        float film=.012+.34*rim+.61*light;
        vec3 tint=mix(vec3(.62,.74,.71),vec3(.9,.88,.68),rim);
        gl_FragColor=vec4(tint+light,film*(gl_FrontFacing?1.:.68));
      #else
        gl_FragColor=vec4(vec3(.78,.89,.82)+light,.022+.43*fres*fres+light*.76);
      #endif
      }`,
  })
}
function riders(w) {
  const f = pose(w, 'Фигура под стеклянной каплей', 10.02, 0xd0ad7d)
  f.torso([
    [327, 539, 577, 21],
    [365, 502, 594, 41],
    [413, 470, 575, 41],
    [470, 453, 525, 37],
    [506, 473, 509, 25],
    [515, 482, 494, 4],
  ])
  f.face(589, 341, 34, 42, 0x6f5735, 0.25)
  f.path([
    [513, 372, 16],
    [521, 319, 13],
    [527, 260, 10],
    [516, 214, 9],
    [518, 176, 6],
  ])
  f.hand(519, 179, 521, 158, 0, 1.03, 1.5)
  f.path([
    [568, 395, 12],
    [552, 432, 10],
    [522, 457, 8],
    [497, 469, 4],
  ])
  f.path([
    [482, 464, 31],
    [485, 489, 26, -0.04],
    [507, 529, 20, -0.117],
    [523, 563, 16, -0.14, 'knee'],
    [497, 631, 14, -0.18],
    [484, 681, 8, -0.213, 'ankle'],
    [514, 702, 7, -0.225],
    [534, 708, 3, -0.225],
  ])
  glass(w, f.s, 595, 329, 10, 52, 85, 119)
  f.path(
    [
      [480, 468, 29, 0.12],
      [514, 538, 25, 0.35],
      [550, 609, 19, 0.52],
      [581, 631, 16, 0.63, 'knee'],
      [572, 687, 9, 0.8, 'ankle'],
      [598, 715, 6, 0.84],
      [610, 717, 2, 0.86],
    ],
    0xad8454
  )
  f.finish([496, 573], 3.12)
  const p = pose(w, 'Всадник в багряном лепестке', 9.66)
  p.torso([
    [527, 615, 660, 17],
    [575, 579, 666, 41],
    [619, 548, 636, 39],
    [667, 526, 617, 42],
    [689, 538, 621, 37],
    [706, 566, 583, 5],
  ])
  p.path([
    [650, 580, 15],
    [678, 621, 14, -0.1],
    [692, 642, 10, -0.11],
    [695, 689, 7, -0.16],
    [700, 717, 4, -0.14],
  ])
  p.path([
    [586, 670, 32, -0.09],
    [620, 678, 30, -0.13],
    [679, 707, 24, -0.188],
    [696, 722, 16, -0.18, 'knee'],
    [712, 785, 17, -0.25],
    [733, 843, 9, -0.3, 'ankle'],
    [754, 852, 11, -0.31],
    [781, 854, 3, -0.311],
  ])
  // The petal folds over the head. Join its tip back to the hidden face.
  p.face(635, 526, 31, 39, 0x3f3022, -0.39, -0.15)
  p.s.loft(
    'v',
    [
      [445, 601, 609, 9.28, 2],
      [459, 605, 631, 9.28, 9],
      [502, 591, 671, 9.26, 34],
      [542, 579, 684, 9.26, 43],
      [611, 537, 630, 9.26, 31],
      [658, 528, 549, 9.28, 7],
      [669, 521, 522, 9.28, 0.5],
    ],
    (u, v, z) => [0x843632, clamp(0.73 + (9.24 - z) * 3)]
  )
  p.path(
    [
      [617, 459, 7, -0.37],
      [604, 448, 4, -0.355],
      [595, 456, 3, -0.34],
      [599, 468, 1, -0.31],
    ],
    0x6c201b
  )
  p.path(
    [
      [647, 543, 4, -0.5],
      [672, 541, 3, -0.52],
      [694, 601, 0.7, -0.51],
    ],
    0xbec8ab
  )
  p.path([
    [565, 660, 36, 0.08],
    [601, 694, 30, 0.18],
    [636, 706, 22, 0.37],
    [675, 743, 14, 0.48, 'knee'],
    [687, 829, 8, 0.55, 'ankle'],
    [713, 845, 4, 0.56],
  ])
  p.s.egg(580, 686, 9.72, 44, 28, 38, [0xb98f61, 0.68])
  for (const g of p.s.shapes) {
    const { dye, uv } = g.attributes
    for (let i = 0; i < dye.count; i++) {
      const x = uv.getX(i) * 2250,
        y = (1 - uv.getY(i)) * 1800
      if (y > 646 && y < 730 && x < 614) dye.setW(i, dye.getW(i) * 0.18)
    }
  }
  p.finish([601, 689], 1.3)
}
function farRider(w) {
  const dark = pose(w, 'На спине селезня · дальняя фигура', 6.83, 0x293235)
  dark.torso([
    [718, 543, 569, 12, -0.035],
    [741, 536, 588, 29, -0.041],
    [758, 514, 601, 39, -0.025],
    [790, 509, 603, 46, 0.002],
    [815, 512, 601, 42, 0.016],
    [846, 522, 610, 37, 0.032],
    [872, 540, 622, 41, 0.074],
    [896, 542, 629, 43, 0.108],
    [909, 547, 622, 36, 0.137],
    [917, 556, 613, 25, 0.151],
    [923.5, 570, 592, 13, 0.162],
    [925.5, 577, 584, 3, 0.169],
  ])
  dark.face(557, 705, 40, 45, 0x181c1d, -0.13, -0.097)

  // The dark hair follows the nape down the back, clear of the hand at the neck.
  const hair = [0x171b1b, 0.26]
  dark.s.loft(
    'v',
    [
      [691, 569, 588, 6.81, 9],
      [719, 568, 596, 6.916, 24],
      [747, 575, 608, 6.982, 27],
      [776, 586, 616, 7.015, 27],
      [810, 598, 625, 7.039, 15],
      [836, 607, 632, 7.079, 8],
      [851, 617, 627, 7.089, 2],
    ],
    hair,
    16
  )
  for (const [index, tip] of [
    [-2, 826],
    [-1, 849],
    [0, 858],
    [1, 853],
    [2, 840],
  ]) {
    dark.s.hose(
      [
        [581 + index * 3, 710, 6.829 + index * 0.012],
        [585 + index * 5, 748, 6.917 + index * 0.016],
        [605 + index * 4, 798, 6.988 + index * 0.016],
        [623 + index * 4, tip, 7.066 + index * 0.017],
      ],
      [2, 5, 4.4, 0.45],
      [index % 2 ? 0x222829 : 0x1e2323, 0.19],
      7
    )
  }

  dark.path([
    [587, 766, 19, -0.087],
    [610, 790, 16, -0.089],
    [636, 819, 13, -0.079],
    [650, 851, 11, -0.068],
    [657, 881, 8.5, -0.047],
    [666, 901, 6.5, -0.009],
  ])
  dark.path([
    [525, 775, 15, 0.081],
    [505, 810, 12, 0.126],
    [505, 845, 11, 0.109],
    [524, 853, 10, 0.055],
    [547, 857, 8, -0.002],
    [566, 861, 6.4, -0.043],
  ])

  // The nearer thigh crosses the slope of the back; the other knee bends
  // more steeply down the far flank. The painting hides the ends of both feet.
  dark.path([
    [584, 894, 30, 0.194],
    [622, 886, 28, 0.283],
    [668, 893, 23, 0.391],
    [699, 908, 17, 0.481, 'knee'],
    [704, 929, 13, 0.519],
    [702, 958, 11, 0.574],
    [697, 983, 7, 0.588, 'ankle'],
    [699, 993, 8, 0.575],
    [710, 997, 4, 0.541],
  ])
  dark.path([
    [565, 896, 30, 0.13],
    [591, 897, 29, 0.113],
    [629, 909, 23, 0.086],
    [657, 933, 16, 0.054, 'knee'],
    [676, 961, 12, 0.012],
    [691, 980, 8.5, -0.015],
    [700, 989, 7, -0.026, 'ankle'],
    [710, 995, 8, -0.031],
    [724, 1001, 4.5, -0.035],
  ])
  dark.hand(666, 901, 688, 920, -0.009, 0.77, 0.53)
  dark.hand(566, 861, 595, 877, -0.043, 0.85, 1.18)
  dark.finish([580, 928], 1, w.perches.duck)
}

function nearRider(w) {
  const pale = pose(w, 'На спине селезня · ближняя фигура', 6.53, 0xd0b58b)
  pale.torso([
    [710, 459, 491, 19],
    [747, 432, 493, 25],
    [793, 409, 494, 38, 0.024],
    [853, 409, 478, 29, 0.066],
    [892, 405, 484, 43, 0.119],
    [919, 404, 486, 40, 0.158],
    [930, 413, 473, 28, 0.183],
    [w.cpu ? 935 : 934, 431, 455, 9, 0.206],
    [w.cpu ? 938 : 937, 443, 445, 1, 0.216],
  ])
  pale.face(475, 700, 38, 44, 0x2a2519, 0.251)
  // The inner thigh lies closer to the drake. The visible leg falls down
  // the near flank, with the heel and toes turned along the feathers.
  pale.path([
    [445, 909, 26, 0.164],
    [496, 897, 23, 0.154],
    [550, 881, 17, 0.125, 'knee'],
    [570, 903, 15, 0.125],
    [597, 937, 12, 0.04],
    [630, 976, 8, 0.032, 'ankle'],
    [649, 988, 9, 0.074],
    [667, 994, 2, 0.13],
  ])
  pale.path([
    [436, 909, 29, 0.122],
    [485, 904, 27, 0.111],
    [548, 890, 22, 0.05, 'knee'],
    [563, 909, 20, 0.024],
    [586, 946, 16, 0.022],
    [623, 989, 10, 0.039, 'ankle'],
    [640, 1002, 10, 0.071],
    [672, 1006, 3, 0.124],
  ])
  pale.path([
    [465, 773, 17, -0.084],
    [490, 808, 14, -0.116],
    [504, 831, 12, -0.096],
    [523, 811, 11, -0.031],
    [548, 765, 7, 0.083],
  ])
  pale.hand(548, 765, 580, 742, 0.083, 0.94, 0.91)
  pale.path([
    [464, 769, 15, 0.082],
    [492, 829, 15, 0.12],
    [510, 851, 10, 0.097, 'elbow'],
    [555, 862, 6, 0.063],
  ])
  pale.finish([444, 941], 0.15, w.perches.duck)
}
function hushed(w) {
  const f = pose(w, 'Слушатель на крыле щегла', 8.421, ochre)
  f.torso([
    [631, 907, 938, 14, -0.045],
    [648, 899, 968, 25, -0.021],
    [682, 902, 990, 38, 0.026],
    [707, 914, 987, 35, 0.075],
    [729, 920, 969, 29, 0.03],
    [748, 916, 959, 25, -0.034],
    [763, 919, 950, 21, -0.064],
    [774, 926, 943, 12, -0.037],
    [780, 933, 936, 2, -0.024],
  ])
  f.face(901, 631, 37, 44, 0x67462a, 0.17, -0.165)
  // The knees are staggered. The nearer shin stays clear of the flank
  // until the foot reaches the flight feathers.
  f.path([
    [937, 749, 24, -0.019],
    [899, 749, 22, 0.045],
    [863, 754, 18, 0.013, 'knee'],
    [849, 788, 15, -0.034],
    [838, 826, 13, -0.031],
    [831, 850, 10, -0.023],
    [827, 876, 7, -0.006, 'ankle'],
    [828, 889, 7, -0.004],
    [818, 892, 7, 0.011],
    [806, 897, 7, 0.038],
    [796, 900, 6, 0.081],
  ])
  f.path([
    [942, 751, 28, -0.047],
    [909, 750, 25, -0.065],
    [901, 752, 20, -0.111, 'knee'],
    [891, 779, 18, -0.125],
    [879, 817, 16, -0.132],
    [869, 859, 11, -0.105],
    [863, 892, 7, -0.063, 'ankle'],
    [857, 910, 9, -0.034],
    [845, 921, 7, 0.007],
  ])
  for (let i = 0; i < 5; i++) {
    f.s.hose(
      [
        [800 + i * 2.5, 895 + i * 2.1, 8.468 - i * 0.004],
        [790 + i * 2.6, 899 + i * 1.66, 8.508],
        [787 + i * 3.7, 902 + i * 1.25, 8.493 + i * 0.005],
      ],
      [2.6 - i * 0.16, 2.3 - i * 0.18, 1.45 - i * 0.13],
      [ochre, 0.63],
      7
    )
    skinWash(f.s.shapes.at(-1))
    f.s.hose(
      [
        [841 + i * 3.2, 917 - i * 0.85, 8.433],
        [837 + i * 3.33, 925 - i * 0.65, 8.437],
        [834 + i * 3.65, 932 - i * 1.15, 8.428 + i * 0.003],
      ],
      [2.9 - i * 0.26, 2.35 - i * 0.18, 1.5 - i * 0.15],
      [ochre, 0.63],
      7
    )
    skinWash(f.s.shapes.at(-1))
  }
  // The forearms rise at unequal angles, with folded fingers at the temples.
  f.path([
    [912, 669, 15, -0.017],
    [884, 709, 12, -0.034],
    [859, 744, 11, -0.066],
    [860, 729, 13, -0.127],
    [868, 707, 12, -0.161],
    [877.7, 673, 6.5, -0.248],
  ])
  f.path([
    [950, 660, 16, 0.011],
    [948, 698, 14, -0.099],
    [936, 740, 11, -0.161],
    [930, 734, 12, -0.225],
    [931, 703, 11, -0.265],
    [932.1, 666, 6.5, -0.364],
  ])
  f.hand(931, 666, 931.1, 637, -0.364, 0.91, 0.75)
  f.hand(876, 673, 871.05, 643, -0.248, 0.88, 0.52)
  f.finish([935, 755], 3, w.perches.finchWing)
}
function berryGroup(w) {
  for (const dir of [-1, 1]) {
    const f = pose(w, 'Под ягодой · тень', 9.19, slate)
    const x = dir < 0 ? 1181 : 1303
    f.face(x, 810, 29, 39, 0x171917, dir * 0.88, -0.082)
    f.path([
      [x - 26 * dir, 800, 11, -0.12],
      [x - 19 * dir, 790, 8, -0.154],
      [x - 25 * dir, 814, 9, -0.13],
    ])
    f.torso([
      [827, x - 8, x + 8, 7],
      [853, x - 29, x + 29, 25],
      [893, x - 43, x + 42, 29],
      [1009, x - 47, x + 57, 38],
    ])
    f.path(
      [
        [x - 24, 859, 12],
        [x - 43, 909, 11, 0, 'elbow'],
        [x - 36, 960, 7, 0, 'wrist'],
        [x - 28, 998, 3],
      ],
      [slate, 0.46]
    )
    f.path(
      [
        [x + 28, 860, 14],
        [x + 48, 890, 11, 0, 'elbow'],
        [x + 46, 931, 9, 0, 'wrist'],
        [x + 27, 991, 4],
      ],
      [slate, 0.43]
    )
    f.finish([x, 938], dir * 0.9)
  }
  const b = pose(w, 'Под ягодой · спина купальщика', 8.94, grey)
  b.torso([
    [842, 1202, 1226, 11],
    [861, 1176, 1241, 31],
    [886, 1158, 1243, 37],
    [939, 1161, 1218, 26],
    [968, 1150, 1218, 32],
    [1018, 1148, 1211, 27],
    [1040, 1163, 1207, 11],
  ])
  b.face(1233, 842, 24, 31, 0x606253, 0.58)
  b.path([
    [1175, 879, 16],
    [1156, 918, 12, 0, 'elbow'],
    [1149, 976, 6, 0, 'wrist'],
    [1118, 970, 4],
  ])
  b.path([
    [1234, 879, 15, -0.046],
    [1243, 916, 13, -0.079],
    [1238, 968, 10, -0.12, 'elbow'],
    [1191, 1013, 7, -0.11, 'wrist'],
    [1169, 1032, 3, -0.075],
  ])
  b.hand(1190, 1012, 1194, 1042, -0.16, 0.84, 1.11)
  b.finish([1188, 984], 2)
}
function pair(w) {
  const p = pose(w, 'В воде · золотые волосы', 8.38, cream)
  p.torso([
    [801, 1441, 1461, 10],
    [840, 1400, 1487, 39],
    [890, 1381, 1472, 42],
    [944, 1370, 1444, 33],
    [978, 1365, 1444, 37],
    [1016, 1383, 1444, 31],
    [1108, 1391, 1436, 24],
  ])
  p.face(1459, 795, 37, 43, 0xab7631, -0.23, 0.017)
  for (let j = 0; j < 6; j++) {
    const x = 1465 + j * 5
    p.path(
      [
        [x - 7, 756 + j * 4, 5],
        [x, 786, 11],
        [x + 2, 849, 10],
        [x - 2, 922, 8],
        [x - 18, 1010, 3],
        [x - 19, 1069, 1],
      ],
      (u, v, z) => [j % 2 ? 0xa3752a : 0x996627, 0.68],
      6
    )
  }
  p.path([
    [1463, 861, 16, -0.1],
    [1512, 892, 14, -0.18],
    [1541, 909, 11, -0.228, 'elbow'],
    [1559, 832, 7, -0.23],
  ])
  p.hand(1557, 834, 1584, 804, -0.216, 1.22, 0.72)
  // The hidden arm passes around the partner's shoulder blade.
  // Keep its elbow above the other arm, which encircles the waist.
  p.path([
    [1407, 847, 14, 0.074],
    [1390, 839, 13, 0.196],
    [1367, 838, 11, 0.291],
    [1334, 847, 10, 0.244],
    [1310, 859, 7, 0.184],
  ])
  p.hand(1310, 859, 1297, 876, 0.184, 0.87, 0.94)
  p.finish([1412, 1011], 1)
  const b = pose(w, 'В воде · объятие', 8.41, 0xdabe99)
  b.torso([
    [790, 1357, 1384, 12],
    [824, 1320, 1392, 28, -0.049],
    [865, 1292, 1393, 43, -0.12],
    [905, 1273, 1360, 37, -0.14],
    [937, 1252, 1336, 37, -0.18],
    [966, 1254, 1334, 41, -0.13],
    [1001, 1281, 1371, 27, -0.076],
    [1033, 1332, 1383, 26],
    [1078, 1354, 1381, 21],
  ])
  b.face(1380, 773, 39, 49, 0x704524, 0.19, -0.15)
  b.path([
    [1341, 828, 21, -0.139],
    [1407, 834, 18, -0.254],
    [1464, 853, 13, -0.287],
    [1509, 851, 13, -0.311],
    [1550, 854, 8, -0.358],
  ])
  b.hand(1535, 854, 1561, 861, -0.361, 0.992, 0.23)
  b.path([
    [1335, 856, 15, 0.013],
    [1342, 889, 13, 0.144],
    [1357, 924, 11, 0.298],
    [1396, 933, 10, 0.251],
    [1431, 935, 7, 0.193],
  ])
  b.hand(1431, 935, 1442, 954, 0.193, 0.93, 0.85)
  b.finish([1302, 989], 0.19)
}
function blueShell(w) {
  const f = pose(w, 'Синяя скорлупа', 10.05, ochre)
  rind(
    f.s,
    [1706, 951, 10.06],
    [122, 143, 116],
    0.68,
    [0.045, -0.84, -0.54],
    0x1d4e61,
    0x10202b,
    0x798584
  )
  // The shell hides the shoulders from the front. Continue both arms
  // down to a shared neck and rib cage for the view through the opening.
  f.torso([
    [877, 1706, 1725, 9, -0.478],
    [894, 1695, 1732, 14, -0.411],
    [913, 1672, 1754, 25, -0.335],
    [949, 1677, 1745, 29, -0.24],
    [988, 1681, 1743, 28, -0.17],
    [1024, 1688, 1737, 22, -0.13],
    [1038, 1702, 1721, 9, -0.11],
  ])
  f.face(1715, 863, 39, 38, 0x46311f, -0.33, -0.491)
  f.path([
    [1684, 913, 15, -0.339],
    [1673, 880, 13, -0.448],
    [1663, 822, 11, -0.51, 'elbow'],
    [1664, 798, 16, -0.522],
  ])
  f.path([
    [1740, 913, 15, -0.341],
    [1744, 879, 16, -0.44],
    [1765, 833, 11, -0.525, 'elbow'],
    [1762, 808, 14, -0.531],
  ])
  f.hand(1661, 817, 1655, 791, -0.519, 1.27, 2.97)
  f.hand(1762, 822, 1778, 796, -0.562, 1.23, 2.82)
  f.finish([1712, 943], 1)
}
function watchers(w) {
  const listener = pose(w, 'Тень за крылом удода', 10.17, 0x3a3021)
  // The ear turns towards the bird while the shoulder slopes away.
  // Return the nape into the clavicle instead of extending the face tilt.
  listener.face(418, 509, 22, 27, 0x24211b, 0.71, 0, [391, 543])
  listener.torso([
    [517, 386, 412, 11],
    [543, 335, 416, 35],
    [578, 324, 388, 27],
    [625, 301, 377, 39],
    [663, 328, 359, 19],
  ])
  listener.path([
    [381, 543, 13, -0.085],
    [361, 592, 10, -0.191, 'elbow'],
    [369, 642, 6, -0.158, 'wrist'],
    [383, 658, 6, -0.151],
    [388, 670, 1, -0.149],
  ])
  listener.path([
    [334, 630, 19],
    [329, 707, 16],
    [370, 727, 11, 0, 'knee'],
    [377, 818, 9, 0, 'ankle'],
    [391, 850, 3],
  ])
  // The far arm and leg disappear behind the wing on the panel.
  // Fold them back in depth, leaving the painted near knee in place.
  listener.path([
    [358, 546, 13, 0.108],
    [316, 580, 11, 0.225, 'elbow'],
    [328, 632, 6, 0.278, 'wrist'],
    [339, 645, 6, 0.283],
    [345, 656, 1, 0.29],
  ])
  listener.path([
    [350, 627, 17, 0.081],
    [357, 692, 16, 0.187],
    [388, 718, 11, 0.237, 'knee'],
    [358, 799, 8, 0.291, 'ankle'],
    [381, 817, 6, 0.309],
    [392, 819, 2, 0.31],
  ])
  // The narrow sliver on the panel is bordered by yellow wing and green
  // leaves. Behind the wing it is the earth pigment of the figure that shows.
  for (const g of listener.s.shapes) {
    const dye = g.attributes.dye
    for (let i = 0; i < dye.count; i++) dye.setW(i, dye.getW(i) * 0.17)
  }
  listener.finish([334, 641])
  const group = new Studio(w, 'Лица в тени птиц')
  for (const [x, y, d, r] of [
    [98, 423, 10.74, 26],
    [164, 460, 10.61, 25],
    [155, 412, 10.89, 30],
    [44, 718, 9.08, 34],
    [112, 684, 9.04, 24],
    [81, 661, 9.24, 22],
    [39, 654, 9.3, 25],

    [347, 928, 7.58, 33],
  ]) {
    const { yaw } = portrait(group, x, y, d, r, r * 1.13, 0x1a1711, 0.31, 0x493f31)
    const tint = (u, v, depth) => [
      0x443c30,
      0.72 * clamp(0.49 + (d - depth) * 4) * clamp((y + r * 3.1 - v) / r),
    ]
    const rows = [
      [0.54, 0, 0.37, 0.39],
      [1.04, -0.09, 0.49, 0.5],
      [1.36, -0.19, 1, 0.71],
      [1.8, -0.27, 1.15, 0.85],
      [2.26, -0.29, 1.09, 0.88],
      [3.52, -0.39, 0.87, 0.74],
      [4.42, -0.5, 1.15, 0.91],
      [5.22, -0.44, 1, 0.73],
    ]
    group.loft(
      'v',
      rows.map(([t, dx, rw, rh]) => [y + t * r, x + (dx - rw) * r, x + (dx + rw) * r, d, rh * r]),
      tint,
      24
    )
    groupedTorso(group, x, [y + 2.11 * r, y + 3.51 * r, y + 4.46 * r, yaw * 0.57, yaw * 0.28])
    const armsAndLegs = (nodes, radii, leg = false) => {
      const labels = leg ? { 2: 'knee', 4: 'ankle' } : { 2: 'elbow', 3: 'wrist' }
      limb(
        group,
        nodes.map(([u, v, z], i) => [u, v, r * radii[i], z - d, labels[i]]),
        d,
        tint,
        10
      )
      skinWash(group.shapes.at(-1))
    }
    for (const j of [-1, 1]) {
      const leaning = x === 347 || x === 112
      const at = (v, u, depth) => [x + (u * j - 0.32) * r, y + v * r, d - (depth * r * d) / 1660]
      const elbow = leaning ? at(2.57, 1.53, 0.48) : at(2.93, 1.28, 0.13)
      const wrist = leaning ? at(1.49, 1.52, 1.38) : at(4.14, 0.85, 0.75)
      const palm = leaning ? at(1.29, 1.37, 1.65) : at(4.48, 0.68, 0.78)
      armsAndLegs(
        [at(1.57, 0.93, 0), at(1.88, 1.13, 0.06), elbow, wrist, palm],
        [0.41, 0.46, 0.31, 0.18, 0.105]
      )
      // Waterline silhouettes have the hand half closed, with the thumb
      // set across the palm. Keep them joined to the same rigid group.
      const end = leaning ? at(1.015, 1.24, 1.84) : at(4.82, 0.63, 0.91)
      const knuckle = leaning ? at(1.08, 1.26, 1.81) : at(4.72, 0.66, 0.89)
      skinWash(group.egg(...palm, 0.19 * r, 0.265 * r, 0.13 * r, tint, -j * 0.34, 12))
      for (let k = -1.5; k <= 1.5; k++) {
        const offset = k * r * 0.082
        const tip = [end[0] + offset, end[1] + 0.048 * k * k * r, end[2] + offset * d * 0.00012]
        const pad = [knuckle[0] + offset, knuckle[1], knuckle[2]]
        skinWash(
          group.hose(
            [[palm[0] + offset, palm[1], palm[2]], pad, tip],
            [0.052 * r, 0.044 * r, 0.021 * r],
            tint,
            6
          )
        )
      }
      const thumb = leaning ? at(1.21, 1.19, 1.71) : at(4.57, 0.47, 0.82)
      skinWash(group.hose([palm, thumb], [r * 0.088, r * 0.042], tint, 7))
      if (y + 5 * r < 487 + 4910 / d) {
        armsAndLegs(
          [
            at(4.57, 0.53, 0),
            at(5.57, 0.53, 0.09),
            at(7.03, 0.49, 0.35),
            at(7.66, 0.52, 0.24),
            at(9.23, 0.65, -0.12),
            at(10.21, 0.59, 0),
          ],
          [0.56, 0.59, 0.38, 0.43, 0.22, 0.16],
          true
        )
      }
    }
  }
  group.finish()
}
export function figures(w) {
  inTheCrown(w)
  riders(w)
  farRider(w)
  nearRider(w)
  hushed(w)
  berryGroup(w)
  pair(w)
  blueShell(w)
  watchers(w)
  for (const [x, y, d, r] of [
    [57, 750, 9.17, 0.38],
    [1347, 941, 8.4, 0.3],
    [1186, 882, 8.99, 0.31],
    [1732, 911, 10, 0.71],
    [923, 819, 8.44, 0.27],
    [486, 802, 6.55, 0.25],
  ]) {
    const p = point(x, y, d)
    w.block(p.x, p.z, r)
  }
}
