import * as T from 'three'
import { Forms, radial } from '../../forms.js'
import { blade } from '../../land.js'
import { terrainY } from '../grove.js'
import { TAU, randomSeed, color } from '../../paint.js'
import { Studio } from './studio.js'

// The view back to the rise has no counterpart on the panel. Carry the
// hedge's moss and the seed pods of the foreground round the water's edge.
export function banks(world) {
  // The bank is sculpted in the cove frame. Interpolate the exact
  // walking triangle after the cove has been scaled and translated.
  const { position, scale } = world.scene
  const bed = (x, z) =>
    (terrainY(world.ground, position.x + x * scale.x, position.z + z * scale.z) - position.y) / scale.y
  const r = randomSeed(3071)
  const f = new Forms()
  const brush = new Studio(world, 'Мох и тёмные кроны у берега')
  const greens = [0x516134, 0x233e30, 0x687238, 0x47542a, 0x7b822f]
  const pick = (a) => a[Math.floor(r(0, a.length))]
  function moss(x, y, z, rx, ry, rz) {
    const g = new T.SphereGeometry(1, rx > 0.44 ? 15 : 8, rx > 0.44 ? 10 : 5)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const h =
        1 +
        0.035 * Math.sin(p.getX(i) * 11 + p.getY(i) * 3) +
        0.041 * Math.cos(p.getZ(i) * 10 + p.getY(i) * 5)
      p.setXYZ(i, x + rx * p.getX(i) * h, y + ry * p.getY(i) * h, z + rz * p.getZ(i) * h)
    }
    const tx = r(794, 848),
      ty = r(202, 243)
    brush.apply(g, [pick([0x46441a, 0x363b17, 0x4a4a1a, 0x373d21]), -0.45], (i) => [
      tx + n.getX(i) * 65 + n.getZ(i) * 32,
      ty + n.getY(i) * 47,
    ])
  }
  function grove(x, z, s) {
    const root = bed(x, z),
      base = Math.max(0.01, root)
    const top = base + s * 1.63
    f.curl(
      [
        [x, root - 0.22, z],
        [x - 0.09 * s, base + s * 0.57, z],
        [x, top, z],
      ],
      [s * 0.155, s * 0.09, s * 0.046],
      0x44381e,
      11,
      9
    )
    moss(x, top, z, s * 0.7, s * 1.19, s * 0.63)
    radial(9, (dx, dz, a, i) => {
      const size = s * r(0.29, 0.49)
      const cy = top + s * r(-0.89, 0.39)
      const cx = x + dx * s * 0.59,
        cz = z + dz * s * 0.52
      f.rod([x, cy - 0.49 * s, z], [cx, cy, cz], s * 0.037, 0.012, 0x453826, 6)
      moss(cx, cy, cz, size, size * r(0.91, 1.51), size)
      radial(4, (u, v) => {
        const by = cy + size * r(0.36, 0.68)
        moss(cx + u * size * 0.68, by, cz + v * size * 0.68, size * 0.4, size * 0.53, size * 0.39)
      })
      for (let k = 0; k < 17; k++) {
        const t = r(0.23, 1.94),
          b = a + r(-1.56, 1.56)
        const u = Math.sin(t) * Math.sin(b),
          v = Math.sin(t) * Math.cos(b)
        f.oval(
          [cx + u * size, cy + Math.cos(t) * size * 1.3, cz + v * size],
          [0.016 * s, 0.036 * s, 0.013 * s],
          pick([0x707323, 0x8a8521, 0x393e19, 0x393922]),
          [0.52, b, r(-1.32, 1.32)],
          5,
          0.019
        )
      }
    })
    world.block(x, z, s * 0.26)
  }
  for (const [x, z, s] of [
    [-6.44, -32.45, 1.79],
    [-7.44, -34.23, 1.28],
    [-6.57, -29.48, 1.61],
    [-4.73, -25.29, 1.23],
    [4.67, -26.4, 1.31],
    [7.31, -28.22, 1.6],
    [8.02, -33.65, 1.37],
  ])
    grove(x, z, s)

  // A fleshy chalice with blood-red seams, a crown of fine curved stamens
  // and heavy, contrasting seeds. The veins are raised on the outer surface.
  function chalice(x, z, s) {
    const y = bed(x, z) - 0.044
    const stem = 0x424d36,
      ivory = 0xeace8b
    const neck = Math.max(y, -0.112) + s * 0.85
    f.curl(
      [
        [x, y - 0.18, z],
        [x - 0.18 * s, y + 0.49 * s, z],
        [x, neck, z],
      ],
      [s * 0.047, s * 0.024, s * 0.06],
      stem,
      14,
      8
    )
    radial(8, (dx, dz, a, j) => {
      blade(f, x, y, z, a, s * r(0.29, 0.82), s * 0.117, s * r(0.24, 0.73), j % 3 ? 0x2e5351 : 0x607456)
      const dark = j % 2 === 0
      const contour = [
        [0, 0.024],
        [0.052, 0.125],
        [0.194, 0.209],
        [0.32, 0.216],
        [0.409, 0.157],
        [0.425, 0.118],
        [0.506, 0.117],
        [0.561, 0.166],
      ]
      const g = new T.PlaneGeometry(1, 6, contour.length - 1)
      const p = g.attributes.position
      const vein = []
      contour.forEach(([h, rad], i) => {
        for (let k = -3; k <= 3; k++) {
          const alpha = a + (0.407 * k) / 3 + 0.31 * h
          const radius = rad * s * (1 + 0.146 * Math.cos(k * 0.98))
          const pt = [
            x + Math.sin(alpha) * radius,
            neck + s * h + Math.cos(k * 0.98) * 0.009 * s,
            z + Math.cos(alpha) * radius,
          ]
          p.setXYZ(i * 7 + 3 + k, ...pt)
          if (k === 0) vein.push(pt)
        }
      })
      g.computeVertexNormals()
      f.ink(g, (u, v, w, i) =>
        color(dark ? 0x942932 : 0xbf4c40)
          .lerp(color(0xf1ad72), 0.46 * Math.sin(((i % 7) * Math.PI) / 6) ** 4)
          .multiplyScalar(i < 13 ? 0.64 : 1)
      )
      f.curl(vein, [0.002, 0.005, 0.006, 0.002], dark ? 0xecad6a : 0xffcf85, 15, 4)
      const end = [x + dx * s * 0.344, neck + s * r(0.73, 0.99), z + dz * s * 0.344]
      f.curl(
        [[x, neck + 0.4 * s, z], [x + dx * s * 0.12, neck + 0.669 * s, z + dz * s * 0.12], end],
        [s * 0.013, s * 0.005, s * 0.0029],
        ivory,
        12,
        5
      )
      f.oval(end, [s * 0.022, s * 0.043, s * 0.022], j % 3 ? ivory : 0x161a25, [0.49, a, 0], 9)
    })
    f.oval([x, neck + s * 0.44, z], [s * 0.126, s * 0.112, s * 0.126], 0x281925, [], 14)
    f.oval([x, neck + s * 0.61, z], [s * 0.066, s * 0.14, s * 0.066], 0x2a3844, [], 16)
    f.ring([x, neck + s * 0.64, z], s * 0.068, 0.005, ivory, undefined, 21)
  }
  for (const a of [
    [-4.47, -28.37, 1.32],
    [-3.86, -28.41, 0.79],
    [3.28, -28.51, 1.09],
    [5.93, -29.22, 0.83],
    [-5.99, -31.55, 1.3],
    [6.7, -32.18, 1.76],
    [6.31, -32.2, 0.91],
  ])
    chalice(...a)

  function rushes(x, z, s) {
    const y = bed(x, z) - 0.036
    for (let j = 0; j < 8; j++)
      blade(
        f,
        x,
        y,
        z,
        r(0, TAU),
        s * r(0.19, 0.93),
        s * r(0.014, 0.047),
        s * r(0.14, 0.6),
        pick(greens),
        0.082
      )
    if (r() < 0.67) return
    const h = s * r(0.71, 1.27),
      dx = r(-0.31, 0.31) * s,
      dz = r(-0.24, 0.24) * s
    const end = [x + dx, y + h, z + dz]
    const wind = (v) => 0.058 * (v - y)
    f.curl(
      [[x, y, z], [x + 0.22 * dx, y + h * 0.62, z + dz * 0.45], end],
      [0.012, 0.008, 0.004],
      0x65703a,
      7,
      5,
      wind
    )
    f.oval(
      end,
      [0.022, s * 0.103, 0.022],
      pick([0x78372a, 0x44261f, 0xc29958]),
      [dz / h, 0, -dx / h],
      8,
      wind
    )
  }
  for (let j = 0; j < 162; j++) {
    const x = r(-7.64, 7.46)
    const z = -29.03 + 0.19 * Math.sin(x * 2.49) + 0.18 * Math.cos(x * 4.79) + r(-0.44, 0.35)
    const s = Math.abs(x) < 2.42 ? 0.37 : 1
    moss(x, bed(x, z) + r(-0.067, 0.028), z, r(0.16, 0.41), r(0.14, 0.29), r(0.12, 0.37))
    if (Math.abs(x + 3.35) > 0.41) rushes(x, z + 0.12, r(0.27, 0.71) * s)
  }
  for (let j = 0; j < 115; j++) {
    const x = r(-7.4, 7.4),
      z = r(-28.86, -24.28)
    if (Math.abs(x) < 0.86) continue
    rushes(x, z, r(0.14, 0.41))
    if (r() < 0.73) continue
    const y = bed(x, z) + 0.13
    f.rod([x, y - 0.27, z], [x, y, z], 0.006, 0.004, 0x616429, 5)
    radial(5, (dx, dz, a) =>
      f.oval(
        [x + dx * 0.036, y + 0.01, z + dz * 0.036],
        [0.026, 0.012, 0.044],
        0xffefcd,
        [-0.35, a, 0],
        7
      )
    )
    f.oval([x, y + 0.02, z], [0.028, 0.021, 0.028], 0xd39241, [], 8)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 46; j++) rushes(side * r(5.91, 7.3), r(-34.7, -29.1), r(0.46, 1.46))
  }
  brush.finish()
  const mesh = f.mesh(world.paint)
  mesh.name = 'Камыши, венчики и чаши с семенами'
  world.rookery.add(mesh)
}
