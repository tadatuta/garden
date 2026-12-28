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
  return (u, v) => {
    let bank = 8
    for (const { a, b, start, dx, dz, change, inv } of segments) {
      const x = (u - a) * 0.08,
        z = (v - b) * 0.12
      const t = clamp((x * dx + z * dz) * inv)
      bank = Math.min(bank, Math.hypot(x - t * dx, z - t * dz) - start - t * change)
    }
    return bank
  }
}

const west = channel(
  [805, 217, 1.06],
  [827, 237, 1.32],
  [825, 256, 1.81],
  [856, 280, 3.17],
  [901, 302, 4.2]
)
const east = channel(
  [1025, 215, 1.12],
  [1008, 233, 1.12],
  [1007, 250, 1.86],
  [979, 281, 3.21],
  [926, 302, 4.35]
)
// The traced channels disappear behind stone. Continue their beds up
// the east arch of the blue bud and beneath the crescent palace.
const budSpring = channel([827, 186, 1.24], [827, 237, 1.32])
const crescentSpring = channel([1011, 195, 1.06], [1008, 233, 1.12])
// The two lateral arms narrow behind the flanking palaces.
const across = channel(
  [456, 316, 1.29],
  [532, 324, 1.75],
  [661, 317, 2.33],
  [744, 321, 1.98],
  [891, 312, 3.72],
  [1018, 315, 3.27],
  [1117, 324, 2.3],
  [1255, 318, 1.83],
  [1345, 310, 1.66]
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
  if (v > 150 && v < 260 && u > 755 && u < 1080)
    bank = Math.min(bank, budSpring(u, v), crescentSpring(u, v))
  if (u > 390 && u < 1410 && v > 170 && v < 375) {
    if (v > 256) bank = Math.min(bank, across(u, v))
    if (u > 726 && u < 1108 && v < 355) bank = Math.min(bank, west(u, v), east(u, v))
  }
  if (u > 1320 && v > 432 && v < 603) {
    // Keep dry earth at the foot of the ewer, beyond the runners.
    const apron = step((u - 1650) / 60) * (1 - step((v - 481) / 16))
    bank = Math.min(bank, shallows(u, v) + 5 * apron)
  }
  return bank
}

// A spur under the berry ends in a point in front of the glass sphere.
// The water goes round it on the west, past the large birds.
export function coveBed(u, v, floor) {
  if (u < 390 || u > 610 || v < 600 || v > 814) return floor
  return floor - (floor + 0.48) * step((1.72 - throat(u, v)) / 2.31)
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
  // Leave a dry saddle under the smaller western arch. The adjoining
  // hill continues on both sides and rises again beyond the rear exit.
  if (u > 695 && u < 769 && v > 160 && v < 270)
    rise *= step((Math.hypot((u - 732) / 36, (v - 215) / 54) - 0.44) / 0.56)
  // The spring climbs onto a shallow shelf at the far end of the wet arch.
  if (u > 780 && u < 874 && v > 135 && v < 245)
    rise *= step((Math.hypot((u - 827) / 46, (v - 190) / 54) - 0.34) / 0.66)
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
