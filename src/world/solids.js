import { Vector3 } from 'three'

// Recover conservative interiors before merging the sculptor's primitives.
// Keep this separate from the much larger navigation cylinders. A hand can
// pass over a tabletop, reach through a window or touch a hollow shell.
export function collectForms(solids, mesh, w) {
  if (solids.length) (w.forms ??= []).push({ mesh, solids })
}
const tile = (x, z) => Math.floor(x / 4) + 128 * Math.floor(z / 4)
export function solidField(w) {
  const index = new Map()
  const actors = new Set(w.cast.map((a) => a.o))
  const people = w.cast.filter((a) => a.body?.arms)
  const add = (mesh, centre, radius) => {
    const p = centre.applyMatrix4(mesh.matrixWorld)
    radius *= mesh.matrixWorld.getMaxScaleOnAxis()
    if (radius < 0.067 || radius > 5 || p.y - radius > 10) return
    const ball = { centre: p, radius, size: 1, id: mesh.name }
    for (let i = Math.floor((p.x - radius) / 4); i <= Math.floor((p.x + radius) / 4); i++)
      for (let j = Math.floor((p.z - radius) / 4); j <= Math.floor((p.z + radius) / 4); j++) {
        const cell = i + 128 * j
        if (!index.has(cell)) index.set(cell, [])
        index.get(cell).push(ball)
      }
  }
  for (const { mesh, solids } of w.forms ?? []) {
    if (
      actors.has(mesh) ||
      mesh.parent !== w.scene ||
      mesh.material.transparent ||
      mesh.material.defines?.ARTICULATED
    )
      continue
    for (const { centre, radius, from, to, width } of solids) {
      if (centre) add(mesh, new Vector3(...centre), radius)
      else {
        const a = new Vector3(...from),
          b = new Vector3(...to),
          length = a.distanceTo(b)
        if (length < 2 * width || width <= 0) continue
        const steps = Math.min(20, Math.ceil((length - 2 * width) / width) + 1)
        for (let i = 0; i < steps; i++)
          add(
            mesh,
            a.clone().lerp(b, (width + (i / Math.max(steps - 1, 1)) * (length - 2 * width)) / length),
            width
          )
      }
    }
  }
  delete w.forms
  for (const a of people) a.field = index
}
export function props(a) {
  if (!a.field) return
  const center = a.shell[2].centre
  const cell = tile(center.x, center.z)
  if (cell !== a.lastCell) {
    const set = new Set()
    const n = Math.ceil((a.size * 1.32) / 4)
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const balls = a.field.get(cell + i + 128 * j)
        if (balls) for (const b of balls) set.add(b)
      }
    a.nearbyProps = [...set]
    a.lastCell = cell
  }
  const out = (a.props ??= [])
  out.length = 0
  for (const b of a.nearbyProps) {
    const limit = a.size * 1.18 + b.radius
    if (center.distanceToSquared(b.centre) < limit * limit) out.push(b)
  }
}
