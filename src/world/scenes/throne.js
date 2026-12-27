import { CubicBezierCurve3, Vector3, MathUtils } from 'three'
import { color, fb, TAU } from '../../paint.js'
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
  const point = (t, r, a, advance = 0) => {
    const p = tube.getPoint(t),
      d = tube.getTangent(t)
    const flare = MathUtils.smoothstep(t, 0.77, 1)
    const tilt = 0.4 * flare
    const cross = r * Math.cos(a)
    const depth = r * (1 - 0.18 * flare) * Math.sin(a)
    const along = advance * Math.cos(tilt) - depth * Math.sin(tilt)
    return [
      p.x - d.y * cross + d.x * along,
      p.y + d.x * cross + d.y * along,
      depth * Math.cos(tilt) + advance * Math.sin(tilt),
    ]
  }
  const radius = (t) => 0.035 + 0.054 * t + 0.158 * t ** 7
  // Carry the raised ferrule and the paired ridges at the bend in the wall itself.
  const collars = [
    [0.022, 0.019, 0.015],
    [0.117, 0.023, 0.018],
    [0.566, 0.009, 0.009],
    [0.592, 0.009, 0.008],
  ]
  const steps = w.cpu ? 20 : 36
  const sides = w.cpu ? 20 : 32
  const stations = Array.from({ length: steps + 1 }, (_, j) => j / steps)
  for (const [centre, width] of collars) {
    for (const part of [-1, -0.55, 0, 0.55, 1]) stations.push(centre + width * part)
  }
  const profile = [...new Set(stations)]
    .sort((a, b) => a - b)
    .map((t) => {
      let ridge = 0
      for (const [centre, width, height] of collars) {
        ridge += height * (1 - MathUtils.smoothstep(Math.abs(t - centre), 0, width))
      }
      return { t, r: radius(t) + ridge, ridge, advance: 0 }
    })
  // Continue the same metal over the rolled edge and into the shaded bore.
  const lipStart = profile.length
  const lipSteps = w.cpu ? 5 : 8
  for (let j = 1; j <= lipSteps; j++) {
    const arc = (Math.PI * j) / lipSteps
    profile.push({ t: 1, r: radius(1) - 0.01 * (1 - Math.cos(arc)), advance: 0.013 * Math.sin(arc) })
  }
  const boreStart = profile.length
  for (let j = steps - 1; j >= 0; j--) {
    const t = j / steps
    profile.push({ t, r: radius(t) - 0.02, advance: 0 })
  }
  const metal = (x, y, z) => color(0x8b632d).lerp(color(0xd8a858), 0.34 + fb(11 * x, 9 * y + 3 * z))
  const shell = rings(
    m,
    profile.length,
    sides,
    (j, a) => {
      const { t, r, advance } = profile[j]
      return point(t, r, a, advance)
    },
    (x, y, z, i) => {
      const j = Math.floor(i / sides),
        a = (TAU * (i % sides)) / sides
      const { t, ridge } = profile[j]
      if (j >= boreStart) {
        const rimLight = MathUtils.smoothstep(t, 0.77, 1) * (0.38 + 0.23 * Math.cos(a + 0.7))
        return color(0x241a13).lerp(color(0x987342), rimLight)
      }
      const sheen = Math.max(0, Math.cos(a - 1.05 - 0.23 * t))
      const polish = 0.48 * sheen ** 4 + 0.33 * sheen ** 18
      const edge = j >= lipStart ? 0.16 : 9 * ridge
      return metal(x, y, z)
        .lerp(color(0xe7c46e), polish + edge)
        .multiplyScalar(0.84 + 0.16 * sheen + 0.1 * fb(26 * z + 12 * x, 6 * t + 15 * y))
    }
  )
  m.wash(shell, [1648, 669, 22, 24], 0.29)
  const art = shell.attributes.art
  for (let i = lipStart * sides; i < art.count; i++) art.setZ(i, 0)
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
