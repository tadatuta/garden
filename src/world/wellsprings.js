import { clamp, color, fb } from '../paint.js'
import { Model, transplant } from './art.js'
import { cascade } from './falls.js'
import { Leaves } from './grove.js'
import { sceneRandom } from './identity.js'
import { X, Z } from './map.js'
import { headwaters, sinks } from './relief.js'
import { rings } from './sculpt.js'

// The two streams are lost behind the arches on the panel. Upstream,
// let each seep out of a bedding plane, in the shade of a projecting lip.
function ledge(w, u, v, h, side, outlet = false) {
  const stone = new Model(
    w,
    u,
    v,
    outlet ? 'Промоина под берегом' : side < 0 ? 'Ключ за бутоном' : 'Ключ за дворцом с месяцем'
  )
  const r = sceneRandom('rivers/spring/' + u, w.cpu)
  const leaves = new Leaves()
  const sides = w.cpu ? 20 : 36
  const strata = [
    [0, 0],
    [0.07, 0.79],
    [0.18, 0.94],
    [0.55, 1],
    [0.77, 0.96],
    [0.84, 0.99],
    [0.96, 0.76],
    [1, 0],
  ]
  function slab(cx, cz, width, depth, foot, top, moss) {
    const phase = r(0, 6.28)
    const lip = (row, a) => {
      const [t, scale] = strata[row]
      const crags = 1 + 0.056 * Math.sin(5 * a + phase) + 0.047 * Math.cos(3 * a + t * 2)
      const x = width * Math.cos(a) * crags * scale
      const z = -depth * Math.sin(a) * crags * scale
      const y = foot + (top - foot) * t + 0.09 * side * x + 0.05 * Math.sin(5 * x + 3 * z)
      return [cx + x, y, cz + z]
    }
    rings(stone, strata.length, sides, lip, (x, y, z, i) => {
      const t = strata[Math.floor(i / sides)][0]
      const shade = fb(5 * x, 7 * z + y)
      const layer = Math.sin(36 * (y - 0.09 * side * x) + 1.5 * shade)
      const streak = (1 - clamp(Math.abs(x + 0.06 * Math.sin(8 * y)) * 2.4)) * (1 - clamp(y - h))
      // The deep recess is in shadow. Leave the exposed rear face in daylight.
      const shadeUnderLip =
        clamp((z + 1.05) * 2.5) *
        clamp((-z - 0.12) * 4) *
        clamp((0.98 - Math.abs(x)) * 2.4) *
        clamp(1.7 - Math.abs(y - h) * 2.8)
      const wet = clamp((y + 0.02) * 3) * (1 - 0.67 * streak)
      const grey = color(0x1c3536).lerp(
        color(0x988b69),
        clamp(0.09 + wet * (0.41 + shade * 0.52 + layer * 0.19))
      )
      return grey
        .lerp(
          color(0x475023).lerp(color(0xabb449), clamp(t - 0.49 + shade)),
          moss * clamp((t - 0.71 + shade * 0.39) * 5) * wet
        )
        .multiplyScalar((1 - 0.83 * shadeUnderLip) * (t < 0.19 ? 0.45 : 1))
    })
    // Root the sprays inside the upper bevel so both profiles hold them.
    if (!moss) return
    for (let i = 0; i < 9; i++) {
      const a = (Math.round(r(0.57, 0.94) * sides) * 2 * Math.PI) / sides
      const [x, y, z] = lip(6, a)
      const tint = color(0x556422).lerp(color(0xa8b453), r(0, 1))
      for (let k = 0; k < 7; k++)
        leaves.leaf(
          x,
          y - 0.044,
          z,
          -a + r(-1.35, 1.35),
          r(0.12, 0.35),
          r(0.012, 0.031),
          r(-0.11, 0.23),
          tint,
          r(0.04, 0.13),
          0.013
        )
    }
  }
  if (outlet) {
    // At the edges of the panel the water goes beneath the bank.
    // A low overhang bridges two buried abutments. Keep the stream
    // open below the ledge, with a dark recess beyond the waterline.
    for (const d of [-1, 1]) {
      slab(d * 1.47, -0.38, 0.91, 1.32, -0.82, h + (d === side ? 0.83 : 0.53), 1)
      slab(d * 1.83, 0.21, 0.67, 0.98, -0.77, h * 0.73, 1)
      w.block(X(u) + d * 1.52, Z(v) + 0.27, 0.98)
    }
    slab(0, -1.48, 1.54, 0.78, -0.84, h + 0.57, 0, 0.085)
    slab(0, -0.37, 1.76, 1.37, h, h + 0.57, 1)
    slab(-0.37 * side, -0.96, 1.46, 1.09, h + 0.37, h + 0.81, 1)
    leaves.mesh(stone)
    stone.place(1, Math.PI, 0, 0)
    w.block(X(u), Z(v) + 0.24, 1.13)
    return
  }
  // The back wall closes the cleft. The nozzle starts inside it and
  // emerges between the sill and the underside of the broad lintel.
  slab(0, -1.42, 1.69, 1.05, -0.81, h + 0.53, 0)
  slab(0, -0.88, 1.23, 0.94, -0.76, h - 0.24, 0)
  slab(-0.06 * side, -0.62, 0.91, 0.55, h - 0.54, h - 0.156, 0)
  for (const d of [-1, 1]) {
    slab(d * 0.99, -0.86, 0.72, 1.04, -0.87, h + (d === side ? 0.93 : 0.42), 1)
    slab(d * 1.43, -0.27, 0.54, d === side ? 0.94 : 0.61, -0.73, d === side ? 0.62 : 0.34, 0.79)
    slab(d * 0.93, -0.64, 0.76, d === side ? 0.88 : 0.98, h - 0.69, h - (d === side ? 0.18 : 0.31), 0.25)
    w.block(X(u) + d * 1.08, Z(v) - 0.72, 0.99)
  }
  slab(-0.14 * side, -0.97, 1.27, 1.1, h + 0.116, h + (side < 0 ? 0.53 : 0.65), 1)
  slab(0.35 * side, -1.56, 1.57, 0.92, h + 0.4, h + 1.12, 1)
  leaves.mesh(stone)
  stone.place(1, 0, 0, 0)
  w.block(X(u), Z(v) - 0.98, 1.08)
}

export function wellsprings(w) {
  for (const [u, v, h, side, width, firstHit] of [
    [...headwaters[0], 0.83, -1, 0.093, 0.51],
    [...headwaters[1], 1.06, 1, 0.074, 0.96],
  ]) {
    ledge(w, u, v, h, side)
    const impact = (...args) => w.pitSound?.(...args)
    transplant(
      w,
      (local) => {
        cascade(local, 0, [[0, 1, -0.59, 0.9, h, width]], impact, firstHit)
      },
      u,
      v,
      1,
      0,
      0
    )
  }
}

// Kept separate so the workshop can isolate either end of the valley.
export function outlets(w) {
  for (const [i, [u, v]] of sinks.entries()) ledge(w, u, v, i ? 0.43 : 0.52, i ? 1 : -1, true)
}
