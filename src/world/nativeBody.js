import { BufferAttribute, BufferGeometry } from 'three'
import { bendThighs } from './bendThighs.js'
import { forgeM, forgeF, rocketM, rocketF } from './nativeBodyData.js'

const read = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer
const meshes = new Map()
export function donorBody({ family, feminine }) {
  const source = family === 'HumanForge' ? (feminine ? forgeF : forgeM) : feminine ? rocketF : rocketM
  if (!meshes.has(source))
    meshes.set(source, {
      offsets: source.offsets,
      index: new Uint16Array(read(source.faces)),
      anchor: new Uint16Array(read(source.bindings)),
      feet: new Int16Array(read(source.feet)),
    })
  return meshes.get(source)
}

// Fair the transitions where several guide patches meet. Do this in
// the posed frame, since the inside and outside arcs of the same knee
// exchange roles when the sitter kneels. Keep the cuff vertices fixed.
function fair(position, index, joints, anchor, feet, body) {
  const rocket = body.family === 'Rocketbox'
  const n = position.length / 3
  const sum = new Float32Array(position.length),
    count = new Uint8Array(n)
  for (const i of index) count[i]++
  const gain = new Float32Array(n)
  const collar = []
  for (let i = 0; i < n; i++) {
    const j = joints[i * 3]
    const ankle = j === 21 || j === 24
    if (i * 5 >= anchor.length) {
      // Let the first rows below the welded cuff follow the shin.
      // Pin the toes and the weight-bearing surface of the heel.
      const h = feet[(i - anchor.length / 5) * 3 + 1]
      gain[i] = Math.min(0.65, Math.max(0, (h + 4600) / 5900))
      continue
    }
    if (!ankle && anchor[i * 5] === anchor[i * 5 + 2]) continue
    if (rocket && j <= 3 && anchor[i * 5] >= 6 * 24 && anchor[i * 5] < 18 * 24) {
      // The V in the shirt collar leaves two very long triangles at
      // the throat. Spread the lower rim over the clavicles, carrying
      // the head weight with it so a turn cannot stretch those faces.
      collar.push(i)
      gain[i] = 0.64
      continue
    }
    gain[i] = ankle
      ? 0.71
      : j === 1 || j === 19 || j === 22
        ? rocket
          ? 0.59
          : 0.39
        : rocket
          ? 0.33
          : 0.27
  }
  for (let pass = 0; pass < 6; pass++) {
    sum.fill(0)
    for (let k = 0; k < index.length; k++) {
      const i = index[k] * 3,
        j = index[k % 3 === 2 ? k - 2 : k + 1] * 3
      for (let c = 0; c < 3; c++) sum[i + c] += position[j + c]
    }
    for (let i = 0; i < n; i++) {
      const w = gain[i]
      if (!w || (pass > 2 && w < 0.35)) continue
      for (let k = 3 * i; k < 3 * i + 3; k++) position[k] += w * (sum[k] / count[i] - position[k])
    }
  }
  const c = Math.cos(body.theta),
    s = Math.sin(body.theta)
  for (const i of collar) {
    const k = 3 * i
    const h = (position[k + 1] - body.pelvis) * c + position[k + 2] * s
    if (h < 0.52 || joints[k + 1] > 3) continue
    const fade = Math.min(1, (h - 0.52) / 0.195)
    joints[k] = 2
    joints[k + 1] = 3
    joints[k + 2] = Math.round(172 * fade * fade * (3 - 2 * fade))
  }
}

// Plot the donor vertices on the moving control surface. A cuff keeps its
// circumferential phase at the root even when the arm turns overhead.
export function nativeBody(cage, body, form, limbs, portraitSource = false) {
  const { anchor, index, feet, offsets } = donorBody(form)
  const { saddle, mids, stride } = limbs[0].binding
  const count = anchor.length / 5,
    size = count + feet.length / 3
  const source = cage.attributes
  const position = new Float32Array(size * 3),
    color = new Float32Array(size * 3),
    joints = new Uint8Array(size * 3)
  const guide = Array.from({ length: 24 * 18 }, (_, i) => i).concat(saddle)
  const returns = new Map()
  for (const [i, part] of limbs.entries()) {
    const {
      n,
      binding: { base, offset, root, bands },
    } = part
    const leg = !!part.foot
    const rows = leg ? 10 : 11
    const turn = ((offset - offsets[i] + 1.5 * n) % n) - n / 2
    for (let row = 0; row < rows; row++) {
      const shift = Math.round(turn * (1 - Math.min(1, row / 5)))
      for (let k = 0; k < n; k++) {
        const station = row - (leg ? part.cut - 3 : 0)
        let id = base + Math.max(0, station) * n + ((k + shift + n) % n)
        if (station < 0)
          id = bands[1][Math.round((((k - offsets[i] + n) % n) * root.length) / n) % root.length]
        if (!row && bands.length)
          returns.set(id, { bands: station < 0 ? bands.slice(0, 1) : bands, root })
        guide.push(id)
      }
    }
  }
  const weights = new Float64Array(32),
    used = new Uint8Array(12)
  let touched = 0
  const add = (v, j, w) => {
    const i = 3 * v,
      k = 3 * j
    for (let c = 0; c < 3; c++) {
      position[i + c] += w * source.position.array[k + c]
      color[i + c] += w * source.color.array[k + c]
    }
    const bones = source.joints.array,
      f = bones[k + 2] / 255
    for (let l = 0; l < 2; l++) {
      const id = bones[k + l]
      const amount = w * (l ? f : 1 - f)
      if (amount <= 0) continue
      if (!weights[id]) used[touched++] = id
      weights[id] += amount
    }
  }
  function between(a, b) {
    if (a === b) return a
    const normal = mids.get(Math.max(a, b) * stride + Math.min(a, b))
    if (normal !== undefined) return normal
    const turn = returns.get(a) ?? returns.get(b)
    if (turn) {
      const k = turn.root.indexOf(returns.has(a) ? b : a)
      if (k >= 0) return turn.bands[Math.floor(turn.bands.length / 2)][k]
    }
  }
  const corners = new Uint32Array(3),
    coeff = new Float64Array(3)
  for (let j = 0; j < count; j++) {
    const i = j * 5
    coeff[1] = anchor[i + 3] / 65535
    coeff[2] = anchor[i + 4] / 65535
    coeff[0] = 1 - coeff[1] - coeff[2]
    for (let k = 0; k < 3; k++) corners[k] = guide[anchor[i + k]]
    // Quadratic triangular interpolation through the subdivided edge
    // stations, including the arcs under a folded thigh.
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3,
        a = corners[k],
        b = corners[l],
        w = coeff[k] * coeff[l]
      add(j, a, coeff[k] * coeff[k])
      if (w <= 0) continue
      const middle = between(a, b)
      if (middle !== undefined) add(j, middle, 2 * w)
      else {
        add(j, a, w)
        add(j, b, w)
      }
    }
    let a = -1,
      b = -1
    for (let k = 0; k < touched; k++) {
      const id = used[k]
      if (a < 0 || weights[id] > weights[a]) {
        b = a
        a = id
      } else if (b < 0 || weights[id] > weights[b]) b = id
    }
    if (b < 0) b = a
    // Several portraits reserve (head, chest) for loose hair. Reverse
    // the equivalent pair on the neck, so repainted locks never pull
    // a line of vertices out of the throat on a sideways glance.
    if (a === 3 && b === 2) [a, b] = [b, a]
    joints[3 * j] = a
    joints[3 * j + 1] = b
    joints[3 * j + 2] = a === b ? 0 : Math.round((255 * weights[b]) / (weights[a] + weights[b]))
    for (let k = 0; k < touched; k++) weights[used[k]] = 0
    touched = 0
  }
  // Keep the original foot/leg seam welded. Each foot turns with the
  // ankle. The instep points down on a knee, and forward when standing.
  for (let k = 0; k < feet.length; k += 3) {
    const side = feet[k] > 0 ? 1 : 0
    const { ankle, thigh } = body.legs[side]
    const slot = count * 3 + k
    const d = side ? 1 : -1
    const f = body.pose === 'kneel' ? -1 : 1
    const h = feet[k + 1] / 1e5
    position[slot] = ankle[0] + feet[k] / 1e5 - d * 0.2
    position[slot + 1] = ankle[1] + (f > 0 ? h : -0.06 - h)
    position[slot + 2] = ankle[2] + (f * feet[k + 2]) / 1e5
    const pigment = limbs[side * 2].foot.attributes.color
    const row = Math.max(0, Math.min(13, Math.round((feet[k + 2] / 1e5 + 0.07) * 54)))
    const v = (row * pigment.count) / 14
    color[slot] = pigment.getX(v)
    color[slot + 1] = pigment.getY(v)
    color[slot + 2] = pigment.getZ(v)
    joints[slot] = joints[slot + 1] = thigh + 2
  }
  fair(position, index, joints, anchor, feet, body)
  if (body.pose === 'bend' && body.family === 'Rocketbox') bendThighs(position, index, joints, body)
  if (!portraitSource && body.pose === 'sit') seatPatches(position, joints)
  if (body.pose === 'stand') centreFold(position, joints, body)
  if (body.pose === 'ride') {
    // Compress the adductors just above the knee against the barrel.
    // Keep the seat, knee centre and calf in their original positions.
    for (let i = 0; i < count * 3; i += 3) {
      if (joints[i] !== 19 && joints[i] !== 22) continue
      const x = position[i]
      const d =
        ((Math.abs(x) - 0.278) / 0.084) ** 2 +
        ((position[i + 1] + 0.086) / 0.153) ** 2 +
        ((position[i + 2] - 0.224) / 0.121) ** 2
      position[i] += Math.sign(x) * 0.008 * Math.exp(-d)
    }
  }
  const mesh = new BufferGeometry()
  for (const [name, buf] of Object.entries({ position, color, joints, wind: new Float32Array(size) }))
    mesh.setAttribute(name, new BufferAttribute(buf, name === 'wind' ? 1 : 3))
  mesh.setIndex(new BufferAttribute(index.slice(), 1))
  mesh.computeVertexNormals()
  body.nativeSkin = { family: form.family, vertices: size, triangles: index.length / 3 }
  return mesh
}

// Interpolation across the seat and subsequent fairing lift the two
// bearing surfaces by different amounts. Bring their low points back
// to the support plane, tapering along the thighs and lower back.
function seatPatches(p, joints) {
  const low = [Infinity, Infinity]
  const patch = []
  for (let i = 0; i < p.length; i += 3) {
    if (joints[i] !== 1 && joints[i] !== 19 && joints[i] !== 22) continue
    const y = p[i + 1],
      z = p[i + 2]
    if (y >= 0.16 || z >= 0.18) continue
    const side = Number(p[i] > 0)
    if (z <= 0.08) low[side] = Math.min(low[side], y)
    patch.push(i)
  }
  for (const i of patch) {
    const side = Number(p[i] > 0)
    const rise = Math.max(0, p[i + 1] - low[side]) / 0.09
    const front = Math.max(0, p[i + 2] - 0.08) / 0.07
    const load = Math.max(0, 1 - rise * rise - front * front)
    const target = p[i + 1] - load * load * (low[side] - 0.0014)
    p[i + 1] = Math.max(0.0014, target)
  }
}

// Preserve the shallow cleft lost between the guide rows on the
// standing figure. Use the spine's frame so the curve follows the tilt.
function centreFold(p, joints, body) {
  const { hips, pelvis, theta } = body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  for (let i = 0; i < p.length; i += 3) {
    if (joints[i] !== 1 && joints[i] !== 19 && joints[i] !== 22) continue
    const y = p[i + 1] - pelvis,
      z = p[i + 2]
    if (z * c - y * s > -0.06) continue
    const h = y * c + z * s
    const x = p[i] - hips
    p[i + 2] += 0.038 * Math.exp(-((x / 0.029) ** 2 + (h / 0.085) ** 2))
  }
}
