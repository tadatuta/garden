import { sceneRandom } from './identity.js'
import { deerBank } from './relief.js'
import { trail } from './descent.js'
import { plantSite } from './pasture.js'
import { Leaves, treeCrown, terrainY } from './grove.js'
import { ranges, spur } from './ranges.js'
import * as T from 'three'
import { herb } from './botany.js'
import { Forms } from '../forms.js'
import { color, fb, clamp, TAU } from '../paint.js'
import { X, Z, U, V, height } from './map.js'
import { blade } from '../land.js'
export function land(w) {
  const f = new Forms()
  const g = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const p = g.attributes.position,
    art = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    p.setY(i, height(p.getX(i), p.getZ(i)))
    const x = p.getX(i),
      z = p.getZ(i)
    // Signed lateral distance and a wash following the eroded shoulders.
    const shoulder = clamp((Math.abs(x) - 2) / 6) * clamp((z - 52) / 6)
    art.setXYZ(i, clamp(x - trail(z), -6, 6), shoulder, -1)
  }
  g.computeVertexNormals()
  g.setAttribute('art', art)
  f.ink(g, (x, y, z) => {
    const soot = clamp((x - 34) / 6),
      stain = clamp(0.67 + 0.51 * fb(x * 0.124, z * 0.143))
    const warm = color(0x9eaa43)
      .lerp(color(0xbcb04c), T.MathUtils.smoothstep(x, -43, -30))
      .lerp(color(0xad6432), soot)
    const pigment = color(0x525d25)
      .lerp(color(0x1b2022), soot)
      .lerp(warm, stain * (1 - 0.93 * soot * clamp((-z + 19) * 0.035)))
      .multiplyScalar(1 + 0.11 * fb(x * 1.4, z * 1.45))
    if (z < 49) {
      // Long transverse strokes pick out the grass terraces. The sunny
      // ochre lips give way to moss in the hollows between them.
      const wave = Math.sin(
        z * 0.43 + 0.61 * Math.sin(x * 0.41) + x * 0.11 + 0.48 * fb(x * 0.21, z * 0.12)
      )
      const high = clamp(0.34 + wave * 0.21 + y * 0.17)
      const pasture = color(0x536121).lerp(color(x < -37 ? 0xb4ac40 : 0xcac457), high)
      pigment.lerp(pasture, (1 - soot) * (0.24 + 0.26 * clamp((-z + 5) * 0.1)))
      // On the right of Eden a blue-green shadow runs down from the
      // split rock and widens behind the two pale trees. The grass in
      // front of the shadow stays warm, including below the antelope.
      if (x > X(163) && x < X(441) && z < Z(273)) {
        const grain = fb(x * 0.84, z * 1.48)
        const fold = z - Z(215) - 0.29 * (x - X(240)) + 0.43 * grain
        const glade = T.MathUtils.smoothstep(fold, -0.31, 1.16)
        const weight =
          T.MathUtils.smoothstep(x, X(163), X(238)) *
          (1 - T.MathUtils.smoothstep(x, X(385), X(441))) *
          T.MathUtils.smoothstep(z, Z(176), Z(210)) *
          (1 - T.MathUtils.smoothstep(z, Z(248), Z(273)))
        const bank = color(0x132f40).lerp(color(0x5a7464), clamp(0.37 + 0.5 * grain - 0.073 * fold))
        pigment.lerp(bank.lerp(color(0xb4ab45), glade), weight * (0.94 - 0.39 * glade))
      }
      // The deer look over an olive lip into the paler pasture. Carry
      // the same crease through the two colours as through the mesh.
      if (x > X(244) && x < X(442) && z > Z(211) && z < Z(363)) {
        const side = deerBank(U(x), V(z))
        const ruffle = fb(x * 0.83, z * 2.25)
        const near = T.MathUtils.smoothstep(side + 2.3 * ruffle, -4, 1)
        const green = color(0x56531b).lerp(color(0x91902c), clamp(0.65 + 0.49 * ruffle + 0.17 * wave))
        const lip = color(0xc6b548).lerp(green, near)
        const weight =
          T.MathUtils.smoothstep(x, X(244), X(301)) *
          (1 - T.MathUtils.smoothstep(x, X(394), X(442))) *
          T.MathUtils.smoothstep(z, Z(211), Z(240)) *
          (1 - T.MathUtils.smoothstep(z, Z(306), Z(363)))
        pigment.lerp(lip, weight * 0.92)
      }
      // Turn the distant grass behind the last crags blue in the
      // hollows. Trace two ragged lips just above the darker wood.
      if (x < -36 && z < -49) {
        const edge = T.MathUtils.smoothstep(-x, 36, 43)
        const mote = fb(x * 0.53, z * 0.83)
        const lip = -z + 0.84 * Math.sin(0.8 * x) + 0.65 * mote
        const weight = T.MathUtils.smoothstep(lip, 49.5, 55.7)
        const band = color(0x1b3e4b).lerp(color(0x6b9493), clamp(0.21 + 0.13 * y + 0.22 * mote))
        band.lerp(color(0xacc0aa), T.MathUtils.smoothstep(lip, 57, 68))
        pigment.lerp(band, weight * edge)
      }
      // At the fold below the palm and the creation group the light
      // meadow comes forward in a diagonal, under a dark olive orchard.
      if (x < -35 && z > 8) {
        const fleck = fb(x * 0.24, z * 0.48)
        const seam = z - 29 - 0.39 * (x + 54) + 0.57 * fleck
        const light = T.MathUtils.smoothstep(seam, -1.1, 0.62)
        const glaze = color(0x424921).lerp(color(0xc7b840), light)
        const weight = clamp((z - 8) / 12) * clamp((50 - z) / 6) * clamp((-35 - x) / 5)
        pigment.lerp(glaze, weight * (0.48 + 0.17 * fleck))
        const rim = clamp(1 - Math.abs(y - 0.22) / 0.47) * clamp((z - 35) / 3)
        pigment.lerp(color(0xbd7336), rim * weight)
      }
      // In the left panel the shade under the orchard sweeps away
      // from Adam towards a light, pear-shaped glade above Eve.
      if (x < -38 && z > 5 && z < 27) {
        const grain = fb(0.57 * x, 0.41 * z)
        const along = z - 18.4 + 0.27 * (x + 57) + 0.31 * grain
        const under = 1 - T.MathUtils.smoothstep(along, 0.17, 2.24)
        const opening = 1 - T.MathUtils.smoothstep(Math.abs(x + 48.5 + 0.18 * (z - 14)), 1.89, 5.12)
        const light = Math.max(1 - under, opening)
        const grass = color(0x343515).lerp(color(0xb3ac44), clamp(light + 0.12 * grain))
        const weight = clamp((z - 5) / 6) * clamp((27 - z) / 4) * clamp((-38 - x) / 2)
        pigment.lerp(grass, weight * (0.59 + 0.2 * under))
      }
      // Carry the trampled earth down the rabbit passage. At a low
      // viewing angle the lawn is visible behind the lip of the apron.
      if (Math.abs(x - X(385)) < 1.6 && Math.abs(z - Z(799)) < 1.8) {
        const depth = z - Z(799)
        const width = Math.abs(x - X(385)) + 0.38 * Math.max(0, depth)
        const bare = 1 - T.MathUtils.smoothstep(width, 0.59, 1.41)
        const earth = color(0x140f09).lerp(color(0x917036), T.MathUtils.smoothstep(depth, 0, 0.7))
        pigment.lerp(earth, bare * (1 - T.MathUtils.smoothstep(Math.abs(depth), 0.35, 1.46)))
      }
      // A sunlit oval with a trampled outer edge. Measure across the
      // tracks using the two atlas scales, fading the broken ends into
      // the ochre pasture rather than tracing two precise stripes.
      if (Math.abs(x - 1.04) < 26 && Math.abs(z + 16.8) < 14) {
        const dx = x - X(913),
          dz = z - Z(450)
        const stride = fb(x * 0.48, z * 0.71)
        const curve = Math.hypot((dx + 0.91 * clamp((dx - 14) / 6)) / 19.76, dz / 9.06)
        const radius = curve + 0.043 * stride
        const belt = 1 - T.MathUtils.smoothstep(radius, 0.99, 1.22)
        const inner = 1 - T.MathUtils.smoothstep(radius, 0.68, 0.92)
        const track = 1 - T.MathUtils.smoothstep(Math.abs(radius - 1), 0.072, 0.212)
        pigment.lerp(color(0xc9bb4a), (0.26 * belt + 0.38 * inner) * clamp(y * 2))
        pigment.lerp(color(0x5f5324), track * (0.44 + 0.22 * stride) * clamp(y * 2))
      }
      // Above the waterline of the bathers the original has a narrow
      // strip of warm, bare earth. Use height so it follows every inlet.
      if (x > -12 && x < 14 && z > -22 && z < -12) {
        const lip = clamp(1 - Math.abs(y - 0.21) / 0.43)
        pigment.lerp(color(0xae7834), lip * 0.91)
      }
      if (soot > 0 && z < 8) {
        const ash = clamp((y - 0.54) * 0.54)
        pigment.lerp(color(0x493c32).lerp(color(0x192126), high), soot * ash * 0.66)
      }
    }
    if (z > 52) {
      const valley = fb(x * 0.066 + 3.8, z * 0.042)
      const bank = clamp((z - 52) * 0.22) * (1 - soot)
      const sweep = 0.5 + 0.37 * Math.sin(0.44 * x - 0.167 * z + valley * 1.7)
      pigment.lerp(color(0x586426).lerp(color(0xc7bc59), clamp(sweep + valley * 0.42)), bank * 0.67)
    }
    return pigment
  })
  w.ground = g
  w.scene.add(f.mesh(w.paint))
  for (const [key, build] of Object.entries(landscape)) {
    const start = w.scene.children.length
    const meshes = w.baked?.get(key)
    // Replay layout even on a hit. Later sculptures must see the same RNG,
    // tree obstacles, pasture clearings and course splines in both paths.
    build(w, !!meshes)
    if (meshes) {
      for (const { name, geometry } of meshes) {
        const o = new T.Mesh(geometry, w.paint)
        o.name = name
        w.scene.add(o)
      }
    }
    w.captureLandscape?.set(key, w.scene.children.slice(start))
  }
}

function mountains(w, cached) {
  const r = w.r
  // Blue mountains along the back of the panel, and receding lateral ranges.
  if (!cached) ranges(w)
  const draw = cached ? () => {} : spur
  const far = new Forms()
  for (let i = 0; i < 112; i++) {
    const x = r(-132, 132),
      z = r(-134, -80),
      k = r(5, 21)
    draw(far, x, z, k * 1.39, r(6, 19), k, r(-0.35, 0.35))
  }
  for (let i = 0; i < 72; i++) {
    const x = (i % 2 ? 1 : -1) * r(89, 115)
    draw(far, x, r(-70, 94), r(7, 16), r(7, 17), r(7, 21), -0.172 * Math.sign(x))
  }
  if (!cached) w.scene.add(far.mesh(w.paint))
}

// Small round-topped trees run down the two sloping banks. Unlike
// the taller woods on the horizon the crowns touch, with daylight
// between the bare trunks. Keep the gap opposite the glass sphere.
function riverOrchards(w, cached) {
  const m = new Forms(),
    leaves = new Leaves()
  const r = sceneRandom('land/river-orchards', w.cpu)
  for (const [u, v, du, dv, count, size] of [
    [661, 272, 29, -60, 12, 1.04],
    [1125, 228, 38, 47, 10, 1],
    [674, 354, 95, 4, 11, 0.79],
    [1017, 349, 115, -7, 13, 0.89],
    [1167, 364, 98, -3, 10, 0.68],
  ]) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        x = X(u + t * du) + r(-0.07, 0.07),
        z = Z(v + t * dv) + r(-0.11, 0.11)
      const s = size * r(0.93, 1.07)
      if (height(x, z) < 0.16) continue
      const site = plantSite(w, x, z, 0.31 * s, false)
      if (!site) continue
      w.block(x, z, 0.079 * s)
      if (cached) continue
      const y = terrainY(w.ground, x, z)
      const centre = y + 1.175 * s
      m.rod([x, y - 0.094, z], [x, centre, z], 0.083 * s, 0.048 * s, 0x564326, 8)
      const shade = (px, py, pz) =>
        color(0x34411c).lerp(
          color(0x9d9a39),
          clamp(0.45 + 0.62 * (py - centre) - 0.19 * (px - x) + 0.269 * fb(5 * px, 5 * pz + py))
        )
      m.oval([x, centre, z], [0.599 * s, 0.671 * s, 0.599 * s], shade, [], 16)
      for (let j = 0; j < 53; j++) {
        const a = j * 2.399,
          b = 1 - (2 * (j + 0.5)) / 53
        const radius = 0.591 * s * Math.sqrt(1 - b * b)
        const px = x + radius * Math.cos(a),
          pz = z + radius * Math.sin(a),
          py = centre + b * 0.66 * s
        const tint = shade(px, py, pz).multiplyScalar(1.32)
        leaves.leaf(px, py, pz, a, 0.073 * s, 0.044 * s, 0.069 * s, tint)
        if (b > -0.46 && j % 3 === 0) m.oval([px, py, pz], [0.034, 0.039, 0.034], 0xe7d685, [], 7)
      }
    }
  }
  if (!cached) {
    leaves.mesh(m)
    const o = m.mesh(w.paint)
    o.name = 'Цветущие деревья по берегам рек'
    w.scene.add(o)
  }
}

function trees(w, cached) {
  const buried = new Set()
  // Scalloped hedges frame the three basins without closing their shores.
  for (const [u, v, du, dv, n, k] of [
    [60, 601, 336, 24, 39, 1.2],
    [453, 345, 267, 2, 21, 1],
    [1000, 355, 314, -12, 19, 1],
    [773, 599, 510, -20, 38, 0.67],
    [1213, 573, 135, -56, 21, 1.44],
    [9, 221, 393, -31, 35, 1.1],
    [456, 188, 230, -19, 22, 0.91],
    [851, 167, 146, -3, 13, 0.68],
    [1139, 159, 214, 26, 19, 0.84],
    [74, 300, 218, 79, 16, 0.7],
    [432, 478, 67, 213, 23, 0.88],
    [1374, 244, -6, 608, 44, 1.18],
    // The two diagonals flanking the rivers die out at the palace walls.
    [696, 219, -74, 44, 13, 0.74],
    [1114, 216, 75, 23, 10, 0.64],
  ]) {
    const r = sceneRandom('land/hedge/' + v, w.cpu)
    const hedge = new Forms(),
      leaves = new Leaves()
    for (let i = 0; i < n; i++) {
      const x = X(u + (du * i) / n) + r(-0.7, 0.7),
        // Let the grove curve behind the elephant and its tusks.
        clearance = v === 300 ? 46 * Math.exp(-(((x - X(164)) / 5.9) ** 4)) : 0,
        z = Z(v + (dv * i) / n - clearance) + r(-1.1, 1.1)
      const y = height(x, z),
        s = k * r(0.43, 1.51)
      if ((v === 601 && Math.abs(x - X(185)) < 6) || (v === 345 && Math.abs(x - X(625)) < 5)) continue
      if (y < 0.23 || Math.abs(x) < 1.52) continue
      const rises = Array.from({ length: 8 }, () => r(1.67, 2.91))
      const site = plantSite(w, x, z, s)
      // Preserve the placement stream of neighbouring sculptures.
      for (let j = 0; j < (w.cpu ? 40 : 112); j++) r()
      if (!site) continue
      const [tx, tz] = site
      // The row crosses the gold tunnel and the feet of the blue
      // ridges. Buried trunks used to leave detached sprays on the
      // cliff. The irregular edge in front is planted by edenWoods.
      const tunnel = Math.abs(tx - X(100) - 0.8) < 2 && Math.abs(tz - Z(202)) < 3.38
      const blue = tx > X(174) && tx < X(394) && tz < Z(tx < X(194) ? 207 : 205)
      if (v === 221 && (tunnel || blue)) {
        buried.add(w.trees.at(-1))
        continue
      }
      // The bank below the spined sphere carries a low hedge, with
      // an open window between the two groups of taller trees.
      if (Math.abs(tx - X(1206)) < 5.9 && tz > Z(313) && tz < Z(383)) continue
      // The willow at the right fold hangs over the three outstretched
      // hands. Keep its roots in the hedge and leave the bank open.
      const room = Math.hypot(tx - X(1335), tz - Z(264)) - 1.12
      if (room <= 0) continue
      const size = Math.min(s, room / 2.28)
      if (!cached) treeCrown(hedge, leaves, tx, terrainY(w.ground, tx, tz), tz, size, rises, w.ground)
      w.block(tx, tz, 0.13 * size)
    }
    leaves.mesh(hedge)
    if (hedge.shapes.length) w.scene.add(hedge.mesh(w.paint))
  }
  riverOrchards(w, cached)
  // Repeat the scalloped copses in the foreground. Leave a window
  // between the trunks on the axis of the fountain, even on a phone.
  const grove = new Forms(),
    leaves = new Leaves()
  const seed = sceneRandom('land/orchard', w.cpu)
  for (const [x, z, s] of [
    [-5.48, 99.55, 1.48],
    [-7.68, 98.2, 1.23],
    [-10, 99.1, 1.66],
    [5.65, 99.1, 1.42],
    [7.2, 97.5, 1.61],
    [9, 95.8, 1.11],
    [-6.9, 85.1, 1.06],
    [-8.4, 84.7, 1.16],
    [-10.2, 85.4, 0.88],
    [7.8, 75.1, 0.92],
    [9.5, 75.8, 1.36],
    [11.9, 74.4, 1.05],
    [13.5, 75, 0.93],
    [-10.9, 63.2, 1.44],
    [-9.3, 63, 1.03],
    [-7.5, 62, 0.97],
    [-5.85, 61.4, 0.85],
  ]) {
    const y = terrainY(w.ground, x, z)
    if (!cached)
      treeCrown(
        grove,
        leaves,
        x,
        y,
        z,
        s,
        Array.from({ length: 8 }, () => seed(1.67, 2.91)),
        w.ground
      )
    w.block(x, z, 0.25 * s)
  }
  // Keep placement deterministic while removing those trunks from walk planning.
  if (buried.size) w.trees = w.trees.filter((tree) => !buried.has(tree))
  if (!cached) {
    leaves.mesh(grove)
    const group = grove.mesh(w.paint)
    group.name = 'Рощицы над спуском'
    w.scene.add(group)
  }
}

function flowers(w, cached) {
  // The meadow continues this stream, including on cache hits.
  const r = (w.r = sceneRandom('land/flowers', w.cpu))
  // Blooming ridge on either side of the descent.
  for (const sign of [-1, 1]) {
    const turf = new Forms()
    for (let i = 0; i < 154; i++) {
      const x = sign * r(0.8, 11),
        z = r(83, 106)
      const y = terrainY(w.ground, x, z) - 0.05
      const scale = r(0.21, 0.67) * clamp(Math.abs(x) * 0.46)
      // Keep the placement stream identical for the remaining motifs.
      for (let j = 0; j < 8; j++) r()
      const offset = Math.abs(x - trail(z))
      if (!cached && offset > 1.12) herb(turf, x, y, z, scale * (0.65 + 0.35 * clamp(offset - 1)), i)
    }
    if (!cached) w.scene.add(turf.mesh(w.paint))
  }
}

function grassland(w, cached) {
  const r = w.r
  const draw = cached ? () => {} : blade
  for (let i = 0; i < 8; i++) {
    const grass = new Forms()
    for (let j = 0; j < 205; j++) {
      const x = r(-74, 37),
        z = r(-54, 62)
      const layout = height(x, z)
      if ((x > -35 && x < -17 && z < 15 && z > 1) || layout < -0.2) continue
      // Keep the existing placement and scale sequence, but measure the
      // buried foot on the piecewise-linear ground seen by the player.
      const y = terrainY(w.ground, x, z) - 0.027
      const s = layout - 0.041 < 0.19 ? r(0.32, 0.97) : r(0.07, 0.31)
      for (let k = 0; k < 5; k++)
        draw(
          grass,
          x,
          y,
          z,
          r(0, TAU),
          s * r(0.53, 1.44),
          s * 0.093,
          s * r(0.23, 0.92),
          k % 2 ? 0x586124 : 0x858731
        )
      if (!cached && j % 8 === 0) {
        // Five blades splay outwards. The flower at their centre needs
        // its own upright stem, with the same tip weight as the corolla.
        const stem = grass.rod([x, y, z], [x, y + s, z], 0.012, 0.007, 0x68752d, 5)
        const { position, wind } = stem.attributes
        for (let n = 0; n < position.count; n++) wind.setX(n, 0.019 * clamp((position.getY(n) - y) / s))
        grass.oval([x, y + s, z], [0.073, 0.055, 0.071], j % 3 ? 0xf6e4ac : 0xa33721, [], 7, 0.019)
      }
    }
    if (!cached) w.scene.add(grass.mesh(w.paint))
  }
}

export const landscape = { mountains, trees, flowers, grassland }
