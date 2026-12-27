import { clearLimbs, limbs } from './clearance.js'
import * as T from 'three'
import { clamp, TAU } from '../paint.js'

// A compact two-weight skin, shared by copies and all LODs of a sculpture.
// Joint 0 is the fixed reference. Bones already contain the inverse bind.
export const slots = 32
// Three sets of facial joints, a blessing hand and a separate movement
// for each of the bodies. Only the shared Eden mesh needs extra slots.
export const creationSlots = slots + 3
export function bind(g, first, second = first, weight = 0) {
  const p = g.attributes.position,
    data = new Uint8Array(3 * p.count)
  for (let i = 0; i < p.count; i++) {
    const w = typeof weight === 'function' ? weight(p.getX(i), p.getY(i), p.getZ(i), i) : weight
    data[i * 3] = first
    data[i * 3 + 1] = second
    data[i * 3 + 2] = Math.round(255 * clamp(w))
  }
  g.setAttribute('joints', new T.BufferAttribute(data, 3))
  return g
}
export function assign(m, start, id) {
  for (const g of m.shapes.slice(start)) if (!g.hasAttribute('joints')) bind(g, id)
}
export function chain(g, n, bones, rows) {
  const attr = new T.BufferAttribute(new Uint8Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < attr.count; i++) {
    const x = Math.floor(i / n) / (attr.count / n - 1)
    let k = 0
    while (k + 2 < rows.length && x > rows[k + 1]) k++
    attr.setXYZ(i, bones[k], bones[k + 1], 255 * T.MathUtils.smoothstep(x, rows[k], rows[k + 1]))
  }
  g.setAttribute('joints', attr)
}
export function palette(length = slots) {
  return Array.from({ length }, () => new T.Matrix4())
}
export function skin(material, count = slots) {
  material.defines = { ...material.defines, ARTICULATED: 1, JOINT_COUNT: count }
  material.uniforms.bones = { value: palette(count) }
  return material
}
export const vertexRig = `
#ifdef ARTICULATED
 attribute vec3 joints;
 uniform mat4 bones[JOINT_COUNT];
 mat4 deformation(){
    mat4 a=bones[int(joints.x)];
    return a+(bones[int(joints.y)]-a)*(joints.z/255.);
 }
#endif
`
const rotation = new T.Euler(0, 0, 0, 'YXZ'),
  offset = new T.Vector3()
// Rotate about a pivot in the undisturbed mesh, then inherit the parent.
export function pivot(out, parent, p, x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 0) {
  out.makeRotationFromEuler(rotation.set(x, y, z, 'YXZ'))
  offset.set(-p[0], -p[1], -p[2]).applyMatrix4(out)
  out.setPosition(offset.x + p[0] + dx, offset.y + p[1] + dy, offset.z + p[2] + dz)
  return out.premultiply(parent)
}
export function random(id, channel = 0) {
  const x = Math.sin(7.638 * (id + 1) + channel * 58.139) * 1849.697
  return x - Math.floor(x)
}
export function pulse(t, a, b, c, d) {
  return T.MathUtils.smootherstep(t, a, b) * (1 - T.MathUtils.smootherstep(t, c, d))
}
// Uneven intervals and occasional double blinks, with faster closing.
export function blink(t, seed) {
  const period = 3.26 + 2.52 * random(seed, 15)
  const at = t / period + random(seed, 14)
  const k = Math.floor(at)
  const s = (at - k) * period - 0.24 - random(k + seed, 41) * (period - 1.01)
  const one = (a) => pulse(a, 0, 0.079, 0.119, 0.287)
  return one(s) + (random(seed + k, 16) > 0.78 ? 0.81 * one(s - 0.343) : 0)
}
// Aperiodic, held key poses. Use separate channels for head, hands and
// shoulders rather than changing their directions at the same instant.
export function drift(t, id, channel, duration, travel = 0.46) {
  const s = t / duration + random(id, channel),
    i = Math.floor(s)
  const a = random(id + i, channel + 132)
  const f = T.MathUtils.smootherstep(s - i, 0.09, 0.09 + travel)
  return 2 * (a + (random(id + i + 1, channel + 132) - a) * f) - 1
}
export function attach(w, o, update, props = {}) {
  const cast = (w.cast ??= [])
  // Additional figures must not reseed later portraits, sounds or gestures.
  const extra = w.additionalActors ?? 0
  const id = props.additional ? 10001 + extra : cast.length + 1 - extra
  if (props.additional) w.additionalActors = extra + 1
  const actor = { o, id, b: palette(props.jointCount), phase: random(id) * TAU, update, ...props }
  cast.push(actor)
  o.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = actor.b
    material.uniformsNeedUpdate = true
  }
  return actor
}
// Only one nearby observer will break off to look at the visitor.
// A cooldown per observer prevents staring if the visitor stands still.
const target = new T.Vector3(),
  direction = new T.Vector3()
export function perform(w, t, eye) {
  // Read the previous head pose once for both sides of each exchange.
  // The actor root already contains this frame's travel or wave motion.
  for (const a of w.cast ?? []) {
    const face = a.body?.face
    if (!face || face.slot == null) continue
    const local = (a.headPoint ??= new T.Vector3())
    local.fromArray(face.origin).applyMatrix4(a.b[face.slot])
  }
  if (t >= (w.nextGlance ?? 0.72)) {
    let best = 5.96,
      watcher
    for (const a of w.cast || []) {
      if (
        (!a.body && !a.beast) ||
        a.eyesCovered ||
        a.pace ||
        (a.pose === 'ride' && !a.freeLook) ||
        t - (a.noticedAt ?? -50) < 15
      )
        continue
      target
        .fromArray(a.body ? a.body.face.origin : [a.beast.reach, a.beast.eye, 0])
        .applyMatrix4(a.o.matrixWorld)
        .sub(eye)
      const distance = target.length()
      if (distance > 4.4 || distance < 0.32) continue
      const forward = -direction
        .set(a.beast ? 1 : 0, 0, a.beast ? 0 : 1)
        .transformDirection(a.o.matrixWorld)
        .dot(target.normalize())
      if (forward < (a.freeLook ? 0.49 : 0.29)) continue
      const score = distance + 0.84 * (1 - forward) + random(a.id, Math.floor(t)) * 0.47
      if (score < best) {
        watcher = a
        best = score
      }
    }
    if (watcher) watcher.noticedAt = t
    w.nextGlance = t + (watcher ? 4.71 + 3 * random(watcher.id, t) : 0.39)
  }
  for (const a of w.cast || []) {
    // When matrices are shared on the GPU, every character still has a
    // different pose. Reuse the last pose between distant updates.
    const d2 = a.o.matrixWorld.elements
    const d = (d2[12] - eye.x) ** 2 + (d2[14] - eye.z) ** 2
    if (
      !(a.beast?.feet && (a.pace || a.route)) &&
      !a.trackMount &&
      d > 35 * 35 &&
      t >= a.last &&
      t - a.last < (d > 6400 ? 0.22 : 0.084)
    )
      continue
    a.last = t
    a.update(a, t, eye, d)
  }
  clearLimbs(w.cast ?? [], t)
  // A neighbouring elbow can redirect a wrist at the last step. Finish
  // shared props only after both poses have reached their final positions.
  if (w.afterHands) for (const follow of w.afterHands) follow(t)
  // The contact pass replants mounted hands. Retain the final outlines for neighbouring poses.
  if (w.afterHands)
    for (const a of w.cast ?? []) if ((a.seat || a.trackMount) && a.outline && a.last === t) limbs(a)
}
