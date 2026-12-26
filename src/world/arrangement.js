import { X, Z } from './map.js'

// Preserve the plate coordinates used for detail, conversation and sound.
// A displaced foot must take its collider and any carried fruit with it.
export function arrange(w) {
  const people = w.cast.filter((a) => a.body?.arms && a.o.parent === w.scene && a.pose !== 'ride')
  function relocate(a, x, z, lift) {
    const p = a.o.position
    const next = lift ?? p.y + w.height(x, z) - w.height(p.x, p.z)
    if (a.carrier)
      for (const fruit of w.scene.children) {
        if (
          fruit.name !== 'Вишни и ягоды' ||
          Math.hypot(fruit.position.x - p.x, fruit.position.z - p.z) > 0.001
        )
          continue
        fruit.position.set(x, fruit.position.y + next - p.y, z)
      }
    p.set(x, next, z)
    if (a.collider != null) {
      w.blocks[a.collider][0] = x
      w.blocks[a.collider][1] = z
    }
  }
  for (const a of people) {
    const {
      u,
      v,
      o: { position: p },
    } = a
    if (v === 764 && u >= 1065 && u <= 1087 && a.pose === 'sit')
      relocate(a, p.x, Z(745) + 3.02 - (0.14 * Math.abs(u - 1076)) / 11, p.y)
    if (v >= 772 && v <= 784 && [1057, 1068, 1079].includes(u) && a.pose === 'reach')
      relocate(a, p.x, p.z + 0.62)
    if (v === 747 && Math.abs(u - 1268) === 6)
      relocate(a, X(1268) + Math.sign(u - 1268) * 0.76, Z(745) + 1.31)
    if (v === 742 && Math.abs(u - 1268) === 9)
      relocate(a, X(1268) + Math.sign(u - 1268) * 1.38, Z(745) - 0.78, p.y - 0.23)
  }
  // Resolve shoulder width and seated knees at rest before reserving routes.
  // Skip mounted, reclining and elevated poses with custom contact points.
  const stable = people.filter(
    (a) => a.collider != null && !a.carrier && !a.bearingShell && !(a.u === 1020 && a.v === 950)
  )
  const pairs = []
  for (let i = 0; i < stable.length; i++) {
    const a = stable[i]
    for (let j = 0; j < i; j++) {
      const b = stable[j]
      const room = (a.o.scale.y + b.o.scale.y) * (a.pose === 'bend' || b.pose === 'bend' ? 0.339 : 0.303)
      if (a.o.position.distanceToSquared(b.o.position) < (room + 0.71) ** 2) pairs.push([a, b, room])
    }
  }
  const origins = new Map(stable.map((a) => [a, a.o.position.clone()]))
  function offset(a, dx, dz) {
    const p = a.o.position,
      home = origins.get(a)
    const x = p.x + dx,
      z = p.z + dz
    if (Math.hypot(x - home.x, z - home.z) > 0.327 * a.o.scale.y) return
    if (Math.abs(w.height(x, z) - w.height(home.x, home.z)) > 0.21) return
    relocate(a, x, z)
  }
  for (let pass = 0; pass < 8; pass++)
    for (const [a, b, room] of pairs) {
      const p = a.o.position,
        q = b.o.position
      const dx = p.x - q.x,
        dz = p.z - q.z
      const gap = Math.hypot(dx, dz)
      if (gap >= room || gap < 0.001 || Math.abs(p.y - q.y) > room) continue
      const correction = (0.51 * (room - gap)) / gap
      offset(a, dx * correction, dz * correction)
      offset(b, -dx * correction, -dz * correction)
    }
}
