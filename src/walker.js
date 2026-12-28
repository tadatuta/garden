import R from '@dimforge/rapier3d-compat'
import { terrainY } from './world/grove.js'
import { clamp } from './paint.js'
export const ready = R.init()
export function walker(state, camera, spawn) {
  const sim = new R.World({ x: 0, y: -12, z: 0 })
  const ground = state.height
  const floor = state.ground
  sim.createCollider(
    R.ColliderDesc.trimesh(
      floor.attributes.position.array,
      new Uint32Array(floor.index.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES
    )
  )
  for (const [x, z, r] of state.blocks) {
    // The trees on the entrance spur stand up to forty metres above
    // the water. Anchor their cylinders to the very same triangle.
    const base = z > 52 ? terrainY(floor, x, z) : 0
    sim.createCollider(R.ColliderDesc.cylinder(6, r).setTranslation(x, base + 3, z))
  }
  // Follow the moving figures as well as the original static sculpture.
  // Offset the horse's head and hindquarters along its own forward axis.
  const crowd = []
  function protect(o, radius, height, offset = 0, side = 0) {
    const collider = sim.createCollider(R.ColliderDesc.cylinder(height / 2, radius))
    crowd.push({ o, collider, offset, side, radius, lift: height / 2 })
  }
  // Use short overlapping cylinders along the breast instead of making
  // each feather an obstacle. Feet can pass below a raised flight feather.
  for (const { beast, o } of state.cast ?? []) {
    // The high hooked fin in front of the book breaks the surface
    // nearly three metres from the reader. Leave room at the elbow.
    if (beast?.kind === 'reader') {
      const s = o.scale.y
      for (const x of [-0.85, -1.45, -2.01]) protect(o, 0.315 * s, (x < -1 ? 0.64 : 0.73) * s, x * s)
    }
    if (beast?.kind === 'flyingFish') {
      const s = o.scale.y
      for (const x of [-0.39, -0.064]) protect(o, 0.295 * s, 0.85 * s, x * s)
    }
    if (!beast?.chestSize) continue
    const s = o.scale.y * beast.chestSize
    for (const d of [-1, 1]) protect(o, 0.345 * s, 1.17 * s, d * 0.224 * s)
  }
  for (const a of state.cast ?? []) if (a.glide) protect(a.o, 0.341 * a.o.scale.y, 1.87 * a.o.scale.y)
  for (const a of state.swimmers ?? []) protect(a.o, 0.31 * a.o.scale.y, 1.97 * a.o.scale.y)
  for (const a of state.walkingCast ?? []) protect(a.o, a.radius, 1.82 * a.o.scale.y)
  for (const o of state.mounts ?? []) {
    const s = o.scale.x
    for (const x of [-0.78, 0, 0.77, 1.34]) protect(o, (x > 1 ? 0.37 : 0.5) * s, 3.9 * s, x * s)
    // The rider carries the fish to one side of the lion. Keep the
    // opposite flank open while the whole group rounds the bend.
    for (const [forward, side, radius, height] of o.children[0]?.actor?.beast?.bounds ?? [])
      protect(o, radius * s, height * s, forward * s, side * s)
  }
  function syncCrowd() {
    let moved = false
    for (const c of crowd) {
      const { o, offset, side, lift, collider } = c
      const cos = Math.cos(o.rotation.y),
        sin = Math.sin(o.rotation.y)
      const x = o.position.x + offset * cos + side * sin
      const z = o.position.z - offset * sin + side * cos
      const y = o.position.y + lift
      if (x === c.x && z === c.z && y === c.y) continue
      c.y = y
      c.x = x
      c.z = z
      collider.setTranslation({ x, y, z })
      moved = true
    }
    return moved
  }
  const body = sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
  const hull = sim.createCollider(R.ColliderDesc.capsule(0.54, 0.31), body)
  const motor = sim.createCharacterController(0.02)
  motor.enableSnapToGround(0.27)
  motor.setMaxSlopeClimbAngle(0.83)
  motor.setMinSlopeSlideAngle(0.92)
  const step = 1 / 60
  let yaw,
    pitch,
    vx = 0,
    vz = 0,
    vy = 0,
    balance = 0,
    mileage = 0
  const { xmin, xmax, zmin, zmax } = state.bounds
  const clearance = 0.87
  const floorAt = (x, z) => terrainY(floor, x, z)
  let settled = false,
    flying = false,
    crouched = false,
    jumpQueued = false,
    jumpHeld = false,
    grounded = false
  let crouchLock = false
  const occupied = (x, z, pad) =>
    crowd.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < (c.radius + pad) ** 2)
  const safe = (x, z) =>
    !occupied(x, z, 0.4) &&
    !state.blocks.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 0.4) ** 2)
  // Flight can pass over solid sculpture. Aim the landing for the closest
  // free patch, then ease to it before re-enabling the capsule.
  let landing
  function findLanding(x, z) {
    if (safe(x, z)) return { x, z }
    for (let i = 1; i <= 22; i++) {
      const r = i * 0.38
      for (let j = 0; j < 8 * i; j++) {
        const a = (j * Math.PI) / (4 * i)
        const xx = x + r * Math.cos(a),
          zz = z + r * Math.sin(a)
        if (xx >= xmin && xx <= xmax && zz >= zmin && zz <= zmax && safe(xx, zz)) return { x: xx, z: zz }
      }
    }
  }
  function crouch(on) {
    if (crouched === on) return
    crouched = on
    hull.setHalfHeight(on ? 0.219 : 0.54)
    hull.setTranslationWrtParent({ x: 0, y: on ? -0.321 : 0, z: 0 })
  }
  function toggleFlight() {
    crouchLock = false
    crouch(false)
    jumpQueued = false
    if (!flying) {
      flying = true
      grounded = false
      vy = 6
      mileage = 0
    } else if (landing) landing = undefined
    else {
      const p = body.translation()
      landing = findLanding(p.x, p.z)
    }
  }
  function jump() {
    if (!flying && grounded) jumpQueued = true
  }
  function toggleCrouch() {
    if (!flying) crouchLock = !crouchLock
  }
  function fly(p, x, z, speed, sin, cos, vertical) {
    const lift = vertical || -z * Math.sin(pitch)
    if (landing && (x || z || vertical)) landing = undefined
    const glide = vertical ? 1 : Math.cos(pitch)
    const k = Math.min(1, 1 / Math.hypot(x, z * glide, lift))
    const dx = landing ? clamp(5 * (landing.x - p.x), -7, 7) : (x * cos + z * glide * sin) * speed * k
    const dz = landing ? clamp(5 * (landing.z - p.z), -7, 7) : (z * glide * cos - x * sin) * speed * k
    vx += (dx - vx) * 0.156
    vz += (dz - vz) * 0.156
    const xx = clamp(p.x + vx * step, xmin, xmax),
      zz = clamp(p.z + vz * step, zmin, zmax)
    const surface = floorAt(xx, zz) + clearance
    const align = landing && Math.hypot(landing.x - xx, landing.z - zz) < 0.077
    const desired = landing ? (align ? clamp((surface - p.y) * 4, -14, -0.68) : 0) : lift * speed * k
    vy += (desired - vy) * 0.134
    const yy = clamp(p.y + vy * step, surface, 64)
    body.setNextKinematicTranslation({ x: xx, y: yy, z: zz })
    sim.step()
    if (align && yy <= surface + 0.04 && safe(xx, zz)) {
      flying = false
      landing = undefined
      vx = vz = 0
      vy = -0.7
    }
  }
  const keys = new Set()
  const stick = { x: 0, y: 0 }
  function turn(dx, dy) {
    yaw -= dx
    pitch = clamp(pitch - dy, -1.48, 1.48)
  }
  camera.rotation.order = 'YXZ'
  function clear() {
    keys.clear()
    jumpQueued = jumpHeld = false
    vx = vz = stick.x = stick.y = 0
  }
  // Map jumps and Home keep the same terrain and the same simulation.
  // Re-read all actors before selecting a free landing. Discard every
  // part of the old journey, including partial steps and pending landings.
  function arrive(point) {
    clear()
    landing = undefined
    crouchLock = grounded = settled = false
    crouch(false)
    vy = mileage = balance = 0
    flying = !!point.flight
    yaw = point.yaw ?? 0
    pitch = point.pitch ?? 0.086
    syncCrowd()
    const { x, z } =
      !flying && occupied(point.x, point.z, 0.32) ? (findLanding(point.x, point.z) ?? point) : point
    const floorY = ground(x, z)
    const target = { x, y: flying ? point.y - 0.74 : floorY + 0.88, z }
    body.setTranslation(target, true)
    body.setNextKinematicTranslation(target)
    sim.step()
    camera.position.set(x, point.y ?? floorY + 1.61, z)
    camera.rotation.set(pitch, yaw, 0)
  }
  arrive(spawn)
  function tick(dt) {
    // Refresh Rapier’s query index before the first motor substep.
    if (syncCrowd()) {
      sim.step()
      if (landing && !safe(landing.x, landing.z)) landing = findLanding(landing.x, landing.z)
    }
    const key = (k) => Number(keys.has(k))
    turn(
      (key('ArrowRight') - key('ArrowLeft')) * dt * 1.94,
      (key('ArrowDown') - key('ArrowUp')) * dt * 1.23
    )
    camera.rotation.set(pitch, yaw, 0)
    const x = key('KeyD') - key('KeyA') + stick.x,
      z = key('KeyS') - key('KeyW') + stick.y
    const quick = key('ShiftLeft') || key('ShiftRight') || key('ShiftTouch')
    const space = key('Space')
    if (space && !jumpHeld) jump()
    jumpHeld = space
    crouch(!flying && (crouchLock || !!key('KeyC')))
    const speed = (crouched ? 1.82 : quick ? 10.6 : 3.68) / Math.max(1, Math.hypot(x, z))
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    balance += dt
    while (balance >= step) {
      balance -= step
      const p = body.translation()
      if (flying) {
        fly(
          p,
          x,
          z,
          quick ? 19.7 : 8.4,
          sin,
          cos,
          Math.sign(space + key('KeyE') - key('KeyC') - key('KeyQ'))
        )
        continue
      }
      if (jumpQueued) {
        jumpQueued = false
        grounded = false
        vy = 5.8
      }
      const wet = p.y < 0.865
      if (!x && !z && Math.hypot(vx, vz) < 0.006 && grounded && settled) continue
      vx += ((x * cos + z * sin) * speed - vx) * 0.22
      vz += ((z * cos - x * sin) * speed - vz) * 0.22
      vy = Math.max(vy - 15 * step, -8)
      // Ease down to walking pace for viewing details at arm's length.
      const close = !quick && Math.hypot(p.x + 26, p.z - 8) < 9 ? 1 : 0
      const k = step * (wet ? 0.69 : 1) * (1 - 0.43 * close)
      motor.computeColliderMovement(hull, { x: vx * k, y: vy * step, z: vz * k })
      grounded = motor.computedGrounded() && vy <= 0
      if (grounded) vy = -0.7
      const d = motor.computedMovement()
      settled = Math.abs(d.y) < 0.0002
      const zz = p.z + d.z
      d.x = clamp(p.x + d.x, xmin, xmax) - p.x
      d.z = clamp(zz, zmin, zmax) - p.z
      if (grounded) mileage += Math.hypot(d.x, d.z)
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
    camera.position.y += (p.y + (crouched ? 0.125 : 0.74) - camera.position.y) * (1 - Math.exp(-dt * 24))
  }
  return {
    toggleFlight,
    toggleCrouch,
    jump,
    get flying() {
      return flying
    },
    get crouched() {
      return crouched
    },
    get grounded() {
      return grounded
    },
    keys,
    stick,
    turn,
    tick,
    clear,
    arrive,
    dispose() {
      sim.free()
    },
  }
}
