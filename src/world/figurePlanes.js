// The one-off sculptures in the right wing have independent axes and
// proportions. Follow the ordered rings of each original carving, before
// welding the arms and legs. No view vector, bone or per-frame state.
import { section, supporting } from './cast.js'
import { deferSpan } from './nativeSpan.js'
import { Vector3, MathUtils } from 'three'

const spot = (t, r) => Math.exp(-((t / r) ** 2))
const turn = Math.PI * 2
const mix = MathUtils.smoothstep

function wash(c, i, chalk, lake, shade) {
  const value = 1 + chalk - shade
  c.setXYZ(
    i,
    c.getX(i) * (value + 0.048 * lake),
    c.getY(i) * (value - 0.103 * lake),
    c.getZ(i) * (value - 0.134 * lake + 0.033 * shade)
  )
}

// Use the mean of the whole section, including the twisted and sheared
// sections of the fallen player. Preserve the end rings at both joins.
function centres(p, sides) {
  const rows = []
  const v = new Vector3()
  for (let start = 0; start < p.count; start += sides) {
    const centre = new Vector3()
    for (let i = start; i < start + sides; i++) centre.add(v.fromBufferAttribute(p, i))
    rows.push(centre.multiplyScalar(1 / sides))
  }
  return rows
}

export function modelTrunk(g, sides, { hip, chest, front = 0, reach = 0, strength = 0.5, support = 0 }) {
  const { position: p, color: c } = g.attributes
  const rows = centres(p, sides)
  const v = new Vector3()
  for (let j = 1; j < rows.length - 1; j++) {
    const h = (j - hip) / (chest - hip)
    const end = mix(j, 0, 2) * mix(rows.length - 1 - j, 0, 2)
    for (let k = 0; k < sides; k++) {
      const i = j * sides + k
      const angle = (k * turn) / sides - front
      const x = Math.sin(angle),
        u = Math.abs(x),
        f = Math.cos(angle)
      const a = Math.max(f, 0),
        b = Math.max(-f, 0)
      const lift = reach * x
      // The underarm crosses the pectoral as the arm is drawn in.
      const breast = spot(u - 0.49, 0.35) * spot(h - 0.91 - lift, 0.178)
      const fold = spot(u - 0.5, 0.36) * spot(h - 0.739 - lift - 0.22 * (u - 0.47) ** 2, 0.074)
      const axilla = spot(u - 0.824, 0.138) * spot(h - 0.938 - lift - 0.45 * (u - 0.8), 0.16)
      const notch = spot(x, 0.187) * spot(h - 1.187, 0.13)
      const collar = spot(h - 1.102 - 0.153 * u - lift, 0.082) * spot(u - 0.45, 0.38)
      const shoulder = spot(u - 0.93, 0.142) * spot(h - 1.107 - lift, 0.157)
      const arch = spot(h - 0.727 + 0.322 * u, 0.082) * spot(u - 0.485, 0.346)
      const belly = spot(x, 0.56) * spot(h - 0.32, 0.306)
      const navel = spot(x - 0.035, 0.134) * spot(h - 0.338, 0.106)
      const groin = spot(h + 0.112 - 0.293 * u, 0.086) * spot(u - 0.555, 0.325)
      const pubis = spot(x, 0.32) * spot(h + 0.023, 0.122)
      const crest = spot(u - 0.745, 0.23) * spot(h - 0.122 + 0.135 * u, 0.114)
      // Keep the cleft short. At the sacrum it opens out towards the
      // two dimples, with a much shallower groove up the spine.
      // The original rings already tilt with the pelvis. Raising an arm
      // must not lift the corresponding thigh or shift the gluteal fold.
      const seat = spot(u - 0.446, 0.323) * spot(h + 0.061, 0.203)
      const underSeat = spot(u - 0.424, 0.312) * spot(h + 0.253 - 0.084 * u, 0.078)
      const cleft = spot(x, 0.155) * spot(h + 0.146, 0.213)
      const dimple = spot(u - 0.362, 0.154) * spot(h - 0.157, 0.093)
      const seam = spot(x, 0.145) * spot(h - 0.62, 0.556)
      const erector = spot(u - 0.214, 0.171) * spot(h - 0.466, 0.364)
      const blade = spot(u - 0.46 + 0.58 * (h - 0.94), 0.245) * spot(h - 0.918 - 0.73 * lift, 0.214)
      const ridge = spot(u - 0.311 + 0.43 * (h - 0.91), 0.093) * spot(h - 0.903 - 0.66 * lift, 0.183)
      const high =
        a * (0.073 * breast + 0.059 * collar + 0.033 * arch + 0.043 * belly + 0.052 * pubis) +
        b * (0.131 * seat + 0.066 * blade + 0.042 * erector) +
        0.047 * shoulder +
        0.036 * crest
      const low =
        a * (0.057 * fold + 0.061 * axilla + 0.053 * notch + 0.063 * navel + 0.056 * groin) +
        b * (0.147 * cleft + 0.046 * dimple + 0.069 * seam + 0.04 * ridge + 0.055 * underSeat)
      const warmth =
        a * (0.78 * fold + 0.45 * groin + 0.5 * axilla) + b * (cleft + 0.51 * dimple) + 0.24 * crest
      // Positive support protects the front resting against an object,
      // negative support the grounded back. Keep the contact silhouette.
      const free = 1 - mix(f * support, 0, 0.52)
      v.fromBufferAttribute(p, i)
        .sub(rows[j])
        .multiplyScalar(
          1 + end * free * (section(supporting(), 4, h / 1.18, angle) - 1 + strength * (high - low))
        )
        .add(rows[j])
      p.setXYZ(i, v.x, v.y, v.z)
      wash(c, i, end * 0.84 * high, end * warmth, end * 1.31 * low)
    }
  }
  g.computeVertexNormals()
  return deferSpan(g, supporting(), 4, sides, 0, undefined, null, front)
}

// The concave face of a bent elbow or knee follows the angle between
// the bones. Restrict the deformation to the inside of the bend.
export function modelJoint(g, sides, joint, leg = false, model = supporting(), wrist) {
  const { position: p, color: c } = g.attributes
  const rows = centres(p, sides)
  const proximal = rows[0].clone().sub(rows[joint]).normalize()
  const distal = rows.at(-1).clone().sub(rows[joint]).normalize()
  const inside = proximal.add(distal)
  const amount = mix(inside.length(), 0.12, 1.3)
  inside.normalize()
  // Carvers place extra rings close to a bend. Measure each bone along
  // its centreline so the crease doesn't follow the sampling density.
  const lengths = [0]
  for (let j = 1; j < rows.length; j++) lengths.push(lengths[j - 1] + rows[j].distanceTo(rows[j - 1]))
  const v = new Vector3()
  const tangent = new Vector3()
  const across = new Vector3()
  for (let j = 1; j < rows.length - 1; j++) {
    const length = j < joint ? lengths[joint] : lengths.at(-1) - lengths[joint]
    const t = (lengths[j] - lengths[joint]) / Math.max(length, 1e-6)
    tangent.subVectors(rows[j + 1], rows[j - 1]).normalize()
    across.copy(inside).projectOnPlane(tangent)
    // Fade out at a hairpin instead of flipping the inside of the fold.
    across.divideScalar(Math.max(0.36, across.length()))
    for (let k = 0; k < sides; k++) {
      const i = j * sides + k
      v.fromBufferAttribute(p, i).sub(rows[j])
      const d = v.dot(across) / Math.max(0.00001, v.length())
      const crease = amount * spot(t, 0.17) * mix(d, 0.01, 0.88)
      const cap = amount * spot(t, 0.24) * mix(-d, 0.23, 0.9)
      const tendon = amount * spot(t - 0.35, 0.29) * spot(Math.abs(d) - 0.25, 0.32)
      const part = (leg ? 2 : 0) + Number(t > 0)
      const radius = section(model, part, t < 0 ? 1 + t : t, (k * turn) / sides)
      v.multiplyScalar(radius - 0.063 * crease - 0.025 * tendon).add(rows[j])
      p.setXYZ(i, v.x, v.y, v.z)
      wash(c, i, 0.083 * cap + 0.048 * tendon, crease + 0.49 * cap, 0.11 * crease)
    }
  }
  g.computeVertexNormals()
  return deferSpan(g, model, leg ? 2 : 0, sides, 0, wrist, joint)
}
