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
  const armsUp = pose === 'lift' || pose === 'reach'
  const bent = pose === 'bend',
    seated = pose === 'sit' || pose === 'ride'
  const lobe = k === 2 ? 0.079 : k === 3 ? 0.076 : 0.073
  const width = k === 2 ? 0.063 : k === 1 ? 0.065 : 0.061
  const level = (k === 0 ? 0.391 : k === 2 ? 0.381 : 0.387) - (bent ? 0.011 : 0)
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
    if (z > 0.02 && h > 0.235 && j < 3) {
      const lift = armsUp && (pose === 'lift' || dx > 0) ? 0.014 : 0
      const y = h - level - lift + d * 0.0024
      const u = (x - lobe) / width
      const fade = wash((z - 0.02) / 0.06) * wash((0.18 - x) / 0.055) * wash((0.53 - h) / 0.064)
      const mid = bell(dx / 0.016) * bell(y / 0.079)
      const arch = y + 0.051 - 0.029 * u * u
      // The broad root continues into the axillary fold. The lower
      // contour turns more abruptly than the upper plane of the breast.
      const fold = bell(arch / 0.011) * bell(u / 0.842)
      const plane = bell((y - 0.024) / 0.086) * bell((x - 0.089) / 0.073)
      const outer = bell((x - 0.128 + 0.31 * y) / 0.035) * bell((y - 0.047) / 0.054)
      if (feminine) {
        const round = bell(u) * bell(y / (y < 0 ? 0.052 : 0.075))
        const centre = bell((u - 0.11) / 0.242) * bell((y + 0.009) / 0.013)
        const tip = bell((u - 0.122) / 0.132) * bell((y + 0.009) / 0.007)
        const apex = (k === 2 ? 0.042 : k === 3 ? 0.035 : 0.037) + (bent ? 0.005 : 0) - lift * 0.18
        depth += fade * (apex * round + 0.009 * plane - 0.0055 * fold - 0.007 * mid + 0.0034 * tip)
        lateral += fade * (0.0054 * round + 0.0045 * outer)
        umber += fade * (0.145 * fold + 0.11 * mid + 0.072 * centre + 0.194 * tip)
        rose += fade * (0.146 * centre + 0.151 * tip + 0.045 * round + 0.04 * fold)
        light += fade * 0.082 * bell((y - 0.014) / 0.025) * bell((u + 0.23) / 0.62)
      } else {
        const edge = bell((y + 0.036 - 0.21 * (x - 0.05)) / 0.014) * bell((x - 0.083) / 0.067)
        const mark = bell((x - 0.095) / 0.014) * bell((y + 0.003) / 0.011)
        const muscle = bell((y - 0.009) / 0.052) * bell((x - 0.087) / 0.078)
        depth += fade * (0.014 * muscle - 0.007 * mid - 0.004 * edge + 0.006 * outer + 0.003 * mark)
        umber += fade * (0.114 * edge + 0.087 * mid + 0.21 * mark)
        rose += fade * (0.121 * mark + 0.026 * plane)
        light += fade * 0.053 * muscle
      }
      cool += 0.072 * outer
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
        const r = y - 0.029 + d * 0.003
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
        lateral += mask * ((feminine ? 0.008 : 0.004) * side + 0.0038 * mass)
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
      const crease = v + 0.087 + 0.009 * swing - 0.017 * u * u
      const fold = bell(crease / 0.018) * bell((u + 0.2) / 0.78)
      const roll = bell((crease - 0.033) / 0.04) * bell((u + 0.07) / 0.87)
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
      lateral += fade * ((seated ? 0.014 : 0.01) * flank + 0.004 * cheek - 0.004 * notch)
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
      const height = h + (seated ? 0.057 : 0.078)
      if (feminine) {
        const turn = bell((x - 0.013) / 0.016) * bell(height / 0.034)
        const seam = bell(dx / 0.008) * bell((height + 0.012) / 0.032)
        depth += mask * flex * (0.006 * turn - 0.004 * seam)
        umber += mask * (0.118 * seam + 0.067 * turn)
        rose += mask * 0.038 * turn
      } else {
        const axis = dx - (k % 2 ? 1 : -1) * (0.005 - 0.103 * height)
        const root = bell(axis / 0.021) * bell((height - 0.013) / 0.044)
        const end = bell(axis / 0.019) * bell((height + 0.017) / 0.017)
        const base = bell((x - 0.014) / 0.022) * bell((height + 0.015 + d * 0.003) / 0.026)
        const shade = bell(axis / 0.032) * bell((height + 0.034) / 0.016)
        depth += mask * flex * (0.026 * root + 0.019 * end + 0.012 * base)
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
      const support = 0.0014 + 0.38 * (x - 0.061) ** 2 + 0.31 * (p.z + 0.026) ** 2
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
        wash((z - 0.009) / 0.036) *
        wash((0.215 - z) / 0.058)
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
