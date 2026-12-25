import { MathUtils } from 'three'
import { pulse } from './rig.js'

export const period = 32
export const impacts = [21.4, 18.7, 15.6]
const { smoothstep } = MathUtils

// Pose-space choreography. No simulation state is integrated between
// frames, so distant actors and both ends of a loop meet on the same pose.
export function stageAt(seconds) {
  const t = seconds % period
  const bill = pulse(t, 4, 7.4, 7.7, 11.8)
  const reach = pulse(t, 7.4, 12.3, 13.25, 19.7)
  const slip = pulse(t, 10.4, 16.2, 18.6, 28)
  const release = pulse(t, 14, 16, 20, 25.8)
  const flutter = pulse(t, 4.7, 6.1, 9.1, 11.8)
  const shiver = release * Math.sin(2.37 * t)
  const breath = pulse(t, 6.7, 12.3, 14.5, 24.7)
  return { t, bill, reach, slip, release, flutter, shiver, breath }
}

// Each piece exits below the surface and reappears inside the hem of
// the figure on the left. Slow into the tableau, accelerate into the water.
export function ducatAt(t, k) {
  const since = t - impacts[k]
  const rest = [0.225, 0.602, 0.83][k]
  const before = since < 0
  const q = before
    ? rest + (1 - rest) * Math.max(0, 1 + since / 2.46) ** 2
    : rest * smoothstep(since, 0.06, 2.68)
  const angle = (before ? q - rest : 1 + q - rest) * Math.PI * 2
  return {
    x: -1.114 + 0.395 * q + 0.107 * q * q,
    y: 1.028 - 1.645 * q * q,
    z: -0.154 + 0.324 * q * q,
    angle,
    scale: smoothstep(q, 0, 0.07) * (1 - smoothstep(q, 0.972, 1)),
  }
}
export function play(w, scene, origin) {
  let previous = 0
  function poseAt(seconds) {
    const pose = (scene.pose = stageAt(seconds))
    const { t, breath, slip } = pose
    const stretch = 1 + slip * 0.062
    scene.shell.scale.set(1 - 0.037 * breath, stretch, 1 + 0.029 * breath)
    scene.shell.position.y = origin.y - 6.31 * (stretch - 1)
    scene.shell.material.uniforms.wash.value = breath
    scene.lower.position.y = origin.y - 0.189 * slip
    scene.upper.position.y = origin.y - 0.119 * pose.reach
    scene.coins.forEach((coin, k) => {
      const { x, y, z, angle, scale } = ducatAt(t, k)
      coin.position.set(origin.x + x, origin.y + y, origin.z + z)
      coin.rotation.set(
        1.21 + k * 0.126 + angle,
        0.551 - k * 0.494 + 0.32 * Math.sin(angle),
        0.12 + k * 0.284 + angle
      )
      coin.scale.setScalar(Math.max(0.001, scale))
      if (previous < impacts[k] && t >= impacts[k]) w.chime?.(origin.x - 0.612, origin.z + 0.17, k)
    })
    const dt = Math.min(...impacts.map((hit) => (t >= hit ? t - hit : period)))
    const expanding = smoothstep(dt, 0, 1.89)
    const r = dt >= 2.28 ? 1 : 0.079 + 1.46 * expanding - 0.539 * smoothstep(dt, 1.89, 2.28)
    scene.ripples.scale.set(r, 1, r)
    const next = Math.min(...impacts.map((hit) => (t < hit ? hit - t : period)))
    const quiet = 1 - smoothstep(next, 0, 0.54)
    scene.ripples.position.y = 0.081 - 0.031 * Math.max(quiet, pulse(dt, 1.22, 1.83, 2.15, 2.68))
    scene.ripples.visible = dt > 0
    previous = t
  }
  poseAt(0)
  w.animate.push((t) => {
    if (w.cycle) poseAt(t)
  })
}
