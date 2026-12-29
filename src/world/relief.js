import { clamp } from '../paint.js'

// Centre lines traced on the 1800-wide plate. Widths are half-widths in
// metres. Measure in the unfolded landscape so bends have round inside banks.
function channel(...points) {
  const segments = points.slice(1).map(([x, y, end], i) => {
    const [a, b, start] = points[i]
    const dx = (x - a) * 0.08,
      dz = (y - b) * 0.12
    return { a, b, start, dx, dz, change: end - start, inv: 1 / (dx * dx + dz * dz) }
  })
  return (u, v, current) => {
    let bank = 8
    for (const { a, b, start, dx, dz, change, inv } of segments) {
      const x = (u - a) * 0.08,
        z = (v - b) * 0.12
      const t = clamp((x * dx + z * dz) * inv)
      const distance = Math.hypot(x - t * dx, z - t * dz)
      const radius = start + t * change
      bank = Math.min(bank, distance - radius)
      if (current && distance < radius + 0.7) {
        // Blend tangents at corners, slowing over the broad pool and
        // towards either bank. Opposite currents cancel at the divide.
        const weight = (1 - distance / (radius + 0.7)) ** 2
        const speed = (weight * Math.sqrt(inv)) / Math.max(1, radius * 0.79)
        current[0] += dx * speed
        current[1] += dz * speed
        current[2] += weight
      }
    }
    return bank
  }
}

// Follow the water, from the two seeps to the back of the globe and
// out on either side. Numbers on the visible banks are atlas readings.
// Beyond each portal the hidden bends follow the foot of the ridge.
export const headwaters = [
  [786, 125],
  [1074, 136],
]
export const sinks = [
  [441, 340],
  [1393, 323],
]
const paths = [
  [
    [...headwaters[0], 1.69],
    [787, 136, 1.39],
    [799, 148, 1.19],
    [801, 161, 1.24],
    [801, 211, 1.19],
    [806, 222, 1.28],
    [825, 238, 1.63],
    [826, 250, 2.18],
    [852, 261, 3.2],
    [880, 262, 2.96],
    [907, 270, 3.31],
  ],
  [
    [...headwaters[1], 1.67],
    [1072, 147, 1.36],
    [1056, 152, 1.21],
    [1046, 160, 1.24],
    [1046, 206, 1.24],
    [1033, 219, 1.24],
    [1011, 233, 1.46],
    [1007, 249, 2.23],
    [980, 261, 3.16],
    [944, 260, 2.89],
    [907, 270, 3.31],
  ],
  [
    [907, 270, 3.31],
    [851, 286, 4.18],
    [817, 290, 4.39],
    [785, 313, 3.29],
    [744, 322, 2.13],
    [687, 321, 1.88],
    [656, 305, 1.61],
    [624, 288, 1.45],
    [594, 286, 1.39],
    [559, 297, 1.36],
    [533, 317, 1.47],
    [497, 321, 1.24],
    [465, 316, 1.26],
    [446, 325, 1.19],
    [...sinks[0], 1.08],
  ],
  [
    [907, 270, 3.31],
    [970, 286, 4.33],
    [1003, 287, 4.59],
    [1045, 308, 3.72],
    [1105, 311, 2.65],
    [1133, 301, 2.04],
    [1155, 277, 1.67],
    [1187, 264, 1.54],
    [1220, 262, 1.51],
    [1259, 274, 1.53],
    [1276, 298, 1.74],
    [1303, 312, 1.9],
    [1349, 307, 1.95],
    [1373, 305, 1.69],
    [1390, 311, 1.23],
    [...sinks[1], 1.07],
  ],
]
const arms = paths.map((points) => channel(...points))
// Used only when baking the shore texture. Keep the quiet coves and
// the other panels still, even where the worlds meet.
export function currentAt(u, v) {
  const flow = [0, 0, 0]
  if (u > 410 && u < 1420 && v > 105 && v < 365) for (const arm of arms) arm(u, v, flow)
  const total = Math.max(0.32, flow[2])
  return [flow[0] / total, flow[1] / total]
}

// The near shore is almost straight below the globe. The two outer
// buildings project into the water. The main currents pass behind them.
const strand = channel(
  [497, 321, 1.2],
  [555, 324, 1.65],
  [610, 322, 2.22],
  [688, 321, 1.8],
  [753, 323, 2.08],
  [813, 308, 3.98],
  [889, 300, 5.04],
  [976, 300, 4.93],
  [1030, 311, 3.72],
  [1107, 315, 2.06],
  [1168, 310, 1.83],
  [1247, 314, 1.82],
  [1303, 312, 1.9]
)
const throat = channel([500, 669, 5.3], [508, 702, 4.06], [493, 732, 3.72], [515, 764, 3.09])
const shallows = channel(
  [1402, 512, 1.78],
  [1423, 522, 2.12],
  [1466, 503, 2.21],
  [1595, 521, 3.73],
  [1693, 511, 3.12],
  [1793, 492, 2.34]
)
const step = (t) => {
  const k = clamp(t)
  return k * k * (3 - 2 * k)
}
// Compact support keeps the surrounding animal runs and seats at their
// fitted elevations. The two plate axes have different world scales.
function knoll(x, z) {
  const f = Math.max(0, 1 - x * x - z * z)
  return f * f
}

export function floodplain(u, v, bank) {
  if (u > 368 && u < 1465 && v > 72 && v < 392) {
    if (v < 326 && u > 718 && u < 1141) bank = Math.min(bank, arms[0](u, v), arms[1](u, v))
    if (v > 193) {
      if (u < 1000) bank = Math.min(bank, arms[2](u, v))
      if (u > 812) bank = Math.min(bank, arms[3](u, v))
      bank = Math.min(bank, strand(u, v))
    }
  }
  if (u > 1320 && v > 432 && v < 603) {
    // Keep dry earth at the foot of the ewer, beyond the runners.
    const apron = step((u - 1650) / 60) * (1 - step((v - 481) / 16))
    bank = Math.min(bank, shallows(u, v) + 5 * apron)
  }
  return bank
}

// A narrow band of water separates the sphere from the cavalry.
// Grade the beach in metres after the hill wash. Modifying just the
// channel radius here leaves a steep lip on the actual walking mesh.
export function riverBeach(u, v, y) {
  if (v <= 310 || v >= 365 || Math.abs(u - 907) >= 77) return y
  const width = step((77 - Math.abs(u - 907)) / 51)
  const bank = Math.max(-0.48, (v - 353) * 0.044 + Math.max(0, v - 355) * 0.074)
  const lip = y - width * step((v - 310) / 20) * step((365 - v) / 4) * Math.max(0, y - bank)
  // The horizontal swimmer crosses the reflection of the opening. Keep
  // the sill inside the sphere dry of this cut, and taper it out before
  // the horses' trail. The return below the hanging hand is deeper.
  const x = ((u - 907) * 0.08) / 1.06
  const z = ((v - 313) * 0.12) / 1.06
  const pool = step((3.5 - Math.abs(x)) / 1.02) * step((z - 2.66) / 0.95) * step((4.68 - z) / 0.64)
  const reach = step((1.12 - Math.abs(x - 2.13)) / 0.59) * step((1.24 - Math.abs(z - 3.24)) / 0.8)
  const floor = Math.min(lip, -0.94)
  return lip + pool * (floor - lip) - reach * 0.75
}

// A spur under the berry ends in a point in front of the glass sphere.
// The water goes round it on the west, past the large birds.
export function coveBed(u, v, floor) {
  if (u < 390 || u > 610 || v < 600 || v > 814) return floor
  return floor - (floor + 0.48) * step((1.72 - throat(u, v)) / 2.31)
}

// At the two distant thresholds retain a low, dry sill under the stone.
// Upstream keep the shoulders gentle enough for the 75 cm terrain grid
// to resolve a continuous stream even through the bends.
export function valley(u, v, h) {
  if (v > 254 || v < 76 || u < 600 || u > 1190) return h
  const gap = Math.min(
    Math.hypot((u - 757) / 112, (v - 187) / 64),
    Math.hypot((u - 1059) / 112, (v - 185) / 64)
  )
  const shelves = step((1 - gap) / 0.42)
  const banks = step((3.1 - Math.min(arms[0](u, v), arms[1](u, v))) / 2.6)
  return h + (Math.min(0.72, h) - h) * Math.max(shelves, banks * step((254 - v) / 27))
}

// The diagonal separating the ochre pasture behind the deer from
// the olive foreground with the hare. Both flanks die out before the
// quarry and the rock at the far edge of the flock.
export function deerBank(u, v) {
  return v - 261 + 0.389 * (u - 307)
}

export function hills(u, v) {
  if (v > 840) return 0
  let rise = 0
  if (u < 470) {
    // Keep the flight corridor around the two rock openings clear. The
    // yellow ledge rises in front of it and flattens at the pasture.
    rise +=
      step((v - 226) / 27) *
        (2.18 * knoll((u - 60) / 208, (v - 253 - 0.19 * (u - 60)) / 59) +
          1.5 * knoll((u - 189) / 95, (v - 246 + 0.18 * (u - 189)) / 51) +
          2.2 * knoll((u + 13) / 88, (v - 288 - 0.33 * u) / 70)) +
      1.06 * knoll((u - 64) / 138, (v - 701 - 0.21 * u) / 89)
  }
  if (u > 277 && u < 413 && v > 208 && v < 296) {
    const side = deerBank(u, v)
    const end = step((u - 277) / 27) * step((413 - u) / 57)
    const quarry = 1 - step((v - 260) / 5) * step((327 - u) / 12)
    rise +=
      (1.02 - 0.42 * step((u - 305) / 27)) *
      end *
      step((side + 10) / 11) *
      step((16 - side) / 14) *
      quarry
  }
  // The orchard sweeps down behind Adam. Beyond the pale glade a
  // second shoulder turns towards the right hinge. End both before
  // the two rabbits and the triangle strip under the Creation group.
  if (u < 470 && v > 628 && v < 780) {
    rise +=
      step((v - 628) / 25) *
      step((780 - v) / 29) *
      (1.54 * knoll((u - 128) / 188, (v - 738 + 0.16 * (u - 128)) / 56) +
        1.26 * knoll((u - 226) / 134, (v - 706 + 0.31 * (u - 226)) / 52) +
        2.15 * knoll((u - 355) / 98, (v - 690 - 0.29 * (u - 355)) / 72))
  }
  if (u > 380 && u < 1450) {
    // Overlapping folds behind the four rivers, with two lower noses
    // framing the riders. No relief is added inside the ring.
    rise +=
      2.68 * knoll((u - 535) / 136, (v - 228 + 0.21 * (u - 535)) / 64) +
      1.79 * knoll((u - 696) / 124, (v - 207 - 0.19 * (u - 696)) / 61) +
      1.95 * knoll((u - 887) / 182, (v - 176 + 0.11 * (u - 887)) / 52) +
      1.56 * knoll((u - 1164) / 152, (v - 214 + 0.17 * (u - 1164)) / 63) +
      2.18 * knoll((u - 1332) / 112, (v - 212 + 0.32 * (u - 1332)) / 84) +
      1.26 * knoll((u - 491) / 106, (v - 356 - 0.14 * (u - 491)) / 36) +
      1.62 * knoll((u - 1337) / 85, (v - 517 + 0.29 * (u - 1337)) / 53)
  }
  if (u > 1360) {
    // Charcoal slopes between the moat and the ice, with a low saddle
    // behind the Tree Man and a higher bank to the right of the blade.
    const drift = 8 * Math.sin(u * 0.043)
    rise +=
      1.94 * knoll((u - 1530) / 64, (v - 421 + 0.16 * (u - 1530) + drift) / 39) +
      // Break the ridge behind the lantern. Its terrace, the shield
      // and the landing between the two courts need level foundations.
      2.87 *
        knoll((u - 1640) / 119, (v - 391 + 0.23 * (u - 1640) + drift) / 48) *
        step((v - 343) / 34) *
        (1 - step((u - 1660) / 48)) +
      3.8 * knoll((u - 1873) / 91, (v - 408 + 0.19 * (u - 1841) + drift) / 98) +
      2.41 * knoll((u - 1827) / 102, (v - 567 - 0.32 * (u - 1827)) / 63)
  }
  return rise
}
