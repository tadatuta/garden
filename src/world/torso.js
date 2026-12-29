// Model the sitter in the same curved frame as the original cross sections.
// All distances are in metres before the individual height is applied.
const bell = (x) => Math.exp(-x * x)
function wash(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}
export function torsoStudy(body, k, lite, pelvic = false) {
  const { pose, pelvis, theta, hips, dip, yaw, feminine } = body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const bent = pose === 'bend',
    seated = pose === 'sit' || pose === 'ride'
  // Measure the arms in the tilted rib frame once the cage has been
  // assembled. An arm reaching forward pulls the fold towards the sternum,
  // while an overhead reach lifts it towards the shoulder.
  const loads = []
  function shoulderLoad(d) {
    const arm = body.arms.find((a) => a.d === d)
    if (!arm?.elbow) return { lift: 0, forward: 0 }
    const { shoulder, elbow } = arm
    const dx = elbow[0] - shoulder[0],
      dy = elbow[1] - shoulder[1],
      dz = elbow[2] - shoulder[2]
    const length = Math.hypot(dx, dy, dz) || 1
    // Measure protraction along the turned chest. On an outstretched
    // arm a sideways reach can otherwise register as a lifted scapula.
    const forward = (dz * c - dy * s) * Math.cos(yaw) + dx * Math.sin(yaw)
    return {
      lift: wash((0.9 + (dy * c + dz * s - dx * dip) / length) / 1.65),
      forward: wash((0.13 + forward / length) / 1.1),
    }
  }
  const level = [0.391, 0.386, 0.381, 0.387, 0.382, 0.397][k]
  const width = [0.06, 0.065, 0.066, 0.063, 0.064, 0.057][k]
  const centreline = [0.074, 0.079, 0.079, 0.076, 0.081, 0.073][k]
  const fullness = [0.037, 0.032, 0.042, 0.035, 0.038, 0.033][k]
  // The shoulder girdle and pelvic girdle do not rotate as a block.
  // Unwind each section independently, including the dip of a raised arm.
  let dx, h, z
  function local(p) {
    const y = p.y - pelvis,
      v = y * c + p.z * s
    const t = Math.max(0, Math.min(1, v / (0.528 + p.x * dip)))
    const a = yaw * t
    dx = (p.x - hips * (1 - 1.44 * t) - 0.007 * Math.sin(6.1 * t)) / Math.cos(a)
    h = v - dx * dip * t
    z = p.z * c - y * s + dx * Math.sin(a) + 0.022 * Math.sin(5.31 * t)
  }
  function sharpen(p, b) {
    const j = b[0][0]
    if (j !== 1 && j !== 2 && j !== 19 && j !== 22) return false
    local(p)
    const x = Math.abs(dx)
    if (bent && p.y > pelvis - 0.224 && p.y < pelvis + 0.257 && p.z < 0.062 && x < 0.207) return true
    if (z > 0.04 && h > 0.29 && h < 0.485 && x < 0.16) return true
    if (z < -0.047 && h > -0.192 && h < 0.123 && x < 0.184) return true
    if (pelvic && z > 0.008 && z < 0.183 && h > -0.17 && h < 0.082 && x < 0.165) return true
    if (lite) return false
    return z > 0.055 && h > -0.063 && h < 0.26 && x < 0.137
  }
  function crease(p, b) {
    const j = b[0][0]
    if (j !== 1 && j !== 2 && j !== 19 && j !== 22) return false
    local(p)
    // The deep bend already has five transition rows under the belly.
    const width = lite ? 0.06 : 0.081
    return Math.abs(dx) < width && h > -0.125 && h < 0.032 && z > 0.028 && z < 0.158
  }
  function model(p, col, bones) {
    const j = bones[0][0]
    if (j !== 1 && j !== 2 && j !== 19 && j !== 22) return
    local(p)
    const x = Math.abs(dx),
      d = dx < 0 ? -1 : 1
    if (x > 0.244 || h < -0.245 || h > 0.557) return
    let depth = 0,
      lateral = 0,
      umber = 0,
      rose = 0,
      light = 0,
      cool = 0
    if (j < 3 && h > 0.235 && x < 0.185) {
      const load = (loads[d + 1] ??= shoulderLoad(d))
      const side = wash(x / 0.048)
      const lift = side * load.lift,
        forward = side * load.forward
      const fade = wash((h - 0.235) / 0.057) * wash((0.557 - h) / 0.057) * wash((0.185 - x) / 0.047)
      const spread = wash(x / 0.081)
      if (z > 0.016) {
        const mask = fade * wash((z - 0.016) / 0.056)
        const rise = 0.017 * lift - 0.005 * forward
        const y = h - level - (rise - d * 0.0028) * spread + (feminine ? 0.008 : 0.003) * s
        const u = (x - centreline - 0.005 * lift + 0.005 * forward) / width
        const mid = bell(dx / 0.018) * bell((y - 0.006) / 0.07)
        // A gently sloping armpit, continuous with the shoulder and the
        // leading edge of pectoralis. Leave the shoulder socket fixed.
        const line = x - 0.131 - 0.49 * (h - 0.431) + 0.009 * forward + 0.006 * lift
        const root = bell(line / 0.035) * bell((h - 0.441 - rise) / 0.061)
        const hollow = bell((line - 0.026) / 0.018) * bell((h - 0.444 - rise) / 0.047)
        const sternum = bell(dx / 0.032) * bell((h - 0.468) / 0.048)
        depth += mask * ((0.006 + 0.004 * lift) * root - 0.004 * hollow - 0.004 * sternum)
        light += mask * (0.065 + 0.034 * lift) * root
        cool += mask * (0.063 * hollow + 0.047 * sternum)
        if (feminine) {
          // The upper plane spreads towards the axilla. A fuller lower
          // arc turns into a short ochre fold, interrupted on either end.
          // Move the free tissue down in gravity as the body inclines.
          const widthAtHeight = 1 - 0.18 * wash((y + 0.01) / 0.091) + 0.06 * lift
          const v = y / (y < 0 ? 0.057 - 0.006 * lift : 0.076 + 0.007 * lift)
          const r = (u / widthAtHeight - 0.32 * y) ** 2 + v * v
          const round = Math.exp(-0.71 * r - 0.235 * r * r)
          const fold = bell((y + 0.054 - 0.018 * u * u + 0.004 * u) / 0.012) * bell(u / 0.86)
          const band = bell((y + 0.032 - 0.012 * u * u) / 0.025) * bell(u / 0.96)
          const plane = bell((y - 0.038) / 0.078) * bell((u - 0.24) / 1.14)
          const mark = (u - 0.11) ** 2 + ((y + 0.009 + 0.0015 * d) / width) ** 2
          const centre = Math.exp(-mark / 0.061),
            tip = Math.exp(-mark / 0.013)
          const free = mask * round * wash(x / 0.045)
          p.y -= free * (0.006 + 0.005 * s - 0.004 * lift)
          depth +=
            mask *
            ((fullness + 0.006 * s - 0.004 * lift) * round +
              0.008 * plane -
              0.005 * fold -
              0.006 * mid +
              0.003 * tip)
          lateral += free * (0.005 - 0.002 * forward)
          umber += mask * (0.15 * fold + 0.058 * band + 0.094 * mid + 0.105 * centre + 0.18 * tip)
          rose += mask * (0.123 * centre + 0.121 * tip + 0.032 * round + 0.044 * fold)
          light += mask * 0.083 * bell((y - 0.012 - 0.009 * u) / 0.026) * bell((u + 0.21) / 0.68)
        } else {
          // The lower edge of the pectoral fan turns up towards the arm.
          const axis = y + 0.036 - (0.17 + 0.19 * lift) * (x - 0.048) - 0.59 * (x - 0.048) ** 2
          const edge = bell(axis / 0.014) * bell((x - 0.083) / 0.067)
          const mark = bell((x - 0.095) / 0.014) * bell((axis - 0.028) / 0.011)
          const muscle = bell((axis - 0.048) / 0.046) * bell((x - 0.082) / 0.081)
          const upper = bell((y - 0.053 - 0.18 * x) / 0.029) * bell((x - 0.068) / 0.071)
          depth +=
            mask *
            ((0.017 - 0.004 * lift) * muscle - 0.006 * mid - 0.004 * edge + 0.004 * upper + 0.003 * mark)
          umber += mask * (0.136 * edge + 0.078 * mid + 0.21 * mark)
          rose += mask * (0.121 * mark + 0.031 * muscle)
          light += mask * (0.055 * muscle + 0.048 * upper)
        }
        const ribs = bell((x - 0.119) / 0.039) * bell((h - 0.309 - 0.58 * (x - 0.099)) / 0.048)
        depth += mask * 0.004 * ribs
        light += mask * (0.04 + 0.042 * lift) * ribs
      } else if (z < -0.016) {
        // The lower angle rotates outwards as an arm rises. Trace only
        // its inner edge, letting the broad plane meet the rib cage.
        const mask = fade * wash((-z - 0.016) / 0.058) * (bent ? 0.57 : 1)
        const v = h - 0.395 - 0.041 * lift
        const u = x - 0.068 - 0.017 * forward - 0.023 * lift - (0.21 - 0.38 * lift) * v
        const blade = bell((u - 0.023) / 0.043) * bell(v / 0.081)
        const edge = bell((u + 0.019) / 0.018) * bell(v / 0.071)
        const crest = bell((v - 0.038 - 0.39 * u) / 0.023) * bell((u - 0.036) / 0.058)
        depth -= mask * (0.004 * blade - 0.003 * edge + 0.004 * crest)
        light += mask * (0.054 * blade + 0.078 * crest)
        umber += mask * 0.072 * edge
        cool += mask * 0.044 * edge
      }
    }
    if (j < 3 && (bent || seated || pose === 'kneel') && h > 0.055 && h < 0.295) {
      // Where the bottom rib closes onto the iliac crest, the near
      // flank bunches and the other side is drawn out by the twist.
      const squeeze = (bent ? 1 : 0.61) * (1 - 0.23 * d * Math.sin(yaw * 3))
      const v = h - 0.143 - 0.24 * x + d * 0.012 + (bent ? 0.012 : 0)
      const side =
        wash((x - (bent ? 0.099 : 0.043)) / (bent ? 0.042 : 0.068)) *
        wash((0.177 - x) / 0.035) *
        wash((z + 0.079) / 0.091)
      const crease = bell(v / 0.016)
      const roll = bell((v + 0.03) / 0.029)
      const pull = squeeze * side * wash((h - 0.055) / 0.049) * wash((0.295 - h) / 0.05)
      lateral += pull * (0.005 * roll - 0.0056 * crease)
      depth += pull * (0.002 * roll - 0.0031 * crease)
      umber += pull * 0.118 * crease
      light += pull * 0.052 * roll
      rose += pull * 0.043 * crease
    }
    if (bent && z < -0.026 && h > 0.084 && h < 0.534) {
      // Long planes to either side of the spine. Widen the two
      // ridges towards the ribs, then blend into the shoulder blades.
      const fade = wash((-z - 0.026) / 0.062) * wash((h - 0.084) / 0.075) * wash((0.534 - h) / 0.065)
      const ridge = bell((x - 0.021 - 0.089 * h) / 0.026) * bell((h - 0.244) / 0.147)
      const furrow = bell(dx / 0.014) * bell((h - 0.243) / 0.12)
      const blade = bell((x - 0.11 + 0.18 * (0.436 - h)) / 0.043) * bell((h - 0.431 - d * 0.012) / 0.068)
      const waist = bell((x - 0.106) / 0.042) * bell((h - 0.26) / 0.087)
      depth -= fade * (0.006 * ridge - 0.0026 * furrow + 0.008 * blade - 0.003 * waist)
      light += fade * (0.066 * ridge + 0.078 * blade)
      umber += fade * (0.102 * furrow + 0.055 * waist)
      cool += fade * (0.026 * furrow + 0.046 * waist)
    }
    // Each thigh closes its own side of the hip. At a raised knee
    // the front crease rises and the fold behind stretches out. Keep
    // the centre of the shared saddle independent of the leading leg.
    const leg = body.legs?.[d > 0 ? 1 : 0]
    const swing = leg?.knee ? wash((leg.knee[2] - leg.hip[2] + 0.096) / 0.54) : 0
    const load = (hips / 0.036) * d * wash(x / 0.067)
    const breadth = feminine ? (k === 2 ? 1.055 : 1.018) : k === 3 ? 1.021 : 0.966
    if (bent && h < 0.324) {
      // On the bend the iliac crest tilts less than the thorax. Find
      // the hamstrings in the frame of the loaded thighs, not that
      // of the spine. They descend on either side of the sacrum.
      const y = p.y - pelvis
      const u = (x / breadth - 0.082 - 0.087 * y) / 0.078
      const front = p.z - 0.39 * y
      const mask =
        wash((0.034 - front) / 0.109) *
        wash((0.232 - x) / 0.055) *
        wash((0.282 - y) / 0.09) *
        wash((y + 0.229) / 0.079)
      if (mask > 0) {
        const r = y - 0.029 + d * 0.003 * wash(x / 0.041)
        const cleft = bell(dx / (0.015 + Math.max(0, -r) * 0.047)) * bell((r + 0.005) / 0.084)
        // The broad outer fan narrows where it meets the inner thigh.
        const mass = bell(u) * bell(r / (r > 0 ? 0.11 : 0.095))
        const sweep = bell((u - 0.66 + 4.1 * r) / 0.63) * bell((r + 0.006) / 0.097)
        const foldHeight = r + 0.109 - 0.023 * u * u + 0.014 * u
        const fold = bell(foldHeight / 0.019) * bell((u + 0.26) / 0.71)
        const hollow = bell((x - 0.052) / 0.018) * bell((y - 0.15) / 0.023)
        const wedge = bell(dx / 0.054) * bell((y - 0.13) / 0.057)
        const crest = bell((y - 0.157 + 0.38 * (x - 0.045)) / 0.035) * bell((x - 0.093) / 0.077)
        const side = bell((x - 0.158) / 0.051) * bell((r + 0.007) / 0.12)
        const tendon = bell((x - 0.098) / 0.053) * bell((y + 0.146) / 0.071)
        const curvature =
          0.02 * mass +
          0.005 * sweep -
          0.022 * cleft -
          0.006 * wedge -
          0.0075 * fold -
          0.0035 * hollow +
          0.007 * crest +
          0.0045 * tendon
        p.z -= mask * curvature
        p.y += mask * (0.0038 * mass + 0.005 * crest)
        lateral += mask * ((feminine ? 0.008 : 0.004) * side + 0.0038 * mass * wash(x / 0.039))
        // Long warm half tones, a narrow umber turn underneath, and a
        // broken lead-white stroke on the plane facing the sky.
        const stroke = bell((u - 0.19) / 0.71) * bell((r - 0.031 + 0.013 * u) / 0.062)
        umber += mask * (0.266 * cleft + 0.2 * fold + 0.087 * wedge + 0.093 * hollow)
        // The 15 px samples from the group at (1311,445) run from
        // pale lead white (185,173,140) to ochre (145,118,79).
        const shade = wash((0.031 - r + 0.025 * u) / 0.117) * bell(u / 1.23) * bell((r + 0.064) / 0.104)
        rose += mask * (0.029 * mass + 0.048 * fold + 0.021 * side)
        col.y *= 1 - 0.048 * mask * shade
        col.z *= 1 - 0.125 * mask * shade
        light += mask * (0.114 * stroke + 0.067 * crest + 0.037 * tendon)
        cool += mask * (0.054 * side + 0.055 * wedge + 0.046 * tendon + 0.029 * sweep)
      }
    } else if (z < -0.02 && h < 0.212) {
      // Carry the gluteal mass across the socket onto the upper leg.
      // Seated figures spread sideways without lowering their contact patch.
      const v = h + (seated ? 0.019 : 0.03) - 0.007 * load
      const u = (x / breadth - 0.081 - 0.105 * v) / (seated ? 0.092 : 0.082)
      const fade =
        wash((-0.02 - z) / 0.064) *
        wash((0.23 - x) / 0.063) *
        wash((h + 0.233) / 0.096) *
        wash((0.212 - h) / 0.06)
      const cheek = bell(u) * bell(v / (v < 0 ? 0.09 : 0.113))
      const cleft = bell(dx / (0.016 + 0.044 * Math.abs(v))) * bell((v + 0.004) / 0.085)
      const wedge = bell(dx / 0.05) * bell((h - 0.082) / 0.065)
      // The fold fades before the lateral contour. Draw it from the
      // inside out, above the long oblique plane of the hamstrings.
      // An abducted or flexed thigh draws the lower fold out towards
      // the hamstrings. Do not carve a second crease along the saddle.
      const stretch = pose === 'ride' ? 0.85 : swing
      const crease = v + 0.087 + 0.009 * swing - 0.017 * u * u - 0.007 * load
      const fold = bell(crease / (0.018 + 0.01 * stretch)) * bell((u + 0.2) / 0.78) * (1 - 0.51 * stretch)
      const roll = bell((crease - 0.033) / 0.04) * bell((u + 0.07) / 0.87) * (1 - 0.4 * stretch)
      const thigh = bell((u - 0.24 + 2.7 * (v + 0.125)) / 0.59) * bell((v + 0.137) / 0.068)
      const hollow = bell((x - 0.052) / 0.019) * bell((h - 0.111) / 0.022)
      const crest = bell((h - 0.113 + 0.41 * (x - 0.059)) / 0.032) * bell((x - 0.093) / 0.056)
      const flank = bell((x - 0.145) / 0.058) * bell((h + 0.015) / 0.122)
      const notch = bell((x - 0.174) / 0.039) * bell((v - 0.002 - 0.015 * load) / 0.048)
      const fullness = seated ? 0.036 : (feminine ? 0.047 : 0.044) + 0.002 * load
      depth -=
        fade *
        (fullness * cheek +
          0.008 * roll +
          0.004 * thigh +
          0.003 * crest -
          0.029 * cleft -
          0.007 * wedge -
          0.008 * fold -
          0.004 * hollow -
          0.004 * notch)
      lateral +=
        fade * ((seated ? 0.014 : 0.01) * flank + 0.004 * cheek * wash(x / 0.038) - 0.004 * notch)
      umber += fade * (0.31 * cleft + 0.076 * wedge + 0.19 * fold + 0.109 * hollow + 0.051 * notch)
      rose += fade * (0.053 * cheek + 0.047 * roll + 0.055 * fold + 0.04 * cleft)
      cool += fade * (0.039 * flank + 0.055 * wedge + 0.038 * notch)
      light +=
        fade *
        (0.083 * bell((v - 0.039 + 0.017 * u) / 0.064) * bell(u / 0.85) + 0.053 * crest + 0.039 * thigh)
    }
    if (h < 0.28 && h > -0.18) {
      const flank = bell((h - 0.028) / 0.127) * wash((x - 0.093) / 0.088)
      lateral += (feminine ? 0.014 : 0.005) * flank
      if (z > 0.025 && j < 3) {
        const fade = wash((z - 0.025) / 0.054) * (pose === 'sit' ? wash((0.164 - z) / 0.036) : 1)
        // The continuous fold below also covers the thigh vertices.
        const inguinal = pelvic ? 0 : bell((h + 0.047 - 0.7 * x) / 0.014) * bell((x - 0.092) / 0.061)
        const hollow = bell((x - 0.115) / 0.043) * bell((h - 0.096) / 0.06)
        const navel = bell(dx / 0.012) * bell((h - 0.165) / 0.009)
        depth +=
          fade * (0.006 * bell(dx / 0.093) * bell((h - 0.124) / 0.082) - 0.005 * inguinal - 0.004 * navel)
        umber += fade * (0.11 * inguinal + 0.058 * hollow + 0.22 * navel)
        rose += fade * 0.046 * inguinal
        cool += fade * 0.052 * hollow
      }
    }
    if (pelvic && h > -0.202 && h < 0.125 && z > 0.002 && x < 0.192) {
      // The inguinal line runs from the iliac spine to the pubis.
      // It curves inward under a raised knee. Use the same coordinates
      // on both sides of the changing pelvis/thigh skin weights.
      const flex = bent ? 0.52 : pose === 'sit' ? 0.36 : pose === 'ride' ? 0.5 : 1
      const border = wash((h + 0.202) / 0.071) * wash((0.125 - h) / 0.066) * wash((0.192 - x) / 0.05)
      const mask = border * wash((z - 0.002) / 0.064) * wash((0.201 - z) / 0.076)
      const summit =
        h +
        0.069 -
        x * (0.579 + 0.89 * x) -
        (1 - flex) * 0.019 -
        (0.018 * swing + 0.004 * load) * wash(x / 0.107)
      const line = bell(summit / 0.017) * bell((x - 0.079) / 0.067)
      const rim = bell((summit - 0.027) / 0.022) * bell((x - 0.105) / 0.069)
      const inner = bell((x - 0.043 + 0.16 * (h + 0.092)) / 0.023) * bell((h + 0.121) / 0.081)
      const ridge = bell((x - 0.093 - 0.36 * (h + 0.115)) / 0.043) * bell((h + 0.129) / 0.085)
      const arch = bell(dx / 0.059) * bell((h + 0.046) / 0.062)
      depth += mask * flex * (0.005 * rim - 0.008 * line + 0.009 * ridge - 0.005 * inner + 0.012 * arch)
      umber += mask * (0.165 * line + 0.113 * inner + 0.011 * arch)
      light += mask * (0.063 * rim + 0.064 * ridge + 0.029 * arch)
      rose += mask * (0.054 * line + 0.041 * arch)
      cool += mask * 0.055 * inner
      // A modest, continuous relief in the same skin as the thighs.
      // The forms are foreshortened in the lap and clear the saddle.
      // Keep the pubic arch attached to the pelvis as the inner thighs
      // separate. Shorten the visible profile in a flexed hip and turn
      // its lower edge under the body, clear of the load-bearing strip.
      const height = h + (seated ? 0.057 : 0.078)
      const centre = bell(dx / 0.037) * bell((height - 0.018) / 0.053)
      const free = mask * flex * wash((z - 0.024) / 0.057)
      if (feminine) {
        const turn = bell((x - 0.012 - 0.087 * height) / 0.014) * bell(height / 0.036)
        const seam = bell(dx / 0.007) * bell((height + 0.011) / 0.029)
        depth += free * (0.005 * centre + 0.006 * turn - 0.004 * seam)
        umber += mask * (0.118 * seam + 0.067 * turn)
        rose += mask * 0.038 * turn
      } else {
        const axis = dx - (k % 2 ? 1 : -1) * 0.007 * wash((0.045 - height) / 0.067)
        const root = bell(axis / 0.02) * bell((height - 0.011) / 0.041)
        const end = bell(axis / 0.018) * bell((height + 0.016) / 0.019)
        const base = bell((x - 0.015) / 0.021) * bell((height + 0.019 + 0.12 * dx) / 0.025)
        const shade = bell(axis / 0.032) * bell((height + 0.034) / 0.016)
        depth += free * (0.009 * centre + 0.024 * root + 0.022 * end + 0.013 * base)
        p.y -= free * (0.006 * root + 0.008 * end + 0.003 * base)
        umber += mask * (0.063 * root + 0.153 * base + 0.214 * shade)
        rose += mask * (0.077 * base + 0.068 * end)
        light += mask * 0.079 * root
      }
    }
    p.x += d * lateral
    p.z += depth * c
    p.y -= depth * s
    // Compression under the ischial tuberosities. Keep the centre of
    // the saddle and the lifted thighs free of the support plane.
    if (pose === 'sit' && p.y < 0.083 && p.z < 0.1) {
      // Even the unloaded side can sit 4 cm higher before compression.
      // Bring both contact patches down before blending into the fold.
      const seatMask = wash((0.083 - p.y) / 0.042) * wash((0.1 - p.z) / 0.061)
      // Roll off the outer edge of each contact patch. A single flat
      // pad leaves a straight shelf from the sacrum to the raised thigh.
      const outer = wash((x - 0.079) / 0.095)
      const rear = wash((-p.z - 0.06) / 0.084)
      const support =
        0.0014 + 0.38 * (x - 0.061) ** 2 + 0.31 * (p.z + 0.026) ** 2 + 0.018 * outer + 0.011 * rear
      p.y += seatMask * (support - p.y)
    }
    // Red lake in the warm half-tones, cooler umber at the turn. These
    // marks are bound to vertices, so they cannot swim across the skin.
    col.x *= 1 - umber + light + 0.072 * rose - cool
    col.y *= 1 - umber + light * 0.94 - 0.69 * rose - 0.33 * cool
    col.z *= 1 - umber * 0.94 + light * 0.88 - 0.82 * rose + 0.17 * cool
  }
  // The shared seam has many short edges meeting the long triangles
  // of the thigh. Fair the normal field over these edges without
  // moving the actual skin closer to a neighbour or a support.
  function finish({ index, attributes: { position: p, normal: n, joints } }) {
    const gain = new Float32Array(n.count)
    const edges = []
    for (let i = 0; i < n.count; i++) {
      const j = joints.getX(i)
      if (j !== 1 && j !== 19 && j !== 22) continue
      const y = p.getY(i) - pelvis
      const z = c * p.getZ(i) - s * y
      gain[i] =
        wash((0.19 - Math.abs(p.getX(i) - hips)) / 0.067) *
        wash((0.185 - Math.abs(c * y + s * p.getZ(i) + 0.041)) / 0.065) *
        (z > 0
          ? wash((z - 0.009) / 0.036) * wash((0.215 - z) / 0.058)
          : 0.68 * wash((-z - 0.035) / 0.056))
    }
    for (let i = 0; i < index.count; i++) {
      const j = index.getX(i)
      if (gain[j]) edges.push(j, index.getX(i % 3 === 2 ? i - 2 : i + 1))
    }
    const a = n.array,
      next = new Float32Array(a.length)
    for (let pass = 0; pass < 2; pass++) {
      next.set(a)
      for (let e = 0; e < edges.length; e += 2) {
        const i = edges[e],
          j = edges[e + 1]
        const w = gain[i] * 0.45
        for (let k = 0; k < 3; k++) next[3 * i + k] += w * a[3 * j + k]
      }
      for (let i = 0; i < gain.length; i++) {
        if (!gain[i]) continue
        const j = 3 * i
        const length = Math.hypot(next[j], next[j + 1], next[j + 2]) || 1
        for (let k = 0; k < 3; k++) a[j + k] = next[j + k] / length
      }
    }
  }
  return { sharpen, crease, model, finish }
}
