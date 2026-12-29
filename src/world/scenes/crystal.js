import { westShoal } from '../westShoal.js'
import { roseFigures } from '../roseFigures.js'
import * as T from 'three'
import { person } from '../people.js'
import { pulse } from '../rig.js'
import { cueOffset } from '../events.js'
import { Model } from '../art.js'
import { clamp, color, randomSeed } from '../../paint.js'

export const roseStem = [
  [0, 14, 0],
  [-0.08, 19.95, 0.03],
  [-3.21, 21, 0],
  [-5, 18.54, 0],
  [-3.57, 17.44, 0],
]

// The olive and straw fans above the thorn cup (atlas tiles 5 and 21).
export default function (w) {
  const r = randomSeed(610322)
  const tree = new Model(w, 610, 322, 'Деревце в чаше розовой башни')
  const barkShade = color(0x453b26),
    barkOchre = color(0xa09353)
  const leafShadow = color(0x726438),
    leafOlive = color(0xa8aa53),
    leafGold = color(0xe4d787),
    leafLight = color(0xf2e6a0)
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.47, 0.51, -0.04, 0, 0.62, 0.24, 0.43, 0.67, 0.06, 0.13, 1, -0.08, 0, 0.55, -0.13],
      3
    )
  )
  leaf.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4, 0, 1, 5, 0, 5, 3, 1, 4, 5, 5, 4, 3])
  leaf.computeVertexNormals()
  const facets = [0.72, 0.92, 1.08, 0.98, 1.04, 0.8]
  for (const [x, y, z, width, flex] of [
    [-0.66, 4.25, -0.51, 0.63, 0.086],
    [-0.82, 5.34, 0.42, 0.94, 0.142],
    [0.58, 5.53, -0.27, 0.86, 0.116],
    [1.41, 4.17, 0.32, 0.8, 0.098],
    [1.28, 2.71, -0.32, 0.67, 0.071],
  ]) {
    const foot = [x * 0.11, 0, z * 0.2],
      fork = [x, y, z]
    const bark = (px, py, pz) =>
      barkShade.clone().lerp(barkOchre, clamp(0.14 + 0.085 * py + 0.12 * (pz - z) - 0.09 * (px - x)))
    // The shared wind field keeps each fork, twig and leaf base in contact.
    const bend = (height) => flex * clamp((height - 0.35) / (y + width - 0.35)) ** 2
    tree.curl(
      [foot, [x * 0.18, y * 0.46, z * 0.53], [x * 0.4, y * 0.78, z * 0.81], fork],
      [0.079, 0.058, 0.039, 0.024],
      bark,
      17,
      7,
      bend
    )
    for (let j = 0; j < 20; j++) {
      const spread = (j + 0.5) / 20,
        a = j * 2.4 + x,
        reach = width * Math.sqrt(spread) * (0.92 + 0.08 * Math.cos(j * 1.71))
      const dx = Math.sin(a) * reach + 0.12 * x * spread,
        dz = 0.71 * Math.cos(a) * reach,
        dy = width * (Math.sqrt(1 - spread) - 0.18 * spread)
      // Bare spines arch into the fans, then bend down toward the loose outer leaves.
      let centres
      if (!w.cpu || j % 4 !== 2) {
        const twig = tree.curl(
          [fork, [x + dx * 0.44, y + dy * 0.62 + 0.27 * reach, z + dz * 0.44], [x + dx, y + dy, z + dz]],
          [0.019, 0.011, 0.003],
          bark,
          4,
          4,
          bend
        )
        const { path, tubularSegments } = twig.parameters
        centres = path.getSpacedPoints(tubularSegments)
      }
      for (let k = 0; k < 10; k++) {
        // Keep each leaf's seeded values even when it is skipped on lite.
        const length = r(0.135, 0.238),
          turn = r(0.45, 1.56),
          pigment = r(0.05, 0.68)
        if (!centres || (w.cpu ? k % 2 === 0 : k === 2 || k === 6)) continue
        const station = (0.4 + 0.065 * k) * (centres.length - 1),
          segment = Math.floor(station)
        const p = centres[segment].clone().lerp(centres[segment + 1], station - segment)
        const g = leaf
          .clone()
          .scale(0.109, length * (0.91 + 0.16 * spread), 0.14)
          .rotateZ(turn + 0.7 * spread * (k / 9))
          .rotateY(a + k * 2.4)
          .translate(p.x, p.y, p.z)
        const light = clamp(0.37 + 0.42 * dy - 0.16 * dx + 0.15 * dz)
        const shade = leafShadow
          .clone()
          .lerp(leafOlive, clamp(0.27 + pigment * 0.75 + 0.38 * light))
          .lerp(leafGold, clamp((pigment - 0.32) * 1.45 + 0.29 * light))
        tree.ink(g, (_x, _y, _z, i) =>
          shade
            .clone()
            .multiplyScalar(facets[i])
            .lerp(leafLight, i === 4 ? light * pigment * 0.55 : 0)
        )
        const { position, wind } = g.attributes
        for (let i = 0; i < position.count; i++) {
          const distance = leaf.attributes.position.getY(i)
          wind.setX(i, bend(position.getY(i)) + distance ** 2 * length * 0.14 * Math.sin(a + k * 2.4))
        }
      }
    }
  }
  const crown = tree.place(1, 0, 0, 16.1)
  crown.geometry.computeBoundingSphere()
  crown.geometry.boundingSphere.radius += 0.18
  crown.position.x += 0.33
  crown.position.z -= 0.298
  crown.userData.foley = { profile: ['brush', 32, 0.14, 31, 0.87, 'silk'], point: [0, 3.6, 0] }

  // The built thorn stem supports the thread and the acrobat.
  const stem = new T.CatmullRomCurve3(roseStem.map((p) => new T.Vector3(...p)))
  const briar = new Model(w, 610, 322, 'Шипы над галереей')
  for (let i = 0; i < 24; i++) {
    const u = 0.24 + i * 0.0315
    const p = stem.getPoint(u),
      d = stem.getTangent(u)
    // The two feet straddle the central thorn on the crest.
    if (Math.abs(p.x + 2.86) < 0.217 || Math.abs(p.x + 2.42) < 0.21) continue
    const size = (1 - u) * 0.42
    briar.rod(
      p.toArray(),
      [p.x + size * d.y, p.y - size * d.x, p.z + size * Math.sin(i * 2.4)],
      size * 0.26,
      0.003,
      i % 3 ? 0x952f31 : 0x71262c,
      6
    )
  }
  const crest = stem.getPoint(0.453)
  briar.rod(crest.toArray(), [crest.x - 0.06, crest.y + 0.203, 0.021], 0.049, 0.002, 0x912d2d, 8)
  briar.place(1, 0, 0, 0)
  const berryCenter = [0, -2.1, 0]
  // In the scan the figure stands on the outside of the arch. Place
  // the soles against the built tube, whose faceting differs on mobile.
  const arch = w.scene.getObjectByName('Полый розовый дворец')
  if (arch) {
    const o = person(w, 583, 77, 0.94, Math.PI / 2, 'balance', 3, 21, 0, 0, false, true)
    o.name = 'На колючей дуге'
    o.position.copy(arch.position).add(new T.Vector3(-2.71, 0, 0.006))
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
    arch.updateMatrixWorld()
    const support = o.actor.body.legs.map(({ ankle }) => {
      // Rest the heel or ball on the highest contact, not the hollow arch.
      return Math.max(
        ...[-0.022, 0.116].map((l) => {
          ray.ray.origin.copy(o.position)
          ray.ray.origin.x += (ankle[2] + l) * o.scale.z
          ray.ray.origin.z -= ankle[0] * o.scale.x
          ray.ray.origin.y += 23
          return ray.intersectObject(arch, false)[0].point.y
        })
      )
    })
    o.position.y = (support[0] + support[1]) * 0.5 - 0.002
    o.rotation.x = -Math.atan2(support[1] - support[0], 0.474 * o.scale.z)
    const period = 16.8
    const gazePoint = new T.Vector3()
    o.actor.focusTarget = () => bob.localToWorld(gazePoint.fromArray(berryCenter))
    o.actor.study = (t) => {
      const check = pulse(t % period, 3.2, 4.59, 5.14, 7.5)
      const steady = pulse(t % period, 5.05, 5.84, 6.12, 7.8)
      return {
        fix: 0.52 * check,
        squint: 0.13 * check,
        pitch: 0.083 * check,
        brow: 0.24 * check,
        tilt: -0.049 * steady,
        breath: -0.28 * steady,
      }
    }
    Object.assign(o.actor.body.face, {
      voice: ['sigh', 6, 0.083, period, 1.12],
      breathAt: 5.62,
      breathPeriod: period,
    })
  }
  const fruit = new Model(w, 610, 322, 'Красный плод на нити')
  const anchor = stem.getPoint(0.34)
  fruit.rod([0, 0, 0], [0, -1.97, 0], 0.018, 0.012, 0x614329, 6)
  const berry = fruit.oval(
    berryCenter,
    [0.215, 0.205, 0.213],
    (x, y) => color(0x641f1d).lerp(color(0xd27135), clamp(0.47 + 1.9 * (y + 2.1) - x)),
    [],
    16
  )
  fruit.wash(berry, [595, 118, 5, 5], 0.49)
  fruit.oval([-0.077, -2, 0.165], [0.044, 0.042, 0.03], 0xffdbac, [], 7)
  const bob = fruit.place(1, 0, 0, anchor.y)
  bob.position.x += anchor.x
  bob.position.z += anchor.z
  const cue = [16.8, 4.32]
  bob.userData.foley = {
    key: 'crystal/thread',
    profile: ['silk', 5.8, 0.042, cue[0], 1.15],
    cue,
    point: [0, -0.11, 0],
  }
  w.animate.push((t) => {
    const lean = cueOffset(t, cue, 1.23)
    const stretch = pulse(lean, -1.19, 0, 0.14, 1.15)
    const rebound = pulse(lean, 0.57, 1.57, 1.63, 3.13)
    const after = pulse(lean, 2.48, 3.66, 3.74, 5.71)
    bob.rotation.z = 0.092 * stretch - 0.056 * rebound + 0.025 * after
    bob.rotation.x = -0.024 * stretch + 0.036 * rebound - 0.014 * after
  })
  if (arch) roseFigures(w)
  westShoal(w)
}
