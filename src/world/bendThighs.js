import { MathUtils } from 'three'

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// The dense rows of the Rocketbox shorts double back over one another
// between the saddle and the loaded knee. Fair those rows along the
// thigh, restoring their transverse radius after each relaxation step.
export function bendThighs(p, index, joints, { pelvis, legs, theta }) {
  const { hip, knee } = legs[1]
  const length = Math.hypot(knee[2], pelvis - knee[1])
  const s = knee[2] / length,
    c = (pelvis - knee[1]) / length
  const spread = (knee[0] - hip[0]) / length
  const patches = [],
    rings = new Array(p.length / 3)
  for (let i = 0; i < p.length; i += 3) {
    const bone = joints[i]
    if (bone !== 1 && bone !== 19 && bone !== 22 && bone !== 20 && bone !== 23) continue
    const y = p[i + 1] - pelvis,
      axial = s * p[i + 2] - c * y
    const gain = (1 - smoothstep(axial, 0.308, 0.372)) * (1 - smoothstep(y, -0.121, -0.04))
    if (!gain) continue
    const neighbours = []
    rings[i / 3] = neighbours
    patches.push({ i, gain, neighbours })
  }
  for (let k = 0; k < index.length; k++) rings[index[k]]?.push(3 * index[k % 3 === 2 ? k - 2 : k + 1])
  for (let pass = 0; pass < 36; pass++) {
    for (const { i, gain, neighbours } of patches) {
      for (let axis = 0; axis < 3; axis++) {
        let sum = 0
        for (const v of neighbours) sum += p[v + axis]
        p[i + axis] += 1.53 * gain * (sum / neighbours.length - p[i + axis])
      }
      const x = p[i],
        y = p[i + 1] - pelvis,
        z = p[i + 2]
      const axial = s * z - c * y
      const front = c * z + s * y,
        lateral = Math.abs(x) - hip[0] - axial * spread
      const radius = Math.hypot(front, lateral)
      if (!radius) continue
      const target = 0.102 - 0.041 * smoothstep(axial, 0.16, 0.33)
      // Fade the radial constraint at the shared seam so neighbouring
      // triangles cannot be pulled onto opposite cylinders.
      const side = smoothstep(Math.abs(x), 0.009, 0.067)
      const scale = (target / radius - 1) * smoothstep(axial, 0.083, 0.168) * gain * 0.85 * side
      p[i] += Math.sign(x) * scale * lateral
      p[i + 1] += scale * front * s
      p[i + 2] += scale * front * c
    }
  }
  const ct = Math.cos(theta),
    st = Math.sin(theta)
  for (let i = 0; i < p.length; i += 3) {
    const bone = joints[i]
    if (bone !== 1 && bone !== 2 && bone !== 19 && bone !== 22) continue
    const y = p[i + 1] - pelvis,
      x = Math.abs(p[i]),
      z = p[i + 2]
    // A head turn loads the collar along the tilted spine.
    if (bone === 2 && joints[i + 1] === 3)
      joints[i + 2] = Math.round(255 * smoothstep(y * ct + z * st, 0.586, 0.714))
    // Rebind the redistributed rows. The saddle follows the pelvis
    // continuously even where the two thighs turn in opposite directions.
    const axial = s * z - c * y
    if (bone !== 2 && axial < 0.321 && y < 0.01) {
      const w = smoothstep(axial, 0.128, 0.283) * smoothstep(x, 0.015, 0.071)
      const thigh = legs[Number(p[i] > 0)].thigh
      joints[i] = w > 0.5 ? thigh : 1
      joints[i + 1] = w > 0.5 ? 1 : thigh
      joints[i + 2] = Math.round(255 * Math.min(w, 1 - w))
    }
    // Recover the paired gluteal arcs and the sacral groove lost
    // when interpolating between the two sides of the control cage.
    if (y < -0.15 || y > 0.244 || z > 0.055 || x > 0.22) continue
    const weight = smoothstep(-z, -0.05, 0.025) * bell((y - 0.032) / 0.087)
    p[i + 2] += weight * (0.036 * bell(x / 0.034) - 0.041 * bell((x - 0.084) / 0.061))
  }
}
