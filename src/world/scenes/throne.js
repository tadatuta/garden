import { CubicBezierCurve3, Vector3, MathUtils } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { rings } from '../sculpt.js'
import { period } from '../cycle.js'

// A small curved horn hangs below the captive's toes. The straight fine
// stroke on the painting is read here as a cord between the two eyelets.
export default function (w) {
  const head = w.judgement?.head
  if (!head) return
  const m = new Model(w, 1718, 835, 'Изогнутый рог под ступнями пленника')
  const tube = new CubicBezierCurve3(
    new Vector3(),
    new Vector3(0.49, -0.29, 0),
    new Vector3(1.22, -0.538, 0),
    new Vector3(0.947, -1.128, 0)
  )
  const point = (t, r, a) => {
    const p = tube.getPoint(t),
      d = tube.getTangent(t)
    return [p.x - d.y * r * Math.cos(a), p.y + d.x * r * Math.cos(a), r * Math.sin(a)]
  }
  const radius = (t) => 0.035 + 0.054 * t + 0.158 * t ** 7
  const metal = (x, y, z) =>
    color(0xa16a2a)
      .lerp(color(0xffdf89), 0.16 + 0.49 * Math.max(0, Math.cos(22 * z + 4 * x + 5 * y)) ** 6)
      .multiplyScalar(0.94 + 0.09 * Math.sin(64 * x - 48 * y + 39 * z))
  const outside = rings(m, 49, 36, (j, a) => point(j / 48, radius(j / 48), a), metal)
  m.wash(outside, [1648, 669, 22, 24], 0.29)
  // Reverse the winding down the throat. Only the rolled lip catches light.
  rings(
    m,
    43,
    36,
    (j, a) => {
      const t = 1 - j / 42
      return point(t, radius(t) - 0.016, a)
    },
    (x, y, z) => color(0x1e120d).lerp(color(0xba8141), 0.37 * Math.max(0, -y - 0.83) * 3.3)
  )
  rings(
    m,
    7,
    36,
    (j, a) => {
      const theta = (Math.PI * j) / 6
      return point(1 + 0.005 * Math.sin(theta), radius(1) + 0.008 * (Math.cos(theta) - 1), a)
    },
    (x, y, z) => metal(x, y, z).multiplyScalar(1.7)
  )
  for (const [t, depth, bead] of [
    [0.021, 0.018, 0.018],
    [0.117, 0.032, 0.024],
    [0.149, 0.009, 0.008],
    [0.566, 0.008, 0.008],
    [0.58, 0.008, 0.012],
    [0.596, 0.008, 0.008],
    [0.989, 0.01, 0.015],
  ]) {
    rings(
      m,
      13,
      32,
      (j, a) => {
        const arc = (TAU * j) / 12,
          u = t - depth * Math.cos(arc)
        return point(u, radius(u) + bead * Math.sin(arc), a)
      },
      (x, y, z) => metal(x, y, z).multiplyScalar(1.42)
    )
  }
  const anchors = []
  for (const [t, r] of [
    [0.12, 0.034],
    [0.938, 0.06],
  ]) {
    const p = point(t, radius(t) + r, Math.PI)
    m.ring(p, r, 0.012, metal, [0, 0, 0], 18)
    m.oval(point(t, radius(t), Math.PI), [0.035, 0.03, 0.034], metal, [], 12)
    anchors.push([p[0] - r * 0.66, p[1] + r * 0.24, p[2]])
  }
  const [a, b] = anchors
  m.curl(
    [a, [(a[0] + b[0]) / 2 - 0.013, (a[1] + b[1]) / 2 - 0.012, 0.018], b],
    [0.01, 0.007, 0.01],
    0x79452b,
    18,
    6
  )
  const horn = mount(m, head, [-4.019, -0.218, 0.377])
  horn.userData.foley = {
    profile: ['huff', 14, 0.144, 19, 0.69, 'creak'],
    point: tube.v3.toArray(),
    event: true,
  }

  // The bell lags behind the rising heel, then swings back through the
  // resting angle. Key the breath in the bore to the same reversal.
  let last = 0
  const hand = new Vector3()
  const { chair, arm, heel } = w.judgement
  w.animate.push(() => {
    const { t: beat, bill, flutter, swallow, lift } = w.judgement.pose
    const swing = Math.sin((beat * TAU * 13) / period) * flutter
    // Catch the mouthpiece when the feet slip off the open palm.
    hand.set(-3.711, 10.12, 1.053).applyMatrix4(arm)
    head.worldToLocal(chair.localToWorld(hand))
    const catchHorn =
      beat < 16
        ? MathUtils.smootherstep(swallow, 0.191, 0.367)
        : 1 - MathUtils.smootherstep(lift, 0.622, 0.81)
    horn.position.set(-4.019, -0.218, 0.377).applyMatrix4(heel).lerp(hand, catchHorn)
    horn.rotation.x = -0.102 + 0.048 * swing + 0.082 * flutter * Math.cos(3 * beat)
    horn.rotation.z = -head.rotation.z * 0.66 - 0.081 * bill + swing * (0.032 + 0.109 * flutter)
    if (last < 8 && beat >= 8 && beat - last < 0.45) {
      horn.updateWorldMatrix(true, false)
      w.cue?.('detail', horn)
    }
    last = beat
  })
}
