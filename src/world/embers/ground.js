import * as T from 'three'
import { terrainY } from '../grove.js'
import { pivot } from '../rig.js'

const p = new T.Vector3(),
  m = new T.Matrix4()
const soles = new WeakMap()
// Reuse the plantar surface in bind coordinates. Full and mobile poses
// have different topology and must not share their samples.
function samples(g, foot) {
  if (!soles.has(g)) soles.set(g, new Map())
  const cached = soles.get(g)
  if (!cached.has(foot)) {
    const { position, joints } = g.attributes,
      points = []
    for (let i = 0; i < position.count; i++)
      if (joints.getX(i) === foot && position.getY(i) < 0.039)
        points.push(new T.Vector3().fromBufferAttribute(position, i))
    cached.set(foot, points)
  }
  return cached.get(foot)
}

export function seatFoot(a, leg, step) {
  const { ankle, thigh } = leg
  const sole = a.b[thigh + 2],
    world = a.o.matrixWorld,
    scale = a.o.scale.y
  const x = ankle[0] + (step?.x || 0),
    z = ankle[2] + (step?.z || 0)
  const level = (x, z) => {
    p.set(x, 0, z).applyMatrix4(world)
    return (terrainY(a.bank, p.x, p.z) - world.elements[13]) / scale
  }
  const pitch = Math.atan2(level(x, z - 0.07) - level(x, z + 0.07), 0.14)
  const roll = Math.atan2(level(x + 0.052, z) - level(x - 0.052, z), 0.104)
  const floor = level(x, z)
  const air = step?.lift || 0
  pivot(sole, a.b[0], ankle, pitch + (step?.pitch || 0), 0, roll, step?.x || 0, floor, step?.z || 0)
  m.multiplyMatrices(world, sole)
  let gap = Infinity
  for (const q of samples(a.o.geometry, thigh + 2)) {
    p.copy(q).applyMatrix4(m)
    gap = Math.min(gap, p.y - terrainY(a.bank, p.x, p.z))
  }
  if (Number.isFinite(gap)) sole.elements[13] += (0.001 - gap) / scale + air
  if (a.pose === 'kneel') return level(leg.knee[0], leg.knee[2])
}
