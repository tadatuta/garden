import { Vector3 } from 'three'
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
    // The upper row stands behind four seated guests on the broken
    // peel. The foreshortened lower tier needs depth for heels and heads.
    if (u >= 1257 && u <= 1281 && v >= 416 && v < 422) {
      const seated = a.pose === 'sit'
      const z = p.z + (seated ? 0.72 : 0.23)
      relocate(a, p.x + (u - 1269) * 0.013, z, seated ? w.height(p.x, z) : p.y)
    }
    if (u === 1315 && v === 951) relocate(a, p.x + 0.11, p.z + 0.38, p.y + 0.42)
    if (u === 1294 && v === 956) relocate(a, p.x - 0.11, p.z - 0.34)
    // Bent guests touch the strawberry with the tips of the fingers.
    // In profile the face was inside the fruit before the arm even moved.
    if (u === 995 && v === 930) relocate(a, p.x - 0.54, p.z + 0.14)
    if (u === 1058 && v === 933) relocate(a, p.x + 0.49, p.z + 0.21)
    // Unfold the two rows under the tent and fan the raised arms along
    // the amber house. Keep a strip free between the kneeling figures.
    if ([650, 659].includes(v) && u >= 976 && u <= 1020)
      relocate(a, p.x + (u - 998) * 0.031, p.z + (v - 654.5) * 0.046)
    // The stooping listener needs room for the head in front of the
    // back hoop. Keep the atlas anchor for sound and facial variation.
    if (u === 1569 && v === 746) relocate(a, p.x - 0.83, p.z - 0.63)
    // The twin bows of the trumpet now support the captive at the foot of the shawm.
    if (u === 1618 && v === 761) relocate(a, p.x + 0.79, p.z + 1.18)
    // Give the crouching listener room to cover both ears. The two
    // spectators at the throne still face the open side of the canopy.
    if (u === 1637 && v === 744) relocate(a, p.x + 0.11, p.z - 2.44)
    if (u === 1654 && v === 755) relocate(a, p.x + 0.61, p.z + 0.15)
    // The bass kneels beside the cantor's sleeve. Make room for the
    // small forward arc of his right hand on the answering breath.
    if (u === 1485 && v === 777) relocate(a, p.x - 0.22, p.z - 0.19)
    // The short singer stands beyond the profile at the closed book.
    // Leave the extended feet and the open book edge to the captive.
    if (u === 1444 && v === 757) relocate(a, p.x + 2.03, p.z - 1.39)
    if (u === 1446 && v === 779) relocate(a, p.x + 0.61, p.z + 0.17)
    if (v === 780 && u === 1057) {
      a.o.rotation.y = 5.37
      relocate(a, p.x - 0.32, p.z + 0.44)
    }
    if (u === 897 && v === 708) a.o.rotation.y = -0.22
    if (u === 899 && v === 716) relocate(a, p.x + 0.18, p.z + 0.35)
    if (u === 1009 && v === 659) a.o.rotation.y = 0.37
    if (Math.round(u) === 796 && Math.round(v) === 804) a.o.rotation.y += 0.31
    if (Math.round(u) === 1153 && Math.round(v) === 805) a.o.rotation.y += 0.21
    if (u === 1057 && v === 772) {
      a.o.rotation.y = -0.91
      relocate(a, p.x - 0.43, p.z)
    }
    if (v === 776 && u === 1079) {
      a.o.rotation.y = 2.12
      relocate(a, p.x + 0.53, p.z + 0.21)
    }
    if (v === 772 && u === 1068) a.o.rotation.y = -0.23
    // The bent figure beside the seated listener needs room for both
    // the backward swing of the elbow and the forward lean of the head.
    if (Math.round(u) === 1448 && Math.round(v) === 664) relocate(a, p.x + 0.27, p.z - 0.19)
    if (Math.round(u) === 723 && Math.round(v) === 875) relocate(a, p.x - 0.42, p.z - 0.27)
    if (Math.round(u) === 1303 && Math.round(v) === 836) relocate(a, p.x + 0.38, p.z + 0.31)
    if (Math.round(u) === 825 && Math.round(v) === 809) a.o.rotation.y -= 0.54
    // Allow the arm its full reach behind the fruit bearer.
    if (Math.round(u) === 955 && Math.round(v) === 903) relocate(a, p.x - 0.29, p.z - 0.06)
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
      const room = (a.o.scale.y + b.o.scale.y) * (a.pose === 'bend' || b.pose === 'bend' ? 0.36 : 0.32)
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

  // Swivel the seated figure about the hips only if a shin or ankle
  // overlaps another figure at rest. Keep the smallest clear angle.
  for (const a of stable) {
    if (a.pose !== 'sit' || (a.u === 897 && a.v === 708)) continue
    const scale = a.o.scale.y,
      v = new Vector3(),
      nearby = []
    for (const b of people) {
      if (a === b || a.o.position.distanceToSquared(b.o.position) > 16) continue
      b.o.updateMatrix()
      const point = (p, r) => nearby.push([new Vector3(...p).applyMatrix4(b.o.matrix), r * b.o.scale.y])
      for (const { hip, knee, ankle } of b.body.legs) {
        point(hip, 0.094)
        point(knee, 0.073)
        point(ankle, 0.055)
        point(
          v
            .fromArray(hip)
            .lerp(new Vector3(...knee), 0.5)
            .toArray(),
          0.091
        )
        point(
          v
            .fromArray(knee)
            .lerp(new Vector3(...ankle), 0.5)
            .toArray(),
          0.066
        )
      }
      point([b.body.hips, b.body.pelvis + 0.13, 0], 0.15)
      // In profile a sitter's heel can miss the hip joint but still
      // strike the back of the neighbouring pelvis. Use both sides
      // of the support, including the compressed part of the seat.
      if (b.pose === 'sit') {
        for (const side of [-1, 1]) point([side * 0.083, b.body.pelvis - 0.034, -0.099], 0.095)
      }
    }
    const yaw = a.o.rotation.y
    let best = Infinity,
      chosen = 0
    for (const angle of [
      0, 0.18, -0.18, 0.35, -0.35, 0.55, -0.55, 0.79, -0.79, 1.04, -1.04, 1.29, -1.29,
    ]) {
      a.o.rotation.y = yaw + angle
      a.o.updateMatrix()
      let cost = 0.00018 * angle ** 2
      for (const leg of a.body.legs) {
        for (const pos of [leg.knee, leg.ankle]) {
          v.fromArray(pos).applyMatrix4(a.o.matrix)
          for (const [p, r] of nearby) cost += Math.max(0, r + 0.092 * scale - v.distanceTo(p)) ** 2
        }
      }
      if (cost < best) {
        best = cost
        chosen = angle
      }
      if (best < 1e-7) break
    }
    a.o.rotation.y = yaw + chosen
  }
  for (const a of people) a.fitGround?.()
}
