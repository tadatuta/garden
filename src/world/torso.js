// Model the sitter in the same curved frame as the original cross sections.
// All distances are in metres before the individual height is applied.
const bell = (x) => Math.exp(-x * x)
function wash(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}
export function torsoStudy(body, k, lite) {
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
    if (z > 0.04 && h > 0.29 && h < 0.485 && x < 0.16) return true
    if (z < -0.047 && h > -0.192 && h < 0.123 && x < 0.184) return true
    if (lite) return false
    return z > 0.055 && h > -0.063 && h < 0.26 && x < 0.137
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
    if (z < -0.02 && h < 0.212) {
      // Carry the gluteal mass across the socket onto the upper leg.
      // Seated figures spread sideways without lowering their contact patch.
      const v = h + (seated ? 0.012 : 0.032) + 0.029 * (x - 0.08) * d
      const u = (x - 0.086) / 0.081
      const fade = wash((-0.02 - z) / 0.064) * wash((0.23 - x) / 0.063) * wash((h + 0.233) / 0.096)
      const cheek = bell(u) * bell(v / (v < 0 ? 0.091 : 0.115))
      const cleft = bell(dx / (0.014 + 0.035 * Math.abs(v))) * bell((v + 0.008) / 0.087)
      const wedge = bell(dx / 0.05) * bell((h - 0.082) / 0.065)
      const fold = bell((v + 0.088 - 0.022 * u * u) / 0.02) * bell(u / 1.05)
      const hollow = bell((x - 0.052) / 0.019) * bell((h - 0.111) / 0.022)
      const flank = bell((x - 0.145) / 0.058) * bell((h + 0.015) / 0.122)
      depth -=
        fade *
        ((seated ? 0.035 : 0.049) * cheek - 0.034 * cleft - 0.008 * wedge - 0.01 * fold - 0.004 * hollow)
      lateral += fade * ((seated ? 0.017 : 0.01) * flank + 0.004 * cheek)
      umber += fade * (0.37 * cleft + 0.097 * wedge + 0.187 * fold + 0.127 * hollow)
      rose += fade * (0.05 * cheek + 0.059 * fold + 0.04 * cleft)
      cool += fade * (0.039 * flank + 0.055 * wedge)
      light += fade * 0.083 * bell((v - 0.044) / 0.064) * bell(u / 0.85)
    }
    if (h < 0.28 && h > -0.18) {
      const flank = bell((h - 0.028) / 0.127) * wash((x - 0.093) / 0.088)
      lateral += (feminine ? 0.014 : 0.005) * flank
      if (z > 0.025 && j < 3) {
        const fade = wash((z - 0.025) / 0.054)
        const inguinal = bell((h + 0.047 - 0.7 * x) / 0.014) * bell((x - 0.092) / 0.061)
        const hollow = bell((x - 0.115) / 0.043) * bell((h - 0.096) / 0.06)
        const navel = bell(dx / 0.012) * bell((h - 0.165) / 0.009)
        depth +=
          fade * (0.006 * bell(dx / 0.093) * bell((h - 0.124) / 0.082) - 0.005 * inguinal - 0.004 * navel)
        umber += fade * (0.11 * inguinal + 0.058 * hollow + 0.22 * navel)
        rose += fade * 0.046 * inguinal
        cool += fade * 0.052 * hollow
      }
    }
    p.x += d * lateral
    p.z += depth * c
    p.y -= depth * s
    // Compression under the ischial tuberosities. Keep the centre of
    // the saddle and the lifted thighs free of the support plane.
    if (pose === 'sit' && p.y < 0.083 && p.z < 0.1) {
      const seatMask = wash((0.083 - p.y) / 0.064) * wash((0.1 - p.z) / 0.061)
      const support = 0.0014 + 0.38 * (x - 0.061) ** 2 + 0.31 * (p.z + 0.026) ** 2
      p.y += seatMask * (support - p.y)
    }
    // Red lake in the warm half-tones, cooler umber at the turn. These
    // marks are bound to vertices, so they cannot swim across the skin.
    col.x *= 1 - umber + light + 0.072 * rose - cool
    col.y *= 1 - umber + light * 0.94 - 0.69 * rose - 0.33 * cool
    col.z *= 1 - umber * 0.94 + light * 0.88 - 0.82 * rose + 0.17 * cool
  }
  return { sharpen, model }
}
