import { valley, hills, floodplain, coveBed } from './relief.js'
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
import { throneScale, harpScale, reedScale, wheelScale, luteScale } from './stature.js'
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
// A 190-unit standing figure, from the crown to the turn of the hem.
export const meetingScale = 0.00945
export const meetingU = U(-53.25)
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
  // The two sitters rest on either side of the standing figure. Centre
  // the low fold on a terrain vertex so the collision mesh and visible
  // ground share the same two slopes, even in the light profile.
  const dx = x - X(meetingU)
  const dz = Math.abs(z - Z(830))
  const reach = Math.abs(dx)
  const bankHeight = dx < 0 ? 0.338 : 0.301
  const riseToSeat = clamp(reach / 0.75) * (1 - clamp((reach - 0.75) / 0.75))
  const terrace = 1.54 + riseToSeat * bankHeight
  const blend = clamp((3.45 - reach) / 1.95) * clamp((2.43 - dz) / 2.15)
  const floor =
    grapeBank(x, z) +
    2.92 * ridge +
    1.04 * bankShelf -
    0.48 +
    (0.48 + valley(u, v, h)) * clamp((bank + 1.25 + rough * 0.74) / 3.55) +
    edge * 6
  // Flat lip at the foot of the descent, above the southern pond.
  const lip = clamp((3.6 - Math.abs(z - 49.9)) * 0.68)
  return coveBed(u, v, floor) + (1.24 - floor) * lip + (terrace - floor) * blend
}
export const base = (u, v) => height(X(u), Z(v))
export const bounds = { xmin: -73, xmax: 73, zmin: -58, zmax: 106 }
export const local = (u, v) => [X(u), base(u, v), Z(v)]
export const views = {}
function vantage(name, u, v, to, at, pitch = 0.09) {
  return { name, u, v, x: X(u), z: Z(v), yaw: Math.atan2(X(u) - X(to), Z(v) - Z(at)), pitch }
}
// Portraits of the first people are shot from the path, with the
// same eye height, gravity and collision capsule as the whole walk.
function studyOnFoot(angle, ...args) {
  const point = vantage(...args)
  return { ...point, portraitAngle: angle, y: height(point.x, point.z) + 1.61 }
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
const lenses = { vantage, study, portraitView, studyOnFoot, roadside, meetingU }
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
// Carry close views along with their subject. Where the new vantage
// lies below landing height, use a standing observer and tilt towards
// the same spot instead of dropping the player through the floor.
function refit(points, names, u, v, s, offset = 0) {
  const floor = base(u, v)
  for (const name of names.split(' ')) {
    const p = points[name]
    const original = p.y ?? base(p.u, p.v) + 1.61
    const dist = Math.max(1, Math.hypot(p.x - X(u), p.z - Z(v)))
    p.u = u + (p.u - u) * s
    p.v = v + (p.v - v) * s
    p.x = X(p.u)
    p.z = Z(p.v)
    p.y = floor + (original - floor) * s + offset
    const bank = base(p.u, p.v)
    if (p.y < bank + 2.77) {
      p.pitch = Math.atan(Math.tan(p.pitch) + (p.y - bank - 1.61) / (s * dist))
      p.y = bank + 1.61
      delete p.flight
    }
  }
}
refit(
  closeUps.throne,
  'bill bail sash silk rest ewers kettle catch crook flock curtain grasp descent mirror brow coins shell pit undertow',
  1718,
  835,
  throneScale
)
refit(closeUps.music, 'drum reed shawm claw smoke hatch player under ears pipe', 1594, 759, reedScale)
refit(closeUps.music, 'strings tension', 1459, 729, harpScale)
refit(closeUps.music, 'triangle bowl load', 1540, 758, wheelScale)
refit(closeUps.music, 'cinder frets', 1414, 757, luteScale, 0.41 * (1 - luteScale))
