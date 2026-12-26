import { CatmullRomCurve3, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { rings } from '../sculpt.js'
import { sweeper } from './trail.js'

export function banded(w, rider, group) {
  const a = rider.actor
  const n = w.cpu ? 7 : 11,
    sides = w.cpu ? 10 : 16
  const knots = Array.from({ length: 11 }, () => new Vector3())
  const path = Array.from({ length: n * (knots.length - 1) + 1 }, () => new Vector3())
  const m = new Model(w, 990, 531, 'Полосатый хвост в ладонях')
  const slate = color(0x526068),
    dark = color(0x191b22),
    ash = color(0x928c70)
  rings(
    m,
    path.length,
    sides,
    (i, q) => [i, Math.cos(q), Math.sin(q)],
    (i, y, z, k) => {
      const s = i / n
      const q = (TAU * k) / sides
      const band = 0.5 + 0.5 * Math.cos(7.48 * s + 0.43 * Math.sin(q + s))
      return slate
        .clone()
        .lerp(ash, 0.085 * (1 + z) + 0.04 * Math.sin(4 * q + 1.82 * s))
        .lerp(dark, Math.min(0.98, 0.18 + 0.052 * s + 0.402 * band ** 3))
    }
  )
  const sweep = sweeper(
    m,
    group,
    new CatmullRomCurve3(knots),
    path,
    n,
    sides,
    (s) =>
      0.033 +
      0.043 * Math.exp(-0.77 * s) +
      0.018 * Math.exp(-(((s - 6.2) / 1.78) ** 2)) -
      0.0325 * Math.max(0, (s - 7) / 3) ** 1.4
  )
  const axis = new Vector3()
  function trace(t) {
    const mount = a.mount,
      body = mount.b[1]
    const sway =
      0.063 * Math.sin(1.8 * t - 0.13) +
      0.036 * Math.sin(mount.pace * (mount.rideTime ?? t) + mount.phase)
    knots[0].set(-0.93, 1.44, 0.021).applyMatrix4(body)
    knots[1].set(-1.102, 1.723, 0.024).applyMatrix4(body)
    // These two interpolated stations stay inside the fingers even after
    // the last clearance correction has changed a wrist position.
    for (let i = 0; i < 2; i++)
      knots[3 + i]
        .copy(a.tailHands[i])
        .applyMatrix4(a.b[a.body.arms[i].id + 2])
        .applyMatrix4(rider.matrix)
    axis.subVectors(knots[4], knots[3]).normalize()
    knots[2].copy(knots[3]).addScaledVector(axis, -0.112)
    knots[5].copy(knots[4]).addScaledVector(axis, 0.12)
    knots[6].set(-1.608, 2.753, 0.084 + sway).applyMatrix4(body)
    knots[7].set(-2.046, 3.01, 0.147 + 1.27 * sway).applyMatrix4(body)
    knots[8].set(-2.477, 3.045 + 0.18 * sway, 0.205 + 1.6 * sway).applyMatrix4(body)
    knots[9].set(-2.707, 2.916 + 0.47 * sway, 0.25 + 1.96 * sway).applyMatrix4(body)
    knots[10].set(-2.731, 2.719 + 0.64 * sway, 0.296 + 2.11 * sway).applyMatrix4(body)
    sweep()
  }
  ;(w.afterHands ??= []).push(trace)
  trace(0)
}
