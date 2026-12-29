import { Group, Matrix4, Ray, Sphere, Triangle, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { plant } from './acting.js'
import { palmTarget } from './lawnSupports.js'
import { person } from './people.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const scale = 3.46
const yaw = -1.56
const pelvisAt = [-3.08, 1.76, 34.2]
const fishWrist = [-3.98, 0, 37.19]
const supportWrist = [-1.34, 0, 33.94]
const period = 14.2
const breathAt = 6.13
const reach = (t) => pulse(t % period, 1.69, 3.87, 5.72, 9.04)
const vector = (p) => new Vector3(...p)
const up = new Vector3(0, 1, 0)

function segment(start, end, across) {
  const y = end.clone().sub(start).normalize()
  const z = new Vector3().crossVectors(across, y).normalize()
  return new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(start)
}

function fold(part, [start, joint, end]) {
  const a = vector(start),
    b = vector(joint),
    c = vector(end)
  const across = b.clone().sub(a).cross(c.clone().sub(b))
  return {
    ...part,
    a,
    b,
    c,
    upper: a.distanceTo(b),
    lower: b.distanceTo(c),
    first: segment(a, b, across).invert(),
    second: segment(b, c, across).invert(),
  }
}
function fitFold(m, id, limb, start, middle, end) {
  const across = middle.clone().sub(start).cross(end.clone().sub(middle))
  m[id].copy(segment(start, middle, across)).multiply(limb.first)
  m[id + 1].copy(segment(middle, end, across)).multiply(limb.second)
}
function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const a = (upper ** 2 + span ** 2 - lower ** 2) / (2 * span)
  const b = Math.sqrt(Math.max(0, upper ** 2 - a ** 2))
  return start
    .clone()
    .addScaledVector(axis, a)
    .addScaledVector(pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(), b)
}

// Use the load-bearing triangles of the actual fish and rind meshes,
// including the scales beneath the reaching palm.
function upperSurface(mesh, limits, top) {
  mesh.updateWorldMatrix(true, false)
  const { position } = mesh.geometry.attributes
  const index = mesh.geometry.index.array
  const at = (i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
  const vertices = Array.from({ length: position.count }, (_, i) => at(i))
  const [left, right, back, front] = limits
  // Each fitting pass casts thousands of vertical rays against the same
  // patch. Keep triangles in every cell their XZ bounds touch. Clamp both
  // triangles and rays so hits beyond the patch edges are preserved.
  const size = 32
  const cells = Array.from({ length: size * size }, () => [])
  const cell = (t) => Math.max(0, Math.min(size - 1, Math.floor(t * size)))
  const column = (x) => cell((x - left) / (right - left))
  const row = (z) => cell((z - back) / (front - back))
  for (let i = 0; i < index.length; i += 3) {
    const a = vertices[index[i]],
      b = vertices[index[i + 1]],
      c = vertices[index[i + 2]]
    const x0 = Math.min(a.x, b.x, c.x),
      x1 = Math.max(a.x, b.x, c.x)
    if (x1 < left || x0 > right) continue
    const z0 = Math.min(a.z, b.z, c.z),
      z1 = Math.max(a.z, b.z, c.z)
    if (z1 < back || z0 > front || Math.min(a.y, b.y, c.y) > top) continue
    const triangle = new Triangle(a, b, c)
    for (let r = row(z0); r <= row(z1); r++)
      for (let j = column(x0); j <= column(x1); j++) cells[r * size + j].push(triangle)
  }
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  const hit = new Vector3()
  return (x, z) => {
    ray.origin.set(x, top, z)
    let highest = -Infinity
    for (const { a, b, c } of cells[row(z) * size + column(x)])
      if (ray.intersectTriangle(a, b, c, false, hit)) highest = Math.max(highest, hit.y)
    return highest
  }
}

// Atlas 231. The forearm and open hand are visible. The deep kneel and
// the far hand braced on the lining continue the figure inside the rind.
export function blueFisher(w, o) {
  const actor = o.actor
  const draft = {
    cpu: w.cpu,
    scene: new Group(),
    paints: w.paints,
    flesh: w.flesh,
    block() {},
  }
  const source = person(draft, actor.u, actor.v, 1, 0, 'kneel', actor.k)
  const { b } = actor
  const face = {
    ...source.actor.body.face,
    breathAt,
    breathPeriod: period,
    voice: ['sigh', 6.8, 0.066, period, 0.84],
  }
  const body = { ...source.actor.body, face }
  actor.body = body
  actor.pose = 'kneel'
  actor.carrier = true
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = source.geometry
  o.name = 'Рука из синего плода у рыбы'
  const waist = [body.hips, body.pelvis, 0]
  const focus = new Vector3(-4.54, 1.88, 37.59)
  actor.restYaw = 0.21
  actor.restPitch = 0.36
  actor.focusTarget = focus
  actor.study = (t) => {
    const press = reach(t)
    const release = pulse(t % period, breathAt - 0.15, breathAt + 0.21, breathAt + 0.68, breathAt + 1.39)
    return {
      fix: 0.53 * press,
      brow: -0.075 * press + 0.11 * release,
      squint: 0.08 * press,
      part: 0.085 * release,
      pitch: 0.09 * press,
      breath: 0.22 * press - 0.27 * release,
    }
  }

  o.scale.setScalar(scale)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.position.copy(vector(pelvisAt)).sub(vector(waist).multiplyScalar(scale))
  o.updateMatrixWorld(true)
  o.boundingSphere = new Sphere(vector(waist), 1.28)
  if (w.blocks?.[actor.collider]) w.blocks[actor.collider].splice(0, 3, pelvisAt[0], pelvisAt[2], 0.38)

  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : w.height(x, z))
  const fish = w.scene.getObjectByName('Рыба на траве')
  const rind = w.scene.getObjectByName('Синяя кожура с золотыми кругами')
  const flank = fish ? upperSurface(fish, [-4.9, -3.76, 37.0, 38.01], 3) : () => 1.89
  const lining = rind ? upperSurface(rind, [-5.15, -1.03, 32.55, 35.78], 2.31) : ground
  const floor = (x, z) => Math.max(ground(x, z), lining(x, z))
  const inverse = o.matrixWorld.clone().invert()
  const local = (p) => p.clone().applyMatrix4(inverse)
  const world = (p) => p.clone().applyMatrix4(o.matrixWorld)
  const orient = (p) => p.clone().transformDirection(inverse)
  const fixed = b.slice(0, 27).map((m) => m.clone().identity())
  const { position, joints } = o.geometry.attributes
  const v = new Vector3(),
    q = new Vector3()
  // The painting hides the head. The hair gathers at the nape to leave
  // space beneath the higher sitter's heel.
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== 3 || joints.getY(i) !== 2) continue
    v.fromBufferAttribute(position, i).applyMatrix4(face.inverse)
    const length = Math.max(0, -v.y - 0.065)
    v.y += 0.66 * length
    v.z -= 0.4 * length
    v.applyMatrix4(face.frame)
    position.setXYZ(i, v.x, v.y, v.z)
  }
  o.geometry.computeVertexNormals()
  const indices = (keep) =>
    Array.from({ length: position.count }, (_, i) => i).filter((i) =>
      keep(joints.getX(i), joints.getY(i))
    )
  function gap(vertices, surface) {
    let bottom = Infinity
    for (const i of vertices) {
      v.fromBufferAttribute(position, i)
      q.copy(v).applyMatrix4(fixed[joints.getY(i)])
      v.applyMatrix4(fixed[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      bottom = Math.min(bottom, v.y - surface(v.x, v.z))
    }
    return bottom
  }
  const legs = body.legs.map((leg) => ({
    ...fold(leg, [leg.hip, leg.knee, leg.ankle]),
    stretch: indices((id) => id === leg.thigh || id === leg.thigh + 1 || id === leg.thigh + 2),
    sole: indices((id, other) => id === leg.thigh + 2 && id === other),
  }))
  const arms = body.arms.map((arm) => ({
    ...arm,
    pad: indices((id) => id === arm.id + 2 || id === arm.finger),
    pole: orient(vector(arm.d > 0 ? [0.32, -0.95, 0.04] : [-0.03, 0.49, -0.91])).toArray(),
  }))
  function fitLeg(leg) {
    const { d, thigh, a, c, upper, lower, sole, stretch } = leg
    const hip = world(a)
    const ankle = hip.clone().add(vector([0.11, 0, d > 0 ? 0.24 : -0.4]))
    ankle.y = floor(ankle.x, ankle.z) + 0.095
    const toe = orient(vector([0.98, -0.018, d * 0.16]))
    const placeFoot = () => {
      fixed[thigh + 2]
        .copy(segment(local(ankle), local(ankle).add(toe), up))
        .multiply(segment(c, c.clone().add(vector([0, 0, -1])), up).invert())
    }
    for (let i = 0; i < 3; i++) {
      placeFoot()
      ankle.y += 0.004 - gap(sole, floor)
    }
    placeFoot()
    let kneeY = floor(hip.x - 1.34, hip.z) + 0.17
    for (let i = 0; i < 5; i++) {
      // Slice the two segment spheres at the supported knee height.
      const turn = bend(
        hip.clone().setY(kneeY),
        ankle.clone().setY(kneeY),
        vector([-1, 0, 0]),
        Math.sqrt((scale * upper) ** 2 - (kneeY - hip.y) ** 2),
        Math.sqrt((scale * lower) ** 2 - (kneeY - ankle.y) ** 2)
      )
      fitFold(fixed, thigh, leg, a, local(turn), local(ankle))
      kneeY += 0.004 - gap(stretch, floor)
    }
  }
  function fitHand(arm) {
    const reaching = arm.d > 0
    const surface = reaching ? flank : floor
    const wrist = vector(reaching ? fishWrist : supportWrist)
    const line = vector(reaching ? [-0.76, 0.06, 0.65] : [-0.17, 0, -0.98]).normalize()
    const at = wrist.clone().addScaledVector(line, 0.31)
    wrist.y = surface(at.x, at.z) + 0.11
    const r = 0.047
    const dx = surface(at.x + r, at.z) - surface(at.x - r, at.z)
    const dz = surface(at.x, at.z + r) - surface(at.x, at.z - r)
    const down = new Vector3(dx, -2 * r, dz).normalize()
    line.addScaledVector(down, -down.dot(line)).normalize()
    const hand = fixed[arm.id + 2]
    for (let i = 0; i < 3; i++) {
      hand.copy(
        palmTarget(arm, 0.23, local(wrist).toArray(), orient(line).toArray(), orient(down).toArray())
      )
      fixed[arm.finger].copy(hand)
      const low = gap(arm.pad, surface)
      if (i < 2 && Number.isFinite(low)) wrist.y += 0.003 - low
    }
  }

  const chest = new Matrix4()
  const braceChest = new Matrix4()
  const head = new Matrix4()
  const tuck = new Matrix4()
  const inverseChest = new Matrix4()
  const neckScale = new Matrix4()
  const correction = new Matrix4()
  const rest = new Matrix4()
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const neckOffset = vector([0.29, -0.14, -0.46]).divideScalar(scale).applyAxisAngle(up, -yaw)
  const headScale = 0.88
  neckScale
    .makeScale(headScale, headScale, headScale)
    .setPosition(vector(neck).multiplyScalar(1 - headScale))
  function shape(t, expressive) {
    const lift = reach(t)
    const air = Math.sin((6 * Math.PI * t) / period + actor.phase)
    pivot(chest, rest, waist, -0.51 + 0.016 * lift + 0.012 * air, -0.016 * lift, -0.62)
    if (expressive) {
      // Retain both eyelids, the saccades and the animated mouth when
      // the neck follows the supported chest instead of the idle torso.
      inverseChest.copy(chest).invert()
      pivot(tuck, chest, neck, 0.29, 0.36, 0.4)
      tuck.multiply(neckScale).multiply(inverseChest)
      tuck.setPosition(
        tuck.elements[12] + neckOffset.x,
        tuck.elements[13] + neckOffset.y,
        tuck.elements[14] + neckOffset.z
      )
      correction.copy(b[2]).invert().premultiply(chest).premultiply(tuck)
      for (let i = 3; i <= 12; i++) b[i].premultiply(correction)
      head.copy(b[3])
    } else pivot(head, chest, neck, 0.21, -0.16, -0.04)
    // Retract the supporting shoulder blade as it takes the weight.
    braceChest.copy(chest)
    braceChest.elements[12] -= 0.043
    braceChest.elements[13] += 0.014
    for (const arm of arms) {
      plant(
        fixed,
        arm.id,
        arm.shoulder,
        arm.elbow,
        arm.wrist,
        arm.d < 0 ? braceChest : chest,
        fixed[arm.id + 2],
        arm.pole
      )
    }
    for (let i = 1; i <= 26; i++) if (i < 4 || i > 12 || !expressive) b[i].copy(fixed[i])
    b[2].copy(chest)
    b[3].copy(head)
  }
  function fitGround() {
    for (const leg of legs) fitLeg(leg)
    for (const arm of arms) fitHand(arm)
    shape(0, false)
  }
  actor.fitGround = fitGround
  fitGround()
  supportedPose(w, actor, (_, t) => shape(t, true))
  return o
}
