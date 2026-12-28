import { DynamicDrawUsage, MathUtils, Sphere, Vector3 } from 'three'

const { smoothstep, smootherstep, lerp } = MathUtils

// Heights and distances are in the working model's frame (before the
// throne's similarity transform). The uppermost row starts inside the seat.
export const hem = 3.192
export const crown = 6.706
export const detach = 19.14
const gravity = 3.56 // same slow time as the falling ducats
export const tailDrop = (t) => 0.5 * gravity * Math.max(0, t - detach) ** 2

// Each row is a material cross section. The first weight draws down the
// bottom, the second carries the shoulders of the drop. The last rows
// stretch all the way to the seat until both heels have cleared the bore.
function descent(y, lower, upper, tail) {
  const carried = lerp(lower, upper, smoothstep(y, 4.44, 5.76))
  return lerp(carried, tail, smoothstep(y, 5.8, crown))
}

// Radius in the moving frames of the two bodies. The folds around the
// raised hands and the inverted shoulders need more room than the ankles.
// Only the unsupported length in between can draw out into a thin strand.
function section(y, lower, upper, t) {
  const a = y + lower,
    b = y + upper
  const hips = (0.64 + 0.68 * smoothstep(a, 3.17, 4.18)) * (1 - smoothstep(a, 4.59, 6.38))
  const shoulders = 1.32 * smoothstep(b, 3.81, 5.17) - 0.53 * smoothstep(b, 5.38, 7.17)
  const ankles = (shoulders - 0.237 * smoothstep(b, 7.1, 8.58)) * (1 - smoothstep(b, 8.75, 9.84))
  // The connecting strand narrows with extension. Its thicker folds
  // travel with the material, thinning again just ahead of the ankle.
  const thread =
    (1.02 + 0.19 * Math.sin(a * 3.7) + 0.08 * Math.sin(7.1 * a)) / (1 + 1.09 * (lower - upper))
  const neck = smoothstep(b, 8.81, 9.71)
  const tail = lerp(
    0.345,
    0.025 + 0.085 * (1 - smoothstep(b, 9.46, 11.5)),
    smootherstep(t, 18.81, detach)
  )
  const band = lerp(thread, tail, neck)
  const body = Math.max(hips, ankles)
  const gap = Math.max(0, 0.24 - Math.abs(body - band))
  return Math.max(body, band) + (gap * gap) / 0.96
}

// At the well the two flanks draw in past the bent heads. The hands pass
// on the camera side, where the opening is wide. Use a soft radial limit.
function clearance(x, z) {
  const a = Math.atan2(z, x)
  const right = 1 - (a < 0 ? smoothstep(-a, 0.56, 0.85) : smoothstep(a, 0.29, 0.54))
  const left = 1 - smoothstep(Math.PI - Math.abs(a), 0.21, 0.57)
  return 1.3 - 0.67 * right - 0.39 * left
}

export function membraneMotion(shell, profile, sides) {
  const g = shell.geometry
  const { position, normal } = g.attributes
  const rest = position.clone()
  g.setAttribute('bindPoint', rest)
  position.setUsage(DynamicDrawUsage)
  normal.setUsage(DynamicDrawUsage)
  // Include the whole descent, even when the first rows are below the
  // opaque water. Three must not cull a moving tip using the bind bounds.
  g.boundingSphere = new Sphere(new Vector3(0, 3, 0), 5.1)
  const limit = Float32Array.from({ length: position.count }, (_, i) =>
    clearance(rest.getX(i), rest.getZ(i))
  )
  const { wash, pressure, crest } = shell.material.uniforms
  let held = false
  return (pose, first, second, water) => {
    const { t, breath } = pose
    const fresh = t >= 22.28
    const growth = fresh ? smootherstep(t, 22.28, 25.35) : 1
    const tail = fresh ? 0 : tailDrop(t)
    const upper = fresh ? 0 : second
    const lower = fresh ? 0 : Math.max(first, upper)
    const recess = 7.57 // under the seat board, above the shaded opening
    const lip = recess * (1 - growth) + hem * growth - lower
    shell.visible = crown - tail > water - 0.21 && growth > 0.001
    pressure.value = pose.pressure
    crest.value = pose.crest
    wash.value = breath
    const atRest = t <= 7 || t >= 28
    if (held && atRest) return lip
    held = atRest
    const drawn = smootherstep(t, 13.54, 16.31) * (fresh ? 0 : 1)
    const separated = fresh ? 0 : smootherstep(t, detach, detach + 0.22)
    const load = 0.055 * pose.slip + 0.094 * pose.release
    // The reaching hand of the next inverted figure pushes the film
    // forwards briefly as it passes the narrow shoulder of the fresh lobe.
    const hand = smootherstep(t, 25.94, 26.47) * (1 - smootherstep(t, 27.22, 27.88))
    const settle = fresh
      ? Math.sin(8 * (t - 23.47)) *
        Math.exp(-1.65 * Math.max(0, t - 23.47)) *
        smoothstep(t, 23.44, 23.64) *
        (1 - smoothstep(t, 26, 27))
      : 0
    for (let j = 0; j < profile.length; j++) {
      const { x: r, y } = profile[j]
      const distance = descent(y, lower, upper, tail)
      const height = recess * (1 - growth) + y * growth - distance
      const belly = smoothstep(y, 3.21, 4.08) * (1 - smoothstep(y, 4.93, 6.28))
      const wave = pose.pressure * Math.exp(-9 * (y - pose.crest) ** 2)
      const support =
        r +
        load * (1 - smoothstep(y, hem, 4.32)) +
        0.052 * belly * settle +
        0.088 * hand * smoothstep(y, 5.06, 5.47) * (1 - smoothstep(y, 5.93, 6.37))
      let radius = lerp(support, section(height, lower, upper, t), drawn) * (1 + 0.043 * wave)
      // Surface tension rounds the broken end into a bead. Measure from
      // the falling tip so the pinched edge follows it down to the water.
      const depth = crown - tail - height
      if (separated && depth < 0.38) {
        const bead = 0.001 + 0.066 * Math.sqrt(smoothstep(depth, 0, 0.098))
        radius = lerp(radius, bead, separated * (1 - smoothstep(depth, 0.14, 0.38)))
      }
      const opening = fresh
        ? 1 -
          0.5 *
            smoothstep(y, hem, 4.32) *
            (1 - smoothstep(growth, 0, 0.72)) *
            (1 - smoothstep(y, 4.8, 6.45))
        : 1
      const scale = (radius * opening) / r
      const well = smoothstep(height, -1.5, -0.67) * (1 - smoothstep(height, 1.96, 2.87))
      const free = drawn * (1 - smoothstep(radius, 0.22, 0.79)) * (1 - smoothstep(height, 5.37, 6.3))
      const driftX = free * (0.073 * Math.sin(3.37 * y - 2.7 * t) + 0.051 * Math.sin(1.65 * height))
      const driftZ = free * (0.057 * Math.sin(1.97 * y - 1.58 * t))
      for (let i = j * sides; i < (j + 1) * sides; i++) {
        const x = rest.getX(i) * scale * (1 - 0.024 * breath)
        const z = rest.getZ(i) * scale * (1 + 0.019 * breath)
        let k = 1
        if (well > 0) {
          const d = Math.sqrt(x * x + z * z)
          const diff = d - limit[i]
          k -= (well * 0.5 * (diff + Math.sqrt(diff * diff + 0.0016))) / d
        }
        position.setXYZ(i, x * k + driftX, height + (rest.getY(i) - y) * growth, z * k + driftZ)
      }
    }
    position.needsUpdate = true
    g.computeVertexNormals()
    return lip
  }
}
