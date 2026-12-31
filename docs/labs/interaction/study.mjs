// Isolated feasibility test. No gameplay code imports this module.
import R from '@dimforge/rapier3d-compat'
import { assign, createActor, createMachine } from 'xstate'
import { DEFAULT_QUERY_FILTER, findPath, FindPathResultFlags } from 'navcat'
import { generateSoloNavMesh } from 'navcat/blocks'
import { height, views } from '../../../src/world/map.js'

function check(ok, message) {
  if (!ok) throw Error(message)
}

// Sample the garden height field south of the riders. The obstacle is a test
// fixture, not a reconstruction of a prop. Both engines use the same samples.
const cx = views.circle.x
const cz = views.circle.z + 4
const point = (x, z) => [x, height(cx + x, cz + z), z]
const positions = [],
  triangles = [],
  walking = [],
  sealed = []
for (let j = 0; j <= 40; j++) {
  for (let i = 0; i <= 50; i++) {
    positions.push(...point(i / 5 - 5, j / 5 - 4))
    if (j === 40 || i === 50) continue
    const n = j * 51 + i
    const quad = [n, n + 51, n + 1, n + 1, n + 51, n + 52]
    triangles.push(...quad)
    const outside = i < 22 || i >= 28
    if (outside) sealed.push(...quad)
    if (outside || j < 14 || j >= 26) walking.push(...quad)
  }
}
const vertices = new Float32Array(positions)
function pathToSlot(indices) {
  const { navMesh } = generateSoloNavMesh(
    { positions: vertices, indices: new Uint32Array(indices) },
    {
      cellSize: 0.1,
      cellHeight: 0.05,
      walkableRadiusWorld: 0.3,
      walkableRadiusVoxels: 3,
      walkableClimbWorld: 0.3,
      walkableClimbVoxels: 6,
      walkableHeightWorld: 1.8,
      walkableHeightVoxels: 36,
      walkableSlopeAngleDegrees: 45,
      borderSize: 0,
      minRegionArea: 8,
      mergeRegionArea: 20,
      maxSimplificationError: 1,
      maxEdgeLength: 12,
      maxVerticesPerPoly: 5,
      detailSampleDistance: 0.6,
      detailSampleMaxError: 0.05,
    }
  )
  const result = findPath(navMesh, point(-3, 0), point(3, 0), [0.4, 0.5, 0.4], DEFAULT_QUERY_FILTER)
  // Navcat also reports success when it can reach only part of the path.
  return result.success && (result.flags & FindPathResultFlags.COMPLETE_PATH) !== 0
    ? result.path.map((p) => p.position)
    : null
}
const route = pathToSlot(walking)
const blocked = pathToSlot(sealed)
check(route && route.length > 2, 'no detour')
check(blocked === null, 'incomplete path accepted')

// The prop owns the interaction. An NPC and a visitor send identical events.
const near = ({ context, event }) => event.by === context.owner && event.gap < 0.03
export const interaction = createMachine({
  id: 'fruit',
  initial: 'idle',
  context: { owner: null },
  states: {
    idle: {
      entry: assign({ owner: null }),
      on: {
        CLAIM: {
          guard: ({ event }) => !!event.route,
          target: 'reserved',
          actions: assign({ owner: ({ event }) => event.by }),
        },
      },
    },
    reserved: {
      on: {
        TOUCH: { guard: near, target: 'held' },
        CANCEL: { guard: ({ context, event }) => context.owner === event.by, target: 'idle' },
      },
    },
    held: {
      on: {
        GIVE: { guard: near, actions: assign({ owner: ({ event }) => event.to }) },
        RELEASE: {
          guard: ({ context, event }) => event.by === context.owner,
          target: 'falling',
          actions: assign({ owner: null }),
        },
      },
    },
    falling: { on: { IMPACT: 'landed' } },
    landed: { on: { RESET: 'idle' } },
  },
})

await R.init()
const dt = 1 / 60
export function run(pause, samples) {
  const sim = new R.World({ x: 0, y: -12, z: 0 })
  sim.timestep = dt
  const queue = new R.EventQueue(true)
  const floor = sim.createCollider(
    R.ColliderDesc.trimesh(vertices, new Uint32Array(triangles), R.TriMeshFlags.FIX_INTERNAL_EDGES)
  )
  const block = sim.createCollider(R.ColliderDesc.cuboid(0.6, 2, 1.2).setTranslation(0, 1, 0))
  const hand = (x, z) => ({ x, y: height(cx + x, cz + z) + 1, z })
  const source = hand(-3, 0)
  const body = sim.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(source.x, source.y, source.z)
  )
  const ball = sim.createCollider(
    R.ColliderDesc.ball(0.08).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
    body
  )
  const prop = createActor(interaction).start()
  const send = (type, by, data = {}) => prop.send({ type, by, ...data })
  const owner = () => prop.getSnapshot().context.owner
  const state = () => prop.getSnapshot().value
  send('CLAIM', 'visitor', { route: blocked })
  check(state() === 'idle', "expected state() = 'idle'")
  send('CLAIM', 'visitor', { route })
  send('CANCEL', 'visitor')
  check(owner() === null, 'expected owner() = null')
  send('CLAIM', 'carrier', { route })
  send('CLAIM', 'visitor', { route })
  send('TOUCH', 'visitor', { gap: 0 })
  check(state() === 'reserved', "expected state() = 'reserved'")
  send('TOUCH', 'carrier', { gap: 0 })
  check(state() === 'held', "expected state() = 'held'")
  const radius = 0.3
  const capsule = new R.Capsule(0.55, radius)
  const rotation = { x: 0, y: 0, z: 0, w: 1 }
  let length = 0
  for (let k = 1; k < route.length; k++) {
    const [x, , z] = route[k - 1],
      dx = route[k][0] - x,
      dz = route[k][2] - z
    length += Math.hypot(dx, dz)
    const steps = Math.ceil(Math.hypot(dx, dz) / (1.2 * dt))
    for (let j = 1; j <= steps; j++) {
      const p = hand(x + (j * dx) / steps, z + (j * dz) / steps)
      check(!block.intersectsShape(capsule, p, rotation), 'carrier entered obstacle')
      body.setNextKinematicTranslation(p)
      sim.step(queue)
    }
  }
  const pass = (p) => {
    const a = body.translation()
    const gap = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z)
    send('GIVE', 'carrier', { to: 'visitor', gap })
  }
  pass(hand(3.2, 0))
  check(owner() === 'carrier', "expected owner() = 'carrier'")
  pass(hand(3, 0))
  check(owner() === 'visitor', "expected owner() = 'visitor'")
  send('RELEASE', 'carrier')
  check(state() === 'held', "expected state() = 'held'")
  send('RELEASE', 'visitor')
  check(state() === 'falling', "expected state() = 'falling'")
  check(owner() === null, 'expected owner() = null')
  body.setBodyType(R.RigidBodyType.Dynamic, true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  const impacts = []
  let tick = 0
  function frame(still) {
    if (still) return
    sim.step(queue)
    tick++
    samples?.push({ ...body.translation() })
    queue.drainCollisionEvents((a, b, started) => {
      if (!started || state() !== 'falling') return
      if (![a, b].includes(floor.handle) || ![a, b].includes(ball.handle)) return
      impacts.push({ tick, ...body.translation() })
      send('IMPACT')
    })
  }
  while (tick < 60) {
    if (pause && tick === 6) {
      const frozen = body.translation()
      for (let i = 0; i < 90; i++) frame(true)
      const now = body.translation()
      check(now.x === frozen.x && now.y === frozen.y && now.z === frozen.z, 'drift while paused')
      check(state() === 'falling', "expected state() = 'falling'")
    }
    frame(false)
  }
  check(state() === 'landed', "expected state() = 'landed'")
  check(impacts.length === 1, 'expected impacts.length = 1')
  send('RESET')
  check(state() === 'idle', "expected state() = 'idle'")
  prop.stop()
  queue.free()
  sim.free()
  return { routeMetres: length, impact: impacts[0] }
}
export const report = run(false)
const paused = run(true)
for (const key of ['tick', 'x', 'y', 'z']) {
  check(report.impact[key] === paused.impact[key], 'impact changed after pause: ' + key)
}
console.log('OK • contested slot, cancellation, blocked path, transfer, drop, pause', report)

export { route, blocked, vertices, triangles, point }
