import R from '@dimforge/rapier3d-compat'
import { height } from './land.js'
import { clamp } from './paint.js'
export const ready = R.init()
export function walker(state, camera, spawn = { x: 0, z: 21 }) {
  const sim = new R.World({ x: 0, y: -12, z: 0 })
  const ground = state.height ?? height
  const floor = state.ground
  sim.createCollider(
    R.ColliderDesc.trimesh(
      floor.attributes.position.array,
      new Uint32Array(floor.index.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES
    )
  )
  for (const [x, z, r] of state.blocks)
    sim.createCollider(R.ColliderDesc.cylinder(6, r).setTranslation(x, 3, z))
  const body = sim.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(
      spawn.x,
      ground(spawn.x, spawn.z, state.zone) +
        (state.bounds || spawn.y || (state.zone === 1 && spawn.z < -26) ? 0.88 : 1.24),
      spawn.z
    )
  )
  const hull = sim.createCollider(R.ColliderDesc.capsule(0.54, 0.31), body)
  const motor = sim.createCharacterController(0.02)
  motor.enableSnapToGround(0.27)
  motor.setMaxSlopeClimbAngle(0.83)
  motor.setMinSlopeSlideAngle(0.92)
  sim.step()
  const step = 1 / 60
  let yaw = spawn.yaw ?? 0,
    pitch = spawn.pitch ?? 0.086,
    vx = 0,
    vz = 0,
    vy = 0,
    balance = 0,
    mileage = 0
  const keys = new Set()
  const stick = { x: 0, y: 0 }
  function turn(dx, dy) {
    yaw -= dx
    pitch = clamp(pitch - dy, -1.48, 1.48)
  }
  camera.rotation.order = 'YXZ'
  camera.position.set(spawn.x, spawn.y ?? ground(spawn.x, spawn.z, state.zone) + 1.61, spawn.z)
  function tick(dt) {
    const key = (k) => Number(keys.has(k))
    turn(
      (key('ArrowRight') - key('ArrowLeft')) * dt * 1.94,
      (key('ArrowDown') - key('ArrowUp')) * dt * 1.23
    )
    camera.rotation.set(pitch, yaw, 0)
    const x = key('KeyD') - key('KeyA') + stick.x,
      z = key('KeyS') - key('KeyW') + stick.y
    const quick = key('ShiftLeft') || key('ShiftRight')
    const speed = (quick ? 6.45 : 3.68) / Math.max(1, Math.hypot(x, z))
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    balance += dt
    while (balance >= step) {
      balance -= step
      const p = body.translation()
      const wet = p.y < 1
      if (!x && !z && Math.hypot(vx, vz) < 0.006 && motor.computedGrounded()) continue
      vx += ((x * cos + z * sin) * speed - vx) * 0.22
      vz += ((z * cos - x * sin) * speed - vz) * 0.22
      vy = Math.max(vy - 15 * step, -8)
      // Ease down to walking pace for viewing details at arm's length.
      const close =
        state.bounds && !quick && Math.hypot(p.x + 26, p.z - 8) < 9
          ? 1
          : !quick && state.zone === 1
            ? clamp((-p.z - 27) * 0.5) * clamp((9 - Math.abs(p.x)) * 0.5)
            : 0
      const k = step * (wet ? 0.69 : 1) * (1 - 0.43 * close)
      motor.computeColliderMovement(hull, { x: vx * k, y: vy * step, z: vz * k })
      if (motor.computedGrounded()) vy = -0.7
      const d = motor.computedMovement()
      const zz = p.z + d.z
      const tip = state.zone === 1 ? Math.min(0, zz + 15) * 0.55 : 0
      const dist = Math.hypot(p.x + d.x, zz - tip)
      if (state.bounds) {
        const { xmin, xmax, zmin, zmax } = state.bounds
        d.x = clamp(p.x + d.x, xmin, xmax) - p.x
        d.z = clamp(zz, zmin, zmax) - p.z
      } else if (dist > 36) {
        d.x -= ((dist - 36) * p.x) / dist
        d.z -= ((dist - 36) * (p.z - tip)) / dist
      }
      mileage += Math.hypot(d.x, d.z)
      if (mileage > 1.62) {
        state.step?.(wet)
        mileage = 0
      }
      body.setNextKinematicTranslation({ x: p.x + d.x, y: p.y + d.y, z: p.z + d.z })
      sim.step()
    }
    const p = body.translation()
    camera.position.x = p.x
    camera.position.z = p.z
    camera.position.y += (p.y + 0.74 - camera.position.y) * (1 - Math.exp(-dt * 24))
  }
  return {
    keys,
    stick,
    turn,
    tick,
    clear() {
      keys.clear()
      vx = vz = stick.x = stick.y = 0
    },
    dispose() {
      sim.free()
    },
  }
}
