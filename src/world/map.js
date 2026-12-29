import { valley, hills, floodplain, coveBed, riverBeach } from './relief.js'
import { descent } from './descent.js'
import riversView from './views/rivers.js'
import crystalView from './views/crystal.js'
import sourceView from './views/source.js'
import horizonView from './views/horizon.js'
import fireView from './views/fire.js'
import creationView from './views/creation.js'
import animalsView from './views/animals.js'
import treemanView from './views/treeman.js'
import musicView from './views/music.js'
import throneView from './views/throne.js'
import diceView from './views/dice.js'
import circleView from './views/circle.js'
import spiralView from './views/spiral.js'
import musselView from './views/mussel.js'
import eggView from './views/egg.js'
import dewView from './views/dew.js'
import rookeryView from './views/rookery.js'
import fruitView from './views/fruit.js'
import amberView from './views/amber.js'
import nightbirdView from './views/nightbird.js'
import strawberryView from './views/strawberry.js'
import caveView from './views/cave.js'
import blueView from './views/blue.js'
import { clamp, fb } from '../paint.js'
// Positions are registered on the 1800 × 1024 atlas. Ground distances are
// stretched along the direction of travel to unfold the painted perspective.
export const X = (u) => (u - 900) * 0.08,
  Z = (v) => (v - 590) * 0.12
export const U = (x) => x / 0.08 + 900,
  V = (z) => z / 0.12 + 590
export const pond = [
  [208, 535, 157, 81],
  [54, 425, 57, 78],
  [303, 957, 140, 52],
  [913, 449, 134, 27],
  [601, 659, 190, 71],
  [711, 635, 188, 39],
  [540, 750, 114, 53],
  [1603, 552, 248, 74],
  [1547, 231, 191, 34],
]
// The three figures share one atlas frame, including their hand contact.
export const meetingScale = 0.044
export const meetingU = 230
// A fold of the foreground meadow cuts across the grape bearer below
// the chin. Keep the back foot of the slope clear of his toes and the
// right shoulder of the mound clear of the flower bearer's stance.
function grapeBank(x, z) {
  if (x <= -29.25 || x >= -23.25 || z <= 34.75 || z >= 40) return 0
  const ease = (a) => a * a * (3 - 2 * a)
  const back = ease(clamp((z - 35.31) / 1.53))
  const front = ease(clamp((40 - z) / 3.19))
  const left = ease(clamp((x + 29.25) / 3.56))
  const right = ease(clamp((-23.4 - x) / 1.63))
  return 3.94 * left * right * back * front
}
export function height(x, z) {
  const u = U(x),
    v = V(z)
  const rough = fb(x * 0.104, z * 0.104)
  const edge = clamp((Math.abs(x) - 70) / 15)
  if (z >= 52) {
    const t = clamp((z - 52) / 4)
    return descent(x, z, rough) + edge * 6 * t * t * (3 - 2 * t)
  }
  let bank = 8
  for (const [a, b, w, d] of pond) {
    if (Math.abs(v - b) > d + 52 || Math.abs(u - a) > w + 67) continue
    // Wide, shallow basins must not end in an abrupt rectangular step.
    const margin = Math.min((w + 67 - Math.abs(u - a)) / 42, (d + 52 - Math.abs(v - b)) / 30)
    const weight = clamp(margin)
    const shore = (Math.hypot((u - a) / w, (v - b) / d) - 1) * Math.min(w * 0.08, d * 0.12)
    bank = Math.min(bank, shore + 3.55 * (1 - weight) ** 2 * (1 + 2 * weight))
  }
  bank = floodplain(u, v, bank)
  const rise = clamp((-z - 43) / 21)
  const h =
    0.87 +
    hills(u, v) +
    0.81 * rough +
    0.22 * fb(x * 0.32, z * 0.32) +
    rise * (4.1 + fb(x * 0.067, z * 0.052) * 3)
  const ridge = clamp((12 - Math.abs(x + 23)) * 0.26) * clamp((4 - z) * 0.21) * clamp((z + 9) * 0.21)
  const bankShelf =
    clamp((10 - Math.abs(x + 26)) * 0.4) * clamp((z - 10.8) * 0.25) * clamp((21 - z) * 0.26)
  // Keep both banks under the seated and kneeling figures.
  const dais = clamp((4.5 - Math.abs(z - Z(830))) * 0.39)
  const seat =
    1.71 * Math.exp(-(((x + 57.45) / 1.91) ** 2)) + 1.4 * Math.exp(-(((x + 50.12) / 1.04) ** 2))
  const floor =
    seat * dais +
    grapeBank(x, z) +
    2.92 * ridge +
    1.04 * bankShelf -
    0.48 +
    (0.48 + valley(u, v, h)) * clamp((bank + 1.25 + rough * 0.74) / 3.55) +
    edge * 6
  // Beyond the last walkable rise the painted sky descends almost
  // to the foot of the spires. Roll the northwest corner away behind
  // the grove, retaining the full height at the two cave mouths.
  if (x < -36 && z < -49) {
    const edge = clamp((-x - 36) / 7)
    const back = clamp((-z - 52) / 15)
    const corner = clamp((-x - 71) / 10) * clamp((-z - 49) / 8)
    const fall = Math.max(back, corner)
    return floor + (1.37 + 0.37 * rough - floor) * edge * fall * fall * (3 - 2 * fall)
  }
  // Flat lip at the foot of the descent, above the southern pond.
  const lip = clamp((3.6 - Math.abs(z - 49.9)) * 0.68)
  return coveBed(u, v, riverBeach(u, v, floor)) + (1.24 - floor) * lip
}
export const base = (u, v) => height(X(u), Z(v))
export const bounds = { xmin: -73, xmax: 73, zmin: -58, zmax: 106 }
export const local = (u, v) => [X(u), base(u, v), Z(v)]
export const views = {}
function vantage(name, u, v, to, at, pitch = 0.09) {
  return { name, u, v, x: X(u), z: Z(v), yaw: Math.atan2(X(u) - X(to), Z(v) - Z(at)), pitch }
}
export function view(key, ...args) {
  views[key] = vantage(...args)
}
// At walking height the painted faces are several metres overhead.
// These optional portrait views open in flight at the sitter's eye level.
function portraitView(name, u, v, to, at, elevation, pitch, anchorU = 230, anchorV = 830) {
  return { ...vantage(name, u, v, to, at, pitch), flight: true, y: base(anchorU, anchorV) + elevation }
}
function study(degrees, name, u, v, to, at, height, pitch, anchorU = 1483, anchorV = 936) {
  return { ...portraitView(name, u, v, to, at, height, pitch, anchorU, anchorV), portraitAngle: degrees }
}
function roadside(degrees, name, u, v, to, at, pitch) {
  return { ...vantage(name, u, v, to, at, pitch), y: base(u, v) + 1.61, portraitAngle: degrees }
}
const lenses = { vantage, study, portraitView, roadside }
const cameras = {
  rivers: riversView(lenses),
  crystal: crystalView(lenses),
  source: sourceView(lenses),
  horizon: horizonView(lenses),
  fire: fireView(lenses),
  creation: creationView(lenses),
  animals: animalsView(lenses),
  treeman: treemanView(lenses),
  music: musicView(lenses),
  throne: throneView(lenses),
  dice: diceView(lenses),
  circle: circleView(lenses),
  spiral: spiralView(lenses),
  mussel: musselView(lenses),
  egg: eggView(lenses),
  dew: dewView(lenses),
  rookery: rookeryView(lenses),
  fruit: fruitView(lenses),
  amber: amberView(lenses),
  nightbird: nightbirdView(lenses),
  strawberry: strawberryView(lenses),
  cave: caveView(lenses),
  blue: blueView(lenses),
}
export const closeUps = {
  fire: cameras.fire.close,
  circle: cameras.circle.close,
  dice: cameras.dice.close,
  throne: cameras.throne.close,
  treeman: cameras.treeman.close,
  music: cameras.music.close,
  crystal: cameras.crystal.close,
  blue: cameras.blue.close,
  amber: cameras.amber.close,
  rivers: cameras.rivers.close,
  source: cameras.source.close,
  animals: cameras.animals.close,
  strawberry: cameras.strawberry.close,
  cave: cameras.cave.close,
  horizon: cameras.horizon.close,
  creation: cameras.creation.close,
}
export function entrance(start, angle) {
  const variants = closeUps[start]
  return variants && Object.hasOwn(variants, angle) ? variants[angle] : views[start]
}
view('world', 'Три створки', 900, 1455, 900, 460, -0.37)
for (const [name, camera] of Object.entries(cameras)) views[name] = camera.main
