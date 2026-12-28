import { limbContacts } from '../lib/limbs.js'
import { Vector3 } from 'three'
import { surface, partition } from '../mesh-contact.mjs'

// Use the same posed triangle surfaces as the offline contact tests.
export function inspector(w, first, second, report) {
  const items = []
  w.scene.traverse((o) => {
    if (!o.isMesh || !o.name || !o.geometry.index || o.isInstancedMesh) return
    const a = w.cast.find((actor) => actor.o === o)
    if (o.geometry.attributes.joints && !a) return
    items.push({ o, a })
  })
  for (const [i, { o, a }] of items.entries())
    for (const menu of [first, second]) menu.add(new Option(a?.key ?? o.name, i))
  first.selectedIndex = Math.max(
    0,
    items.findIndex(({ o }) => o === w.judgement?.lower)
  )
  second.selectedIndex = Math.max(
    0,
    items.findIndex(({ o }) => o === w.judgement?.shell)
  )
  if (second.selectedIndex === first.selectedIndex && items.length > 1) second.selectedIndex = 1
  return () => {
    if (first.value === second.value || !items.length) {
      report('Выберите два разных объекта')
      return
    }
    const pair = [first, second].map((m) => items[m.value])
    if (pair.some(({ o }) => !o.visible)) {
      report('Один из объектов скрыт')
      return
    }
    // Long facets on the ridges can cover millions of hand-sized cells.
    // Split by triangle bounds and refit to the current pose instead.
    const surfaces = pair.map(({ o, a }) => {
      const s = surface(o, a?.b)
      s.test = partition(s)
      s.skin()
      return s
    })
    const hit = surfaces[0].test(surfaces[1])
    report(
      hit
        ? hit.a +
            ' × ' +
            hit.b +
            ' · ' +
            hit.point
              .toArray()
              .map((v) => v.toFixed(3))
              .join(' / ')
        : 'Пересечений треугольников не найдено'
    )
    return hit?.point
  }
}

const centres = new WeakMap()
function anchors(actor) {
  const { position, joints } = actor.o.geometry.attributes
  if (!joints) return []
  if (!centres.has(actor)) {
    const points = actor.b.map(() => new Vector3()),
      n = points.map(() => 0)
    const v = new Vector3()
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i)
      if (points[j]) {
        points[j].add(v.fromBufferAttribute(position, i))
        n[j]++
      }
    }
    centres.set(
      actor,
      points.map((p, i) => (n[i] ? p.divideScalar(n[i]) : null))
    )
  }
  return centres.get(actor)
}
export function overlay(canvas, camera, world, bones, point) {
  const ctx = canvas.getContext('2d')
  const w = (canvas.width = canvas.clientWidth),
    h = (canvas.height = canvas.clientHeight)
  function dot(v, color, r) {
    const p = v.clone().project(camera)
    if (Math.abs(p.z) > 1) return
    const x = ((p.x + 1) * w) / 2,
      y = ((1 - p.y) * h) / 2
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 7)
    ctx.fill()
    return [x, y]
  }
  if (bones)
    for (const a of world.cast) {
      if (!a.o.visible) continue
      const limb = (id, chain) => {
        let last
        for (let i = 0; i < chain.length; i++) {
          const pos = new Vector3()
            .fromArray(chain[i])
            .applyMatrix4(a.b[id + Math.max(0, i - 1)])
            .applyMatrix4(a.o.matrixWorld)
          const now = dot(pos, '#ffdc80', 3)
          if (now && last) {
            ctx.strokeStyle = '#ffd880'
            ctx.beginPath()
            ctx.moveTo(...last)
            ctx.lineTo(...now)
            ctx.stroke()
          }
          last = now
        }
      }
      for (const { id, shoulder, elbow, wrist, knuckle } of a.body?.arms ?? [])
        limb(id, [shoulder, elbow, wrist, knuckle])
      for (const { thigh, hip, knee, ankle } of a.body?.legs ?? []) limb(thigh, [hip, knee, ankle])
      for (const [j, p] of anchors(a).entries())
        if (p) dot(p.clone().applyMatrix4(a.b[j]).applyMatrix4(a.o.matrixWorld), '#85ebe3', 2)
      for (const joint of a.shell ?? []) dot(joint.centre, '#baf2d7', 2)
    }
  if (bones)
    limbContacts(
      world.cast.filter((a) => a.body?.arms),
      (_a, _b, _k, _depth, p) => dot(p, '#ff3926', 5)
    )
  if (point) {
    dot(point, '#ff3724', 10)
    dot(point, 'white', 4)
  }
}
