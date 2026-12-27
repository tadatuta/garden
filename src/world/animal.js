import { paleBoar } from './paleBoar.js'
import { woodDog } from './woodDog.js'
import { huntingCat } from './huntingCat.js'
import { marshDog } from './marshDog.js'
import { shadowCat } from './shadowCat.js'
import { orchardDog } from './orchardDog.js'
import { hillBoar } from './hillBoar.js'
import { hillStag } from './hillStag.js'
import { reedStag } from './reedStag.js'
import { bayHorse } from './bayHorse.js'
import { darkStag } from './darkStag.js'
import { animateModel, animalMotion } from './wildlife.js'
import { bankMotion, flutedHorn, paleCoat, silverMane } from './unicorn.js'
import { assign, bind, chain } from './rig.js'
import { brown, ink, ivory, cream, gold } from './art.js'
import { skinCage } from './anatomy.js'
import { sweep, tone, rings, placeParts, surfaceSampler } from './sculpt.js'
import { clamp, color, TAU } from '../paint.js'

// Coordinates refer to the painting. Only these individuals receive
// the extra sculpting pass. Mounted animals share their original rig.
const portraits = new Map([
  ['boar/382/550', paleBoar],
  ['dog/78/345', woodDog],
  ['cat/59/865', huntingCat],
  ['dog/178/935', marshDog],
  ['cat/339/263', shadowCat],
  ['dog/274/373', orchardDog],
  ['boar/392/278', hillBoar],
  ['stag/318/246', hillStag],
  ['horse/101/385', bayHorse],
  ['stag/54/362', darkStag],
  ['stag/104/415', reedStag],
])

// Profiles run from the rump to the withers. Keep a different ribcage,
// pelvis, muzzle and stance for each family even at the middle LOD.
export function animal(m, kind, c, finish) {
  const atWater = kind === 'unicorn' && m.u === 81 && m.v === 382
  const pig = kind === 'boar',
    small = kind === 'dog' || kind === 'cat',
    cat = kind === 'cat',
    stag = kind === 'stag',
    goat = kind === 'goat',
    equine = kind === 'horse' || kind === 'ass' || kind === 'unicorn',
    h = pig ? 1 : small ? 0.765 : 1.29
  const reach = pig ? 1.012 : small ? 1.097 : equine ? 1.138 : 1.045
  const eye = h + (small ? 0.371 : pig ? 0.163 : stag ? 0.973 : 0.866)
  const feet = [-1, 1].flatMap((d, side) =>
    [false, true].map((hind, leg) => ({
      i: 12 + 3 * (2 * side + leg),
      d,
      hind,
      x: hind ? -0.696 : 0.669,
      z: d * 0.262,
    }))
  )
  const beast = { h, reach, eye, kind, feet }
  const portrait = portraits.get([kind, m.u, m.v].join('/'))
  // Neither of these bodies shares the stock quadruped surface.
  if (portrait === paleBoar || portrait === shadowCat)
    return animateModel(m, portrait(m, beast), { beast })
  const coat = color(c),
    light = color(ivory),
    umber = color(0x402817)
  const shade = (x, y, z) => {
    const t = clamp((y - h) * 1.8 + 0.48),
      offset = Math.sin(x * 31 + y * 14 + Math.sin(z * 19)) * Math.sin(y * 31 - z * 14)
    const fleck = stag ? clamp(offset * 2.6 - 0.92) * 0.57 * clamp(t * 2) : 0.023 * offset
    return coat
      .clone()
      .lerp(light, (1 - t) ** 2 * (stag ? 0.44 : small ? 0.14 : 0.093) + fleck)
      .lerp(umber, 0.21 * t * t)
      .multiplyScalar(0.987 + 0.065 * Math.cos(x * 8))
  }
  const horseWidth = atWater ? 0.864 : 1
  const barrel = cat ? 0.625 : small ? 0.69 : pig ? 1.02 : stag ? 0.849 : goat ? 0.928 : horseWidth
  const flanks = [
    [-1.113, 0, 0.04, 0.053],
    [-1.068, 0.017, 0.203, 0.235],
    [-0.926, 0.041, 0.356, 0.409],
    [-0.734, 0.057, 0.407, 0.49],
    [-0.566, 0.073, 0.414, 0.458],
    [-0.349, 0.069, 0.362, 0.388],
    [-0.11, 0.014, 0.373, 0.415],
    [0.147, -0.012, 0.418, 0.502],
    [0.406, 0.016, 0.401, 0.534],
    [0.559, 0.033, 0.392, 0.522],
  ].map(([x, y, r, w]) => [x, h + y, 0, r * barrel, w * barrel])
  // Carry the withers into the neck with no seam on the brisket.
  const long = !small && !pig
  const body = sweep(
    m,
    [
      ...flanks,
      [0.672, h + 0.079, 0, 0.381 * barrel, 0.489 * barrel],
      [0.758, h + (long ? 0.149 : 0.098), 0, 0.355 * barrel, (long ? 0.452 : 0.396) * barrel],
      [0.818, h + (eye - h) * 0.31, 0, 0.327 * barrel, (long ? 0.392 : 0.344) * barrel],
      [0.875, h + (eye - h) * 0.439, 0, 0.282 * barrel, 0.346 * barrel],
      [(reach + 0.708) / 2, h + (eye - h) * 0.577, 0, 0.264 * barrel, 0.316 * barrel],
      [reach - 0.134, eye - 0.158, 0, 0.211 * barrel, 0.271 * barrel],
      [reach - 0.082, eye + 0.018, 0, 0.163 * barrel, 0.195 * barrel],
      [reach - 0.054, eye + 0.104, 0, 0.089 * barrel, 0.09 * barrel],
    ],
    shade,
    24,
    [0, 1, 0]
  )
  chain(body, 24, [1, 2, 3], [0.469, 0.689, 0.943])
  const parts = [],
    openings = []
  for (const side of [-1, 1]) {
    for (const hind of [false, true]) {
      const hip = m.shapes.length
      limb(m, c, side, hind, h, small, pig, stag || goat || atWater)
      const { i } = feet[parts.length]
      chain(m.shapes[hip], 16, [1, i, i + 1, i + 2], [0.025, 0.294, 0.553, 0.89])
      assign(m, hip + 1, i + 2)
      parts.push({ g: m.shapes[hip], n: 16, cut: hind ? 4 : 5, port: openings.length })
      openings.push(hind ? [side > 0 ? 5 : 13, 1, 6, 4] : [side > 0 ? 6 : 13, 7, 5, 4])
    }
  }
  // Round the haunch, pick out the blade of the scapula and leave a
  // depression behind the last rib. Preserve the narrow fetlocks.
  const bell = (q) => Math.exp(-q * q)
  skinCage(m, body, 24, 0, 17, openings, parts, (p, col) => {
    const x = p.x,
      y = (p.y - h) / barrel,
      z = Math.abs(p.z)
    const rib = bell((x - 0.054) / 0.483) * bell((y - 0.03) / 0.371)
    const blade = bell((x - 0.507 + 0.39 * y) / 0.157) * bell((y + 0.033) / 0.372)
    const flank = bell((x + 0.4 + 0.26 * y) / 0.159) * bell((y - 0.002) / 0.324)
    const thigh = bell((x + 0.674 - 0.27 * y) / 0.239) * bell((y + 0.108) / 0.393)
    const plane = bell((x + 0.094) / 0.949) * bell((y - 0.173) / 0.236)
    const radius =
      0.046 * blade +
      0.037 * thigh +
      0.013 * rib -
      0.019 * flank +
      0.006 * plane * Math.cos(31 * x - 11 * y)
    p.z += Math.sign(p.z) * clamp(z * 5) * radius * barrel
    p.y += 0.034 * bell((x - 0.367) / 0.314) * bell((y - 0.414) / 0.22)
    col.multiplyScalar(1 + 0.093 * blade + 0.064 * thigh - 0.102 * flank + 0.041 * plane)
    const under = clamp((-y - 0.128) * 4.6) * bell(x / 0.95)
    if (small || stag || goat) col.lerp({ x: 0.973, y: 0.877, z: 0.735 }, under * (stag ? 0.54 : 0.29))
    if (cat)
      col.multiplyScalar(
        1 - 0.2 * clamp(Math.sin(22 * x + 4 * y + 0.9 * Math.sin(13 * y))) * bell((y - 0.21) / 0.329)
      )
    if (stag || goat) {
      const bib = bell((x - 1.087) / 0.164) * bell((y - 0.494) / 0.459)
      col.lerp({ x: 0.929, y: 0.844, z: 0.698 }, 0.69 * bib)
    }
    if (equine || pig) {
      // Folds behind the elbow, a ridge along the spine and a softer
      // transition from the short coat to the underside of the belly.
      const girth = bell((x - 0.364 + 0.19 * y) / 0.058) * bell((y + 0.146) / 0.216)
      const spine = bell(z / 0.115) * bell((y - 0.422) / 0.148)
      const mottle = Math.sin(17 * x + 3 * Math.sin(y * 8) + z * 4) * Math.cos(24 * y + Math.sin(16 * x))
      p.z -= Math.sign(p.z) * 0.013 * girth * clamp(z * 6)
      p.y += 0.016 * spine
      col.multiplyScalar(1 - 0.13 * girth - 0.092 * spine + 0.055 * mottle * plane)
      col.lerp({ x: 0.92, y: 0.819, z: 0.658 }, 0.19 * under)
    }
    if (atWater) paleCoat(p, col)
    if (stag) {
      const spot = Math.sin(38 * x + 2 * Math.sin(16 * y)) * Math.cos(41 * y + x * 11)
      col.lerp({ x: 0.935, y: 0.854, z: 0.68 }, clamp((spot - 0.408) * 2.08) * plane * 0.82)
    }
  })
  // Short strokes below the jaw and the lighter guard hairs of the throat.
  if (stag || goat || kind === 'ass') {
    const bib = m.shapes.length
    const skin = surfaceSampler(m.shapes[0], eye - 0.82, eye - 0.09, 0)
    for (let j = 0; j < 96; j++) {
      const t = (j + 0.5) / 96,
        side = 0.15 * Math.sin(j * 2.399) * (0.79 + 0.25 * t)
      const y = eye - 0.168 - t * 0.51
      const len = 0.102 + 0.049 * Math.sin(j * 3.64)
      const path = Array.from({ length: 5 }, (_, k) => {
        const f = k / 4,
          z = side * (1 + 0.151 * f),
          h = y - len * f
        const x = skin(z, h, reach - 0.174)
        return [x - 0.007 + 0.028 * f + 0.012 * Math.sin(Math.PI * f), h, z]
      })
      m.curl(
        path,
        [0.003, 0.012, 0.009, 0.005, 0.0004],
        color(c).lerp(color(cream), 0.56 + 0.19 * Math.sin(j * 38.1)),
        10,
        5
      )
    }
    for (const g of m.shapes.slice(bib)) bind(g, 2, 3, (_, y) => clamp((y - h - 0.151) * 1.52))
  }
  const begin = m.shapes.length
  muzzle(m, kind, c, small, pig, cat, stag, goat, atWater)
  const scale = cat ? 0.921 : small ? 0.893 : stag ? 0.826 : goat ? 0.88 : 1
  placeParts(
    m,
    begin,
    [reach, eye, 0],
    [0, cat ? -0.19 : stag ? 0.227 : -0.086, pig ? 0.36 : cat ? 0.216 : stag ? 0.084 : 0],
    atWater ? [1, 0.915, 0.816] : [scale, scale, scale]
  )
  assign(m, begin, 4)
  const hair = m.shapes.length
  if (atWater) silverMane(m)
  else if (equine || pig) {
    crest(m, kind, c, h, reach, eye, pig)
    for (const g of m.shapes.slice(hair)) bind(g, 2, 4, (x, y) => clamp((x + y - h - 0.929) * 1.012))
  }
  const root = m.shapes.length
  tail(m, c, h, small, pig, equine)
  for (const g of m.shapes.slice(root))
    bind(g, 10, 11, (x, y) => clamp((-x - 1.202) * 2.7 + Math.abs(y - h) * 0.694))
  if (atWater) {
    beast.lip = [1.784, 1.839, 0.055]
    beast.voice = ['huff', 9.3, 0.127, 12.7, 0.91, 'whinny']
    beast.voiceJoint = 4
    beast.voiceCue = [15, 6.91]
    return animateModel(m, bankMotion, { beast })
  }
  finish?.(m, beast)
  const motion = portrait ? portrait(m, beast) : animalMotion
  animateModel(m, motion, { beast, additional: m.additional, fixed: m.u > 1376 })
}

function limb(m, c, d, hind, h, small, pig, slim) {
  const step = d * (hind ? -0.117 : 0.124),
    x = hind ? -0.696 : 0.669,
    z = d * (small ? 0.169 : 0.235)
  const width = (slim ? 0.82 : 1) * (small ? 0.79 : 1),
    r = width * (pig ? 1.08 : 1)
  // Stifle forward, hock back. Forelimb is straighter below the carpus.
  const levels = hind
    ? [
        [-0.054, 1.295, 0.101, 0.093],
        [-0.021, 1.213, 0.162, 0.212],
        [0, 1.081, 0.192, 0.283],
        [0.028, 0.919, 0.191, 0.289],
        [0.068, 0.766, 0.181, 0.251],
        [0.079, 0.675, 0.133, 0.192],
        [-0.038, 0.553, 0.091, 0.133],
        [-0.144, 0.432, 0.071, 0.092],
        [-0.147, 0.368, 0.063, 0.081],
        [-0.131, 0.32, 0.044, 0.065],
        [-0.113, 0.248, 0.039, 0.058],
        [-0.094, 0.176, 0.044, 0.054],
        [-0.079, 0.144, 0.058, 0.07],
        [-0.041, 0.099, 0.051, 0.059],
        [0, 0.051, 0.056, 0.047],
      ]
    : [
        [-0.129, 1.316, 0.073, 0.117],
        [-0.086, 1.173, 0.147, 0.196],
        [-0.04, 1.014, 0.175, 0.216],
        [-0.036, 0.883, 0.16, 0.191],
        [-0.075, 0.743, 0.118, 0.139],
        [-0.068, 0.634, 0.093, 0.105],
        [-0.034, 0.516, 0.061, 0.073],
        [-0.005, 0.442, 0.07, 0.078],
        [-0.014, 0.392, 0.058, 0.066],
        [-0.03, 0.341, 0.045, 0.054],
        [-0.047, 0.225, 0.039, 0.049],
        [-0.052, 0.162, 0.053, 0.065],
        [-0.047, 0.134, 0.059, 0.063],
        [-0.016, 0.085, 0.05, 0.058],
        [0.022, 0.043, 0.058, 0.066],
      ]
  sweep(
    m,
    levels.map(([a, b, u, v]) => [
      x + a + step * clamp(1 - b),
      h * b,
      z * (1.12 - 0.17 * b),
      r * u,
      r * v,
    ]),
    (x, y) => color(c).multiplyScalar(0.57 + 0.453 * clamp((y / h) * 1.97)),
    16,
    [1, 0, 0]
  )
  const X = x + step + 0.049,
    Z = z * 1.1
  if (small) {
    m.oval([X, 0.061, Z], [0.132, 0.07, 0.08], c, [0, 0, -0.187], 12)
    for (let j = -1; j < 2; j++)
      m.oval([X + 0.084, 0.045, Z + j * 0.047], [0.072, 0.041, 0.032], tone(c, 1.15), [], 9)
  } else {
    const hoof = [
      [0.001, 0.001, 0.001],
      [0, 0.103, 0.076],
      [0.016, 0.112, 0.083],
      [0.052, 0.101, 0.081],
      [0.122, 0.066, 0.061],
      [0.137, 0.052, 0.048],
    ]
    rings(
      m,
      hoof.length,
      20,
      (i, t) => {
        const [y, w, r] = hoof[i]
        return [X + y * -0.34 + w * Math.sin(t) * width, y, Z + r * Math.cos(t) * width]
      },
      (x, y) => color(ink).lerp(color(brown), 0.135 + 2.6 * y)
    )
    // Coronet hair lies over the lip of the hoof.
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const o = (r, y) => [X + Math.cos(a) * r * width - 0.039, y, Z + Math.sin(a) * r * width * 0.855]
      m.curl(
        [o(0.045, 0.168), o(0.073, 0.14), o(0.082, 0.111 + 0.018 * Math.cos(5 * i))],
        [0.017, 0.018, 0.002],
        tone(c, 0.62 + 0.23 * Math.sin(a * 5)),
        6,
        5
      )
    }
  }
}
function muzzle(m, kind, c, small, pig, cat, stag, goat, atWater) {
  const equine = ['unicorn', 'horse', 'ass'].includes(kind)
  const length = cat ? 0.501 : small ? 0.805 : pig ? 0.864 : stag ? 0.83 : goat ? 0.91 : 1
  const planes = [
    [-0.233, -0.015, 0.029, 0.044],
    [-0.202, -0.02, 0.123, 0.156],
    [-0.133, -0.049, 0.203, 0.222],
    [-0.021, -0.061, 0.231, 0.248],
    [0.116, -0.075, 0.228, 0.237],
    [0.202, -0.121, 0.201, 0.212],
    [0.294, -0.169, 0.153, 0.173],
    [0.369, -0.226, 0.134, 0.147],
    [0.439, -0.264, 0.143, 0.151],
    [0.526, -0.298, 0.147, 0.155],
    [0.598, -0.33, 0.119, 0.114],
    [0.642, -0.349, 0.078, 0.071],
    [0.65, -0.351, 0.029, 0.029],
    [0.653, -0.352, 0.001, 0.001],
  ]
  const face = planes.flatMap((q, i) =>
    [0, 0.25, 0.5, 0.75].map((t) =>
      q.map(
        (v, j) =>
          v +
          0.5 * (1 - t) ** 2 * ((planes[i - 1] ?? q)[j] - v) +
          0.5 * t * t * ((planes[i + 1] ?? q)[j] - v)
      )
    )
  )
  const skull = sweep(
    m,
    face.map(([x, y, w, r]) => [
      x * (cat && x < 0 ? 0.78 : length),
      y * (cat ? 0.675 : 1),
      0,
      cat ? w * 1.14 : w,
      cat ? r * 1.14 : r,
    ]),
    (x, y, z) =>
      color(c)
        .lerp(
          color(small || stag ? ink : atWater ? 0x696055 : 0x47352c),
          clamp((x / length - 0.388) * 4.85) * 0.89
        )
        .lerp(
          color(cream),
          clamp(1 - Math.abs(z) * 13) * clamp((x - 0.04) * 6) * clamp((y + 0.324) * 5) * 0.75
        ),
    m.world.cpu ? 39 : 54,
    [0, 1, 0]
  )
  const v = skull.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i) / length,
      y = v.getY(i),
      z = v.getZ(i)
    const relief = (a, b, rx, ry) => Math.exp(-(((x - a) / rx) ** 2 + ((y - b) / ry) ** 2))
    const mask = clamp(Math.abs(z) * 7)
    const pale = relief(0.147, -0.063, 0.084, 0.043) + 0.65 * relief(0.096, 0.075, 0.079, 0.059)
    const socket = relief(0.096, -0.009, 0.139, 0.089)
    const grizzle = clamp((x - 0.328) * 3.46)
    const line = relief(0.246, -0.092 - 0.51 * (x - 0.26), 0.112, 0.03)
    const stripe = relief(0.232, 0.024, 0.236, 0.139) * clamp(1 - Math.abs(z) * 11)
    // Cut the nostril into the muzzle and roll the cartilage back
    // around it. The depression and its shadow share the same contour.
    const dx = x - 0.543,
      dy = y + 0.27
    const u = (dx * 0.65 - dy * 0.76) / 0.058
    const vN = (dx * 0.76 + dy * 0.65) / 0.034
    const r2 = u * u + vN * vN
    const cavity = equine ? mask * Math.exp(-r2) : 0
    const fold = equine ? mask * Math.exp(-((r2 - 2) ** 2) * 0.52) : 0
    const ink = skull.attributes.color
    const dye = color(cream)
    dye
      .setRGB(ink.getX(i), ink.getY(i), ink.getZ(i))
      .multiplyScalar(
        1 - 0.29 * socket * mask - 0.124 * line * mask + 0.064 * Math.sin(51 * y + 7 * x) * grizzle
      )
      .lerp(color(ivory), clamp((stag ? 0.63 : 0.36) * pale * mask + 0.411 * stripe))
    dye.multiplyScalar(1 + 0.166 * fold - 0.68 * cavity)
    ink.setXYZ(i, dye.r, dye.g, dye.b)
    const orbit = relief(0.111, 0.004, 0.087, 0.059)
    const brow = relief(0.076, 0.078, 0.138, 0.044)
    const cheek = relief(0.022, -0.148, 0.157, 0.089)
    const ridge = relief(0.228, -0.117, 0.184, 0.044)
    const snout = relief(0.494, -0.261, 0.115, 0.104)
    v.setZ(
      i,
      z +
        clamp(Math.abs(z) * 8) *
          Math.sign(z) *
          (0.045 * cheek -
            0.022 * orbit +
            0.029 * brow +
            0.022 * ridge +
            0.015 * snout +
            0.016 * fold -
            0.029 * cavity)
    )
  }
  skull.computeVertexNormals()
  const lower = m.shapes.length
  const jaw = cat ? 0.776 : 1
  m.oval(
    [0.375 * length, -0.336 * jaw, 0],
    [0.228 * length, 0.089, 0.117],
    tone(c, 0.694),
    [0, 0, -0.332],
    17
  )
  bind(m.shapes[lower], 5)
  if (pig || small || stag)
    m.oval(
      [0.608 * length, -0.29 * jaw, 0],
      [0.071, 0.076, 0.119],
      pig ? 0x985948 : ink,
      [0, 0, -0.61],
      14
    )
  for (const d of [-1, 1]) {
    const startEye = m.shapes.length
    // Eye, warm rim, asymmetric lids and a tiny light reflected in the iris.
    const x = 0.105,
      y = -0.002,
      z = (cat ? 0.249 : 0.218) * d
    m.oval(
      [x - 0.026, y - 0.003, z * 0.943],
      [0.117, 0.084, 0.037],
      tone(c, 0.64),
      [0, 0.202 * d, 0.071],
      15
    )
    m.oval([x, y, z * 1.055], [0.061, 0.04, 0.027], 0x211a18, [0, 0.21 * d, 0.072], 15)
    m.oval(
      [x + 0.016, y + 0.003, z * 1.123],
      [0.032, 0.033, 0.014],
      cat ? 0xa59436 : stag ? 0x633d25 : 0x694420,
      [0, 0.204 * d, 0],
      14
    )
    m.oval(
      [x + 0.023, y + 0.004, z * 1.16],
      [cat ? 0.009 : 0.027, cat ? 0.023 : 0.017, 0.012],
      0x171416,
      [],
      11
    )
    m.oval([x + 0.031, y + 0.018, z * 1.202], [0.006, 0.006, 0.006], ivory, [], 7)
    const lid = [
      [-0.006, 0.011, 0.217 * d],
      [0.061, 0.046, 0.243 * d],
      [0.133, 0.039, 0.24 * d],
      [0.183, -0.004, 0.212 * d],
    ]
    m.curl(lid, [0.008, 0.022, 0.019, 0.005], tone(c, 1.12), 12, 6)
    m.curl(
      lid.map(([a, b, f]) => [a, b - 0.012, f + 0.003 * d]),
      [0.002, 0.009, 0.006, 0.001],
      ink,
      10,
      5
    )
    for (let j = 0; j < 5; j++) {
      const v = 0.019 * j
      m.curl(
        [
          [0.024 + v, 0.037, 0.235 * d],
          [0.034 + v, 0.049, 0.259 * d],
          [0.025 + v, 0.057 + 0.009 * Math.sin(j), 0.274 * d],
        ],
        [0.004, 0.003, 0.0004],
        ink,
        7,
        4
      )
    }
    m.curl(
      [
        [0.056, -0.028, 0.229 * d],
        [0.099, -0.043, 0.235 * d],
        [0.148, -0.029, 0.219 * d],
        [0.178, -0.011, 0.212 * d],
      ],
      [0.003, 0.009, 0.006, 0.001],
      tone(c, 1.142),
      14,
      6
    )
    assign(m, startEye + 1, d < 0 ? 8 : 9)
    const glint = m.shapes.length
    m.curl(
      [
        [0.013, 0.071, d * 0.222],
        [0.074, 0.096, d * 0.213],
        [0.141, 0.079, d * 0.197],
        [0.193, 0.042, d * 0.172],
      ],
      [0.004, 0.012, 0.014, 0.002],
      tone(c, 1.21),
      17,
      6
    )
    m.curl(
      [
        [0.151, -0.023, d * 0.213],
        [0.192, -0.052, d * 0.198],
        [0.245, -0.109, d * 0.181],
      ],
      [0.003, 0.011, 0.001],
      tone(c, 0.62),
      13,
      6
    )
    assign(m, glint, 4)
    // A separate fold at each nostril, and the corner of the mouth.
    if (equine) {
      const skin = surfaceSampler(skull, -0.37, -0.16)
      const rim = [
        [0.474, -0.263],
        [0.509, -0.226],
        [0.543, -0.204],
        [0.583, -0.216],
        [0.577, -0.267],
        [0.548, -0.318],
      ]
      m.curl(
        rim.map(([x, y]) => [x, y, d * skin(x, y, 0.12)]),
        [0.001, 0.008, 0.012, 0.01, 0.006, 0.001],
        tone(c, 0.63),
        18,
        7
      )
      const opening = [
        [0.51, -0.254],
        [0.538, -0.252],
        [0.559, -0.267],
        [0.561, -0.293],
        [0.551, -0.311],
      ]
      m.curl(
        opening.map(([x, y]) => [x, y, d * skin(x, y, 0.117)]),
        [0.001, 0.009, 0.014, 0.009, 0.001],
        0x35241d,
        16,
        7
      )
    } else if (!cat) {
      m.oval(
        [0.562 * length, -0.272, 0.122 * d],
        [0.057, 0.029, 0.009],
        0x281814,
        [0, -0.414 * d, -0.73],
        22
      )
      m.curl(
        [
          [0.489 * length, -0.262, 0.15 * d],
          [0.552 * length, -0.219, 0.134 * d],
          [0.602 * length, -0.26, 0.116 * d],
          [0.58 * length, -0.327, 0.136 * d],
        ],
        [0.006, 0.019, 0.015, 0.007],
        tone(c, 0.435),
        21,
        6
      )
    }
    m.curl(
      [
        [0.336 * length, -0.334 * jaw, 0.101 * d],
        [0.417 * length, -0.366 * jaw, 0.12 * d],
        [0.53 * length, -0.401 * jaw, 0.104 * d],
        [0.621 * length, -0.408 * jaw, 0.028 * d],
      ],
      [0.001, 0.005, 0.007, 0.003],
      0x37241d,
      12,
      5
    )
    if (!small && !pig) {
      for (let i = 0; i < 9; i++) {
        const q = i / 8,
          bx = (0.445 + q * 0.131) * length,
          by = -0.359 + 0.04 * Math.sin(i * 0.573),
          len = 0.061 + 0.038 * Math.cos(i * 3.539)
        const w = (0.116 - 0.013 * q) * d
        m.curl(
          [
            [bx, by, w],
            [bx + 0.011, by - 0.009, w + 0.024 * d],
            [bx + 0.025, by - 0.023, w + len * 0.672 * d],
            [bx + 0.049, by - 0.032 + 0.008 * Math.sin(i), w + len * d],
          ],
          [0.0023, 0.0016, 0.0011, 0.0001],
          tone(c, 0.48),
          12,
          4
        )
      }
    }
    if (cat) {
      m.oval([0.217, -0.24, 0.121 * d], [0.108, 0.078, 0.092], tone(c, 1.43), [], 13)
      for (let i = -2; i <= 2; i++)
        m.curl(
          [
            [0.26, -0.211 + i * 0.014, 0.16 * d],
            [0.312, -0.205 + i * 0.03, 0.285 * d],
            [0.323, -0.196 + i * 0.051, 0.461 * d],
          ],
          [0.006, 0.004, 0.001],
          cream,
          8,
          4
        )
    }
    if (pig)
      m.curl(
        [
          [0.42, -0.357, 0.115 * d],
          [0.493, -0.27, 0.211 * d],
          [0.501, -0.109, 0.237 * d],
          [0.469, -0.037, 0.221 * d],
        ],
        [0.052, 0.041, 0.019, 0.002],
        ivory,
        14,
        7
      )
    // Short tapered tufts break the boundary of the ruff where the
    // cheek turns away. Follow the skull surface instead of a sphere.
    if (stag || goat || cat) {
      const stride = m.world.cpu ? 39 : 54
      for (let j = 0; j < 46; j++) {
        const row = 8 + ((j * 7) % 13),
          turn = 1 + ((j * 3) % 9)
        const i = row * stride + (d > 0 ? stride - turn : turn)
        const x = v.getX(i),
          y = v.getY(i),
          z = v.getZ(i)
        const t = 0.055 + 0.032 * Math.cos(j * 5)
        m.curl(
          [
            [x + 0.012, y, z - 0.011 * d],
            [x - 0.019, y - 0.016, z + 0.009 * d],
            [x - t, y - 0.044, z + 0.014 * d],
          ],
          [0.002, 0.008, 0.0003],
          tone(j % 4 ? c : cream, 0.91 + 0.248 * Math.cos(j * 14)),
          6,
          4
        )
      }
    }
    const root = m.shapes.length
    ear(m, c, d, kind)
    assign(m, root, d < 0 ? 6 : 7)
    if (!m.antlerless && (stag || goat)) antler(m, d, goat)
  }
  if (goat)
    for (let j = -3; j <= 3; j++)
      m.curl(
        [
          [0.24, -0.28, j * 0.031],
          [0.238, -0.443, j * 0.023],
          [0.172, -0.631 + Math.abs(j) * 0.039, j * 0.024],
        ],
        [0.023, 0.041, 0.003],
        tone(c, 0.81),
        10,
        5
      )
  if (atWater) flutedHorn(m)
  else if (kind === 'unicorn') {
    // Flutes follow the twist of a single taper, visible in silhouette.
    rings(
      m,
      82,
      11,
      (j, t) => {
        const a = j / 81,
          r = 0.087 * (1.009 - a) * (1 + 0.181 * Math.cos(t + a * TAU * 11))
        return [
          0.198 + 0.764 * a - 0.74 * r * Math.sin(t),
          0.081 + 0.91 * a + 0.65 * r * Math.sin(t),
          r * Math.cos(t),
        ]
      },
      (x, y, z, i) =>
        color(ivory).lerp(
          color(gold),
          0.261 + 0.23 * Math.cos(((i % 11) / 11 + (Math.floor(i / 11) * 11) / 81) * TAU)
        )
    )
  }
}

function ear(m, c, d, kind) {
  const deer = kind === 'stag' || kind === 'goat'
  const a = kind === 'ass' ? 0.566 : deer ? 0.231 : kind === 'cat' ? 0.236 : 0.268
  const skew = deer ? 0.372 : kind === 'boar' ? 0.216 : 0.092
  const width = deer ? 0.119 : kind === 'cat' ? 0.107 : 0.094
  const ear = (f, t) => {
    const r = (0.33 + 0.78 * Math.sin(Math.PI * f ** 1.14)) * (1 - f ** 3) + 0.005
    const spread = Math.sin(t),
      front = Math.cos(t)
    const bowl =
      front > 0
        ? 0.016 + 0.058 * Math.abs(spread) ** 1.8 - 0.037 * (1 - f) * Math.sin(Math.PI * f)
        : front * 0.069
    return [
      -0.096 - 0.11 * f - 0.044 * Math.sin(Math.PI * f) + r * bowl,
      0.081 + a * f + width * r * spread * (deer ? -0.78 : -0.24),
      (0.132 + skew * f + width * r * spread * (deer ? 0.56 : 1)) * d,
    ]
  }
  rings(
    m,
    17,
    24,
    (i, t) => ear(i / 16, t),
    (x, y, z, i) => {
      const angle = (TAU * (i % 24)) / 24
      const f = Math.floor(i / 24) / 16,
        warm = clamp(Math.cos(angle) * 1.51)
      const throat = color(0x482621).lerp(
        color(0xd5835a),
        f * 0.87 + 0.16 * Math.abs(Math.sin(angle * 4))
      )
      return color(c)
        .lerp(throat, warm * 0.87)
        .lerp(color(cream), clamp(1 - Math.abs(Math.cos(angle)) * 2.24) * 0.67)
    }
  )
  for (const j of [-1, 1]) {
    const edge = Array.from({ length: 13 }, (_, i) => ear(i / 12, j * 1.137))
    m.curl(edge, [0.008, 0.016, 0.013, 0.009, 0.001], tone(c, 1.41), 22, 6)
    for (let k = 0; k < 10; k++) {
      const f = 0.11 + 0.061 * k
      const path = [ear(f, 1.29 * j), ear(f + 0.045, 0.924 * j), ear(f + 0.131, 0.49 * j)]
      path[1][0] += 0.019
      path[2][0] += 0.025 + 0.013 * Math.sin(21 * k)
      m.curl(path, [0.001, 0.005, 0.0002], tone(cream, 0.69 + 0.319 * Math.sin(14 * k)), 6, 4)
    }
  }
}
function antler(m, d, goat) {
  if (goat) {
    m.curl(
      [
        [0, 0.112, 0.119 * d],
        [-0.113, 0.441, 0.211 * d],
        [-0.35, 0.652, 0.27 * d],
        [-0.56, 0.532, 0.237 * d],
        [-0.49, 0.393, 0.206 * d],
      ],
      [0.072, 0.067, 0.054, 0.032, 0.003],
      cream,
      22,
      9
    )
    return
  }
  for (let i = 0; i < 7; i++) {
    m.curl(
      Array.from({ length: 9 }, (_, k) => {
        const a = (k * Math.PI) / 4 + 0.4 * i
        const r = 0.071 + 0.006 * Math.sin(3 * a + 5 * i) - 0.001 * i
        return [
          -0.075 - 0.003 * i + r * Math.sin(a),
          0.146 + 0.013 * i + 0.012 * Math.sin(a),
          d * (0.129 + 0.003 * i + r * Math.cos(a)),
        ]
      }),
      [0.007, 0.009, 0.005],
      i % 2 ? 0x89562f : 0xc18e56,
      16,
      5
    )
  }
  const branch = (p, r) =>
    m.curl(
      p.map(([a, b, c]) => [a, b, c * d]),
      r,
      (x, y, z) =>
        color(0x75472c).lerp(
          color(0xe7c88b),
          clamp((y - 0.22) * 0.783 + 0.105 * Math.sin(83 * x + 73 * z))
        ),
      24,
      11
    )
  branch(
    [
      [-0.067, 0.096, 0.114],
      [-0.126, 0.301, 0.161],
      [-0.328, 0.608, 0.302],
      [-0.687, 0.826, 0.409],
      [-0.752, 1.112, 0.47],
      [-0.653, 1.274, 0.415],
    ],
    [0.079, 0.062, 0.048, 0.035, 0.022, 0.001]
  )
  branch(
    [
      [-0.115, 0.263, 0.17],
      [0.044, 0.417, 0.223],
      [0.211, 0.639, 0.181],
    ],
    [0.046, 0.033, 0.002]
  )
  branch(
    [
      [-0.273, 0.539, 0.275],
      [-0.121, 0.79, 0.321],
      [-0.102, 1.042, 0.217],
    ],
    [0.046, 0.027, 0.001]
  )
  branch(
    [
      [-0.553, 0.761, 0.372],
      [-0.434, 1.048, 0.321],
      [-0.253, 1.203, 0.245],
    ],
    [0.042, 0.024, 0.002]
  )
  branch(
    [
      [-0.669, 0.842, 0.397],
      [-0.944, 1.022, 0.442],
      [-1.03, 1.171, 0.466],
    ],
    [0.029, 0.02, 0.001]
  )
}
function crest(m, kind, c, h, x, y, pig) {
  const tint = kind === 'unicorn' ? 0xdbc181 : 0x482b20
  if (!pig)
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.017
      m.curl(
        [
          [x - 0.131, y + 0.075, z],
          [x + 0.018, y + 0.214, z * 1.17],
          [x + 0.141, y + 0.167, z + 0.019],
          [x + 0.219, y + 0.064, z * 1.36 + 0.039],
          [x + 0.291 - 0.013 * Math.cos(i * 4), y - 0.036 + 0.01 * i, z + 0.016],
        ],
        [0.023, 0.029, 0.025, 0.017, 0.001],
        tone(tint, 1 + 0.36 * Math.sin(i * 3.69)),
        14,
        5
      )
    }
  const n = m.world.cpu ? 19 : 29
  if (!pig) {
    for (let i = 0; i < 23; i++) {
      const a = i / 22,
        d = i % 2 ? 1 : -1
      const u = x - 0.1 - 0.67 * a,
        v = y + 0.122 - (y - h - 0.32) * a
      const r = 0.172 + 0.173 * a
      const path = Array.from({ length: 10 }, (_, j) => {
        const t = j / 9
        return [
          u - 0.297 * t + 0.039 * Math.sin(t * 9.41 + i * 3.6),
          v + 0.076 * Math.sin(5 * t) - t * t * (0.426 + 0.12 * Math.cos(i * 5.5)),
          d * (0.061 + r * Math.sin(t * 1.87) + 0.027 * Math.sin(t * 11 + i * 0.91)),
        ]
      })
      m.curl(
        path,
        [0.011, 0.026, 0.029, 0.023, 0.012, 0.001],
        tone(tint, 1.04 + 0.361 * Math.cos(i)),
        25,
        6
      )
      m.curl(
        path.map(([x, y, z]) => [x, y + 0.008, z + 0.028 * d]),
        [0.002, 0.006, 0.003, 0.001],
        tone(tint, 1.32),
        26,
        4
      )
    }
  }
  for (let i = 0; i < n; i++) {
    const a = i / (n - 1),
      u = x - 0.091 - 0.661 * a,
      v = y + 0.143 - (y - h - 0.35) * a
    const f = 0.066 * Math.sin(12.6 * a)
    for (const d of [-1, 1])
      m.curl(
        [
          [u + 0.012, v - 0.133, 0.046 * d],
          [u - 0.044, v + 0.026, 0.068 * d],
          [u - 0.141, v - 0.064 + f, 0.187 * d],
          [u - 0.146, v - 0.282, 0.251 * d],
          [u - 0.28 + f, v - 0.41 + f, 0.251 * d],
        ].slice(0, pig ? 3 : 5),
        pig ? [0.027, 0.061, 0.003] : [0.035, 0.051, 0.046, 0.027, 0.002],
        tone(tint, 0.81 + 0.3 * Math.cos(i * 12.11)),
        pig ? 10 : 26,
        5,
        0.008
      )
  }
}
function tail(m, c, h, small, pig, equine) {
  if (equine) {
    for (let j = -6; j <= 6; j++) {
      const t = j / 6,
        x = t * 0.12,
        b = 0.127 * Math.sin(j * 4.09)
      const strand = [
        [-0.885, h + 0.269, x],
        [-1.131, h + 0.302, x],
        [-1.304, h + 0.052, x * 1.23],
        [-1.298 + b * 0.44, h - 0.34, x * 1.32],
        [-1.43 + b * 0.44, h - 0.659, x * 1.3 + 0.114],
        [-1.55 + b, h - 0.844 + b, 0.19 + x * 0.89],
      ]
      const hair = c === ivory ? 0xc5a368 : 0x47291e
      // Fine broken lights follow the swish of the large locks.
      for (const side of [-1, 1]) {
        const path = strand.map(([x, y, z], i) => [
          x + side * (0.046 + 0.023 * Math.sin(i * 2 + j)) - (0.017 * i) / 5,
          y + 0.047 * Math.cos(i + j * 1.7),
          z + 0.043 * Math.sin(2 * i + j),
        ])
        m.curl(
          path,
          [0.006, 0.012, 0.008, 0.006, 0.003, 0.0002],
          tone(hair, 1.16 + 0.26 * Math.sin(j * 7 + side)),
          23,
          5
        )
      }
      m.curl(
        strand,
        [0.028, 0.069, 0.064, 0.048, 0.026, 0.002],
        tone(hair, 0.88 + 0.24 * Math.sin(j * 4.1)),
        20,
        6,
        (y) => clamp(1 - y / h) * 0.163
      )
    }
  } else if (pig)
    m.curl(
      [
        [-0.879, h + 0.311, 0],
        [-1.18, h + 0.36, 0],
        [-1.33, h + 0.16, 0],
        [-1.22, h + 0.133, 0.045],
        [-1.249, h + 0.214, 0.019],
        [-1.386, h + 0.26, 0],
      ],
      [0.037, 0.025, 0.017, 0.016, 0.013, 0.004],
      tone(c, 0.77),
      18,
      6
    )
  else if (small)
    m.curl(
      [
        [-0.84, h + 0.219, 0],
        [-1.237, h + 0.334, 0],
        [-1.415, h + 0.723, 0.11],
        [-1.604, h + 0.99, 0.103],
        [-1.791, h + 0.863, 0.141],
        [-1.688, h + 0.799, 0.165],
      ],
      [0.079, 0.068, 0.061, 0.049, 0.041, 0.017],
      c,
      25,
      7,
      0.032
    )
  else
    m.curl(
      [
        [-0.907, h + 0.265, 0],
        [-1.105, h + 0.288, 0],
        [-1.19, h + 0.152, 0],
        [-1.209, h + 0.011, 0.055],
      ],
      [0.052, 0.083, 0.056, 0.008],
      cream,
      11,
      7
    )
}
