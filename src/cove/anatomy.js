import * as T from 'three'
import { Forms } from '../forms.js'
import { hand } from '../world/people.js'
import { sweep } from '../world/sculpt.js'
import { clamp } from '../paint.js'
import { focal, perch } from './register.js'
import { point } from './studio.js'

const bump = (x, y) => Math.exp(-x * x - y * y)

// Keep the outer contour traced from the plate. Only change depth at
// the collarbones, the fold below the ribs and either side of the spine.
export function modelTorso(g, sides) {
  const { position: p, dye } = g.attributes
  const rows = p.count / (sides + 1)
  for (let j = 0; j < rows; j++) {
    const row = j * (sides + 1),
      t = j / (rows - 1)
    const r = Math.abs(p.getX(row + sides / 2) - p.getX(row)) * 0.5
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides
      const u = Math.abs(Math.cos(a)),
        front = Math.sin(a)
      const k = row + i
      const sternum = bump(u / 0.116, (t - 0.32) / 0.24)
      const ridge = bump((u - 0.48) / 0.38, (t - 0.175 + 0.058 * u) / 0.035)
      const ribs = bump((u - 0.52) / 0.43, (t - 0.368 - 0.106 * u) / 0.119)
      const waist = bump((u - 0.71) / 0.34, (t - 0.6) / 0.16)
      const belly = bump(u / 0.53, (t - 0.608) / 0.207)
      const hollow = bump(u / 0.08, (t - 0.642) / 0.042)
      const spine = bump(u / 0.105, (t - 0.439) / 0.432)
      const blades = bump((u - 0.462) / 0.32, (t - 0.29 - 0.08 * u) / 0.174)
      const depth =
        front > 0
          ? 0.091 * ridge + 0.053 * ribs - 0.058 * sternum + 0.059 * belly - 0.051 * hollow - 0.05 * waist
          : 0.118 * blades - 0.098 * spine - 0.064 * waist
      const shift = depth * front * r
      p.setZ(k, p.getZ(k) + shift * Math.cos(perch.pitch))
      p.setY(k, p.getY(k) - shift * Math.sin(perch.pitch))
      const shade = 1 + 0.63 * depth
      dye.setXYZW(
        k,
        dye.getX(k) * shade,
        dye.getY(k) * shade,
        dye.getZ(k) * shade,
        dye.getW(k) * (0.45 + 0.52 * Math.max(0, front))
      )
    }
  }
  g.computeVertexNormals()
}

// Interpolate the painted shoulder, elbow and wrist (or hip, knee and
// ankle) in space. Elliptical sections turn with the limb through a bend.
export function limb(s, points, d, tone, n) {
  if (points.length < 3) {
    s.hose(
      points.map(([x, y, , z = 0]) => [x, y, d + z]),
      points.map((q) => q[2]),
      tone,
      n
    )
    return
  }
  const centres = points.map(([x, y, , z = 0]) => point(x, y, d + z))
  const path = new T.CatmullRomCurve3(centres)
  const radii = points.map(([, , r, z = 0]) => (r * (d + z)) / focal)
  const rows = []
  const count = (points.length - 1) * 5
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      k = t * (points.length - 1),
      j = Math.min(points.length - 2, Math.floor(k)),
      f = k - j
    const r = T.MathUtils.lerp(radii[j], radii[j + 1], f * f * (3 - 2 * f))
    const muscle = 0.102 * bump((t - 0.194) / 0.107, 0) + 0.112 * bump((t - 0.642) / 0.086, 0)
    const joint = 0.091 * bump((t - 0.47) / 0.087, 0)
    rows.push([...path.getPoint(t).toArray(), r * (1 + muscle), r * (0.872 + joint + 1.54 * muscle)])
  }
  const g = sweep(new Forms(), rows, 0xffffff, Math.max(12, n), [0.03, 0.01, 1])
  g.deleteAttribute('color')
  g.deleteAttribute('wind')
  s.apply(g, tone)
}

// Reuse the articulated figure's four fingers, thumb and nail beds.
// Match palm width and reach independently, preserving each hand contact.
export function palm(s, x, y, tx, ty, d, scale, open, skin) {
  const f = new Forms(),
    side = tx < x ? -1 : 1
  f.world = s.world
  hand(f, [-1, 1, 0], [0, 1, 0], side, skin, open < 0.7, clamp(0.83 + open * 1.88, 1, 6))
  const mesh = f.mesh(s.world.paint)
  const px = d / focal
  const length = ((Math.hypot(tx - x, ty - y) + 13 * scale) * px) / 0.17
  const width = scale * px * 205
  mesh.geometry.translate(0, -1, 0)
  // Point the palm into the painted plane and rotate about the wrist.
  mesh.geometry
    .scale(length, width, width)
    .rotateX(side * (1.2 - 0.084 * open))
    .rotateZ(Math.atan2(y - ty, tx - x))
    .rotateX(perch.pitch)
  mesh.position.copy(point(x, y, d))
  mesh.name = s.name + ' · кисть'
  return mesh
}
