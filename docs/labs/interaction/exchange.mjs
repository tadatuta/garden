import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { createActor } from 'xstate'
import { person } from '../../../src/world/people.js'
import { plant, expression } from '../../../src/world/acting.js'
import { blink, pivot, pulse } from '../../../src/world/rig.js'
import { detail } from '../../../src/forms.js'
import { interaction, route, vertices, triangles, point } from './study.mjs'
const V = T.Vector3,
  M = T.Matrix4,
  Q = T.Quaternion
const Y = new V(0, 1, 0)
export const radius = 0.103,
  takeAt = 3.65,
  releaseAt = 7,
  end = 9.5
export const ground = (x, z) => point(x, z)[1]
const v = (p) => new V(...p)
const ease = T.MathUtils.smootherstep
const basis = (dir, up) => {
  dir.normalize()
  up.addScaledVector(dir, -dir.dot(up)).normalize()
  return new M().makeBasis(dir, up, new V().crossVectors(dir, up))
}

// Mount the palm by its actual wrist and inside normal. Find the vertical
// support from the skinned hand vertices rather than the wrist centre.
function socket(o, side) {
  const arm = o.actor.body.arms.find((a) => a.d === side)
  const { d, wrist, elbow, id } = arm
  const dir = v(wrist).sub(v(elbow)).normalize()
  const rest = basis(dir, new V(-d, 0, 0.18).applyAxisAngle(dir, -0.07 * d))
  const world = basis(new V(-d, -0.12, 0), Y.clone()).multiply(rest.invert())
  const { position: p, joints: j } = o.geometry.attributes
  const points = []
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) !== id + 2) continue
    const a = new V().fromBufferAttribute(p, i).sub(v(wrist)).applyMatrix4(world)
    a.x += side * 0.174
    points.push(a)
  }
  function surface(roll) {
    let height = 0
    for (const a of points) {
      const h = radius ** 2 - (a.x - roll) ** 2 - a.z ** 2
      if (h >= 0) height = Math.max(height, a.y + Math.sqrt(h))
    }
    return height
  }
  return { arm, world: new Q().setFromRotationMatrix(world), height: surface(0), surface }
}
export function makePeople(lite = false) {
  detail(lite)
  const w = { scene: new T.Scene(), paints: [], flesh: new T.MeshBasicMaterial(), block() {} }
  const pair = [-1, 1].map((s) => {
    const o = person(
      w,
      s < 0 ? 938 : 952,
      528,
      1,
      0,
      'stand',
      s < 0 ? 1 : 0,
      0,
      0,
      0,
      s > 0,
      false,
      s < 0 ? 'carrier' : 'guest'
    )
    o.scale.setScalar(1)
    o.actor.socket = socket(o, s)
    o.actor.side = s
    o.frustumCulled = false
    return o.actor
  })
  detail(false)
  w.flesh.dispose()
  return pair
}
const rootX = (s, u) => (s < 0 ? -1.58 + 1.04 * u : 0.54)
function step(t, leg) {
  // Two full steps plus the closing half step. Feet hold their ground
  // positions between swings even as the pelvis advances.
  const back = leg.ankle[2] < 0
  const spans = back
    ? [
        [0.25, 0.97, 0.44],
        [1.61, 2.26, 0.56],
      ]
    : [
        [0.91, 1.68, 0.77],
        [2.18, 2.57, 0.23],
      ]
  let u = 0,
    lift = 0
  for (const [a, b, d] of spans) {
    const f = ease(t, a, b)
    u += f * d
    lift += Math.sin(Math.PI * f)
  }
  return { u, lift }
}
function lay(m, rest, target, rotation) {
  m.makeRotationFromQuaternion(rotation)
  m.setPosition(target.clone().sub(v(rest).applyQuaternion(rotation)))
}

export function pose(
  pair,
  t,
  attention = 0,
  eye = new V(0, 2.6, 3),
  seconds = t,
  miss = false,
  impact = 0
) {
  const legs = pair[0].body.legs.map((l) => step(t, l))
  const stride = (legs[0].u + legs[1].u) / 2
  const offer = miss ? 1 - ease(t, 3.86, 5.3) : 1
  const extend = ease(t, 2.36, 3.36) * offer,
    receive = ease(t, 2.66, 3.6) * (miss ? 0.65 * offer : 1)
  const away = miss ? 0 : ease(t, 4, 5.16)
  const lower = miss ? 0 : ease(t, 5.65, 6.83),
    roll = miss ? 0 : ease(t, 6.68, 7.32)
  const centre = new V(
    rootX(-1, stride) + 0.335 + 0.205 * extend + 0.155 * away,
    2.32 + 0.074 * extend - 0.14 * lower + 0.012 * Math.sin(t * 4) * (1 - extend),
    0.382 - 0.035 * extend + 0.071 * away
  )
  const slip = 0.104 * roll
  centre.x -= slip
  const rise = pair[1].socket.height - pair[1].socket.surface(-slip)
  centre.y -= rise
  for (const a of pair) {
    const {
      o,
      b,
      side: s,
      body: { face, hips, pelvis, arms },
      socket,
    } = a
    const carrier = s < 0
    const x = rootX(s, stride),
      angle = carrier ? 1.37 - 0.22 * ease(t, 1.2, 2.56) : -1.17
    const walk = carrier ? legs[0].lift + legs[1].lift : 0
    const bob = Math.sin(2.4 * seconds + (carrier ? 0 : 2))
    o.position.set(x, ground(x, 0) - 0.016 - 0.019 * walk, 0)
    o.rotation.y = angle
    o.updateMatrixWorld(true)
    const hip = [hips, pelvis, 0]
    pivot(b[1], b[0], hip, 0.006, 0.035 * walk, 0.007 * bob)
    const bow =
      0.011 * bob + 0.07 * pulse(t, 2.5, 3.52, 4.03, 5.5) + (miss ? 0 : 0.115 * ease(t, 6.5, 7.6))
    pivot(b[2], b[1], hip, bow, -s * 0.06, 0.012 * bob, 0, 0.005 * bob)
    b[31].elements[7] = bob
    const [hx, hy, hz] = face.origin
    const head = v(face.origin).applyMatrix4(o.matrixWorld)
    const glance = eye.clone().sub(head).applyAxisAngle(Y, -angle)
    const target = T.MathUtils.clamp(Math.atan2(glance.x, glance.z), -0.93, 0.93)
    const observe = attention * (carrier ? 0.92 : 1)
    const recoil = impact ? pulse(t - impact / 60, carrier ? 0.085 : 0.025, 0.19, 0.24, 0.61) : 0
    const inspect = pulse(t, 2.38, 3.2, 4.1, 4.96) + (miss ? 0 : ease(t, 6.1, 7.62))
    const nod = (carrier ? 0.068 : -0.05) * pulse(t, 4.2, 4.6, 4.75, 5.22)
    const turn = T.MathUtils.lerp(-s * (0.35 - 0.36 * inspect) + 0.037 * bob, target, observe)
    const pitch = T.MathUtils.lerp(
      0.034 + 0.44 * inspect + (miss ? 0 : 0.28 * ease(t, 6.92, 7.6)) + nod - 0.077 * recoil,
      -Math.atan2(glance.y, Math.hypot(glance.x, glance.z)),
      observe
    )
    pivot(
      b[3],
      b[2],
      [hx, hy - 0.108, hz - 0.018],
      pitch - bow - face.angles[0],
      turn - face.angles[1],
      s * 0.035 * bob
    )
    expression(
      b,
      face,
      Math.max(blink(seconds, carrier ? 4 : 9), recoil * 0.82),
      0.36 * turn,
      -0.64 * inspect,
      0.36 * observe + 0.28 * recoil,
      (miss ? -0.13 : 0.56) * pulse(t, 3.7, 4.53, 5.3, 6.1),
      0.27 * observe + 0.38 * recoil,
      0.06 * (1 + bob),
      s * 0.15
    )
    for (const [i, { hip, knee, ankle, thigh }] of a.body.legs.entries()) {
      const { u, lift } = carrier ? legs[i] : { u: 1, lift: 0 }
      const foot = v(ankle).applyAxisAngle(Y, angle)
      foot.x += rootX(s, u)
      foot.y += ground(foot.x, foot.z) + 0.087 * lift
      lay(
        b[thigh + 2],
        ankle,
        o.worldToLocal(foot),
        new Q().setFromAxisAngle(new V(1, 0, 0), lift * 0.18)
      )
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], undefined, true)
    }
    const reach = carrier ? (miss ? 1 : 1 - ease(t, 3.96, 5.02)) : receive * (1 - ease(t, 7.15, 8.3))
    for (const arm of arms) {
      const { shoulder, elbow, wrist, id, finger, d } = arm
      const hand = b[id + 2]
      const rest = v(wrist).applyMatrix4(b[2])
      rest.x += d * 0.058
      rest.z += 0.045 + 0.095 * walk * (carrier ? 1 : -1)
      const twist = new Q().setFromRotationMatrix(b[2])
      if (arm === socket.arm) {
        const support = centre.clone()
        support.x += s * 0.174 + slip
        support.y += rise - socket.height
        if (carrier && !miss) {
          support.x -= 0.26 * ease(t, 3.88, 4.85)
          support.y -= 0.16 * ease(t, 3.72, 4.38)
        } else if (!carrier) {
          support.x += 0.18 * (1 - receive) + 0.11 * ease(t, 6.99, 7.28)
          support.y -= 0.15 * (1 - receive) + 0.13 * ease(t, 7, 7.24)
        }
        const target = o.worldToLocal(support)
        rest.lerp(target, reach)
        twist.slerp(o.quaternion.clone().invert().multiply(socket.world), reach)
        a.contact = rest
          .clone()
          .applyMatrix4(o.matrixWorld)
          .add(new V(-s * 0.174, socket.height, 0))
        a.reach =
          rest.distanceTo(v(shoulder).applyMatrix4(b[2])) -
          v(shoulder).distanceTo(v(elbow)) -
          v(wrist).distanceTo(v(elbow))
      }
      lay(hand, wrist, rest, twist)
      plant(b, id, shoulder, elbow, wrist, b[2], hand, [d * 0.55, -1, -0.38])
      b[finger].copy(hand)
    }
  }
  return centre
}

export function exchange(lite = false) {
  const pair = makePeople(lite)
  const sim = new R.World({ x: 0, y: -12, z: 0 })
  sim.timestep = 1 / 60
  const floor = sim.createCollider(
    R.ColliderDesc.trimesh(vertices, new Uint32Array(triangles), R.TriMeshFlags.FIX_INTERNAL_EDGES)
  )
  const events = new R.EventQueue(true)
  const body = sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setCcdEnabled(true))
  const ball = sim.createCollider(
    R.ColliderDesc.ball(radius)
      .setFriction(0.8)
      .setRestitution(0.17)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
    body
  )
  const fruit = new V(),
    rotation = new Q()
  let prop, tick, impact, gap, miss
  const state = () => prop.getSnapshot()
  const send = (type, by, data = {}) => prop.send({ type, by, ...data })
  function reset(refuse = false) {
    miss = refuse
    prop?.stop()
    prop = createActor(interaction).start()
    tick = 0
    impact = 0
    gap = undefined
    fruit.copy(pose(pair, 0))
    body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
    body.setRotation(rotation.identity(), true)
    body.setTranslation(fruit, true)
    body.setNextKinematicTranslation(fruit)
    body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    send('CLAIM', 'carrier', { route })
    send('TOUCH', 'carrier', { gap: fruit.distanceTo(pair[0].contact) })
  }
  function advance(attention = 0, eye, seconds) {
    if (tick >= end * 60) return
    tick++
    const t = tick / 60
    const target = pose(pair, t, attention, eye, seconds, miss, impact)
    if (tick === takeAt * 60) {
      gap = Math.max(...pair.map((a) => target.distanceTo(a.contact)))
      send('GIVE', 'carrier', { to: 'visitor', gap })
      miss = state().context.owner !== 'visitor'
    }
    if (!miss && tick === releaseAt * 60) {
      send('RELEASE', 'visitor')
      body.setBodyType(R.RigidBodyType.Dynamic, true)
      body.setLinvel({ x: -0.61, y: -0.12, z: 0.3 }, true)
      body.setAngvel({ x: 2, y: 1, z: 5 }, true)
    }
    if (miss || t < releaseAt) body.setNextKinematicTranslation(target)
    sim.step(events)
    events.drainCollisionEvents((a, b, start) => {
      if (start && !impact && [a, b].includes(floor.handle) && [a, b].includes(ball.handle)) {
        impact = tick
        send('IMPACT')
      }
    })
    fruit.copy(body.translation())
    rotation.copy(body.rotation())
  }
  reset()
  return {
    pair,
    fruit,
    rotation,
    advance,
    reset,
    state,
    get time() {
      return tick / 60
    },
    get impact() {
      return impact
    },
    get missed() {
      return miss && gap != null
    },
    get gap() {
      return gap
    },
    dispose() {
      prop.stop()
      events.free()
      sim.free()
    },
  }
}
