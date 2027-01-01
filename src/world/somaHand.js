// SOMA-X bind frame, millimetres. Y points down the middle metacarpal,
// X towards the thumb and Z out of the palm of the right hand.
import { BufferAttribute, BufferGeometry, Quaternion, Vector3, Color, MathUtils } from 'three'
import { hands } from './nativeHandData.js'

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const templates = hands.map(({ position, nails, knuckles, skin, index, charts, joints, rim, base }) => ({
  nails: bytes(nails),
  knuckles: bytes(knuckles),
  xyz: new Int16Array(bytes(position).buffer),
  weights: bytes(skin),
  indices: new Uint16Array(bytes(index).buffer),
  lengths: charts.slice(0, 5).map(([, uv]) => bytes(uv).length / 4),
  bind: joints.map((j) => new Vector3(...j)),
  rim,
  base,
}))

const radians = Math.PI / 180
function direction(yaw, pitch) {
  const a = yaw * radians,
    f = pitch * radians
  return new Vector3(Math.sin(a) * Math.cos(f), Math.cos(a) * Math.cos(f), Math.sin(f))
}

// Transport the phalanx frames along each chain. PIP and DIP bends
// are relative to the preceding phalanx. The thumb leaves the wrist
// in opposition, with its own plane of flexion.
function skeleton(bind, pose) {
  const rotations = bind.map(() => new Quaternion())
  const pivots = bind.map((p) => p.clone())
  for (let d = 0; d < 5; d++) {
    const first = [1, 6, 11, 16, 21][d]
    const [yaw, flex, proximal, distal] = pose[d]
    let pitch = flex
    for (let k = 0; k < 3; k++) {
      const i = first + k
      const from = bind[i + 1].clone().sub(bind[i])
      const target = d === 0 ? direction(...pose[0][k]) : direction(yaw, pitch)
      const parent = rotations[i - 1]
      const q = rotations[i]
        .setFromUnitVectors(from.clone().normalize().applyQuaternion(parent), target)
        .multiply(parent)
      pivots[i + 1].copy(from).applyQuaternion(q).add(pivots[i])
      if (d) pitch += k === 0 ? proximal : distal
    }
    rotations[first + 3].copy(rotations[first + 2])
  }
  return rotations.map((q, i) => {
    const t = pivots[i].clone().sub(bind[i].clone().applyQuaternion(q))
    const dual = new Quaternion(t.x, t.y, t.z, 0).multiply(q)
    return [...q.toArray(), ...dual.toArray()]
  })
}

// Dual quaternion skinning avoids the loss of volume on the inside of
// a curled joint. Resolve quaternion signs before normalising the blend.
function poseSkin(template, pose) {
  const { xyz, weights, bind } = template
  const bones = skeleton(bind, pose)
  const points = new Float32Array(xyz.length)
  const mix = new Float64Array(8)
  const p = new Vector3(),
    rotation = new Quaternion(),
    dual = new Quaternion()
  for (let i = 0; i < xyz.length / 3; i++) {
    mix.fill(0)
    const offset = i * 16,
      ref = bones[weights[offset]]
    for (let k = offset; k < offset + 16; k += 2) {
      const w = weights[k + 1]
      if (!w) break
      const b = bones[weights[k]]
      const sign = b[0] * ref[0] + b[1] * ref[1] + b[2] * ref[2] + b[3] * ref[3] < 0 ? -w : w
      for (let c = 0; c < 8; c++) mix[c] += b[c] * sign
    }
    const n = rotation.fromArray(mix).length()
    rotation.normalize()
    p.fromArray(xyz, 3 * i)
      .multiplyScalar(1 / 128)
      .applyQuaternion(rotation)
    dual.fromArray(mix, 4).multiply(rotation.conjugate())
    p.x += dual.x / n
    p.y += dual.y / n
    p.z += dual.z / n
    p.toArray(points, 3 * i)
  }
  return points
}

export function relaxed(curl = 0, spread = 1, point = false) {
  return [
    [
      [22 - 21 * curl, 22 + 21 * curl],
      [12 - 45 * curl, 19 + 29 * curl],
      [16 - 62 * curl, 13 + 19 * curl],
    ],
    ...[3, -6, -11, -18].map((a, i) => {
      const f = point && !i ? 0 : curl
      return [
        -6 + (a + 6) * spread,
        (point && !i ? -3 : 3 + i * 3) + f * 33,
        (point && !i ? 2 : 12 + i * 2) + f * 47,
        6 + i + f * 20,
      ]
    }),
  ]
}

export function articulated({
  high = true,
  pose = relaxed(),
  origin,
  along,
  radial,
  side,
  scale,
  tint,
  feminine = false,
}) {
  const model = templates[Number(high)]
  const { base, lengths, indices, rim, xyz } = model
  const points = poseSkin(model, pose)
  const index = indices.slice()
  if (side < 0)
    for (let i = 0; i < index.length; i += 3) {
      const v = index[i + 1]
      index[i + 1] = index[i + 2]
      index[i + 2] = v
    }
  const y = new Vector3(...along).normalize()
  const z = new Vector3(...radial).cross(y).normalize()
  const x = y.clone().cross(z)
  z.multiplyScalar(side)
  const p = new Vector3()
  const colors = new Float32Array(points.length)
  const paint = new Color(),
    warm = new Color(0xbe7050),
    nail = new Color(0xffebd0)
  const bell = (x) => Math.exp(-x * x)
  let digit = -1,
    end = base
  for (let i = 0; i < points.length / 3; i++) {
    if (i === end) end += lengths[++digit]
    p.fromArray(origin)
      .addScaledVector(x, points[3 * i] * scale * (feminine ? 0.96 : 1))
      .addScaledVector(y, points[3 * i + 1] * scale)
      .addScaledVector(z, points[3 * i + 2] * scale * (feminine ? 0.94 : 1))
    p.toArray(points, 3 * i)
    const u = xyz[3 * i + 1] / 128
    const h = xyz[3 * i + 2] / 128
    const t = digit < 0 ? 0 : 1 - (end - i) / lengths[digit]
    const near = bell((u - 89) / 13)
    const dorsal = MathUtils.smoothstep(-h, -6, 8)
    const tip = digit < 0 ? 0 : MathUtils.smoothstep(t, 0.62, 0.96)
    paint
      .copy(tint)
      .lerp(warm, 0.045 + 0.09 * near + 0.13 * tip + (0.12 * model.knuckles[i]) / 255)
      .lerp(nail, 0.075 * tip + (0.58 * model.nails[i]) / 255)
    paint.multiplyScalar(1 + 0.04 * dorsal - 0.065 * near * (1 - dorsal)).toArray(colors, i * 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(points, 3))
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.setAttribute('wind', new BufferAttribute(new Float32Array(points.length / 3), 1))
  g.setIndex(new BufferAttribute(index, 1))
  g.computeVertexNormals()
  g.userData.nativeHand = { family: 'SOMA', index: 5, rim, base, lengths, side, feminine, high }
  return g
}

// Match opposite boundary half-edges by minimum total distance. Carry
// the displacement into the heel of the hand, leaving the thumb free.
export function closeWrist(g, body, cuff) {
  const { rim, base, side } = g.userData.nativeHand
  const a = g.attributes.position,
    b = body.attributes.position
  const n = cuff.length
  if (n !== rim && n !== 2 * rim) throw new Error('Incompatible SOMA wrist loops')
  let start,
    best = Infinity
  const id = (i, s = start) => cuff[(s + n - (side * i * n) / rim) % n]
  const v = new Vector3(),
    q = new Vector3()
  for (let s = 0; s < n; s++) {
    let cost = 0
    for (let i = 0; i < rim; i++)
      cost += v.fromBufferAttribute(a, i).distanceToSquared(q.fromBufferAttribute(b, id(i, s)))
    if (cost < best) {
      best = cost
      start = s
    }
  }
  const offsets = new Float32Array(3 * base)
  const sums = new Float32Array(offsets.length),
    edges = g.index.array
  const degree = new Uint8Array(base)
  for (let i = 0; i < rim; i++) {
    const j = id(i)
    v.fromBufferAttribute(b, j)
      .sub(q.fromBufferAttribute(a, i))
      .toArray(offsets, 3 * i)
    if (n > rim) {
      const k = cuff[(start + n - side * (2 * i + 1)) % n]
      v.fromBufferAttribute(b, j)
        .lerp(q.fromBufferAttribute(b, id((i + 1) % rim)), 0.5)
        .toArray(b.array, 3 * k)
    }
  }
  const links = []
  for (let k = 0; k < edges.length; k++) {
    const i = edges[k],
      j = edges[k % 3 === 2 ? k - 2 : k + 1]
    if (i >= base || i < rim) continue
    degree[i]++
    if (j < base) links.push(i * 3, j * 3)
  }
  for (let pass = 0; pass < 18; pass++) {
    sums.fill(0)
    for (let k = 0; k < links.length; k += 2) {
      const i = links[k],
        j = links[k + 1]
      for (let c = 0; c < 3; c++) sums[i + c] += offsets[j + c]
    }
    for (let i = rim; i < base; i++)
      for (let c = 3 * i; c < 3 * i + 3; c++) offsets[c] = sums[c] / degree[i]
  }
  for (let i = 0; i < offsets.length; i++) a.array[i] += offsets[i]
  if (body.userData.somaBody) {
    const seam = Array.from({ length: rim }, (_, i) => id(i))
    g.userData.nativeHand.seam = seam
    // Smooth one neighbourhood on both sides of the joint. Bending
    // the wrist changes the length of the two opposite arcs.
    const around = seam.map(() => [])
    const rings = new Map(seam.map((j, i) => [j, i]))
    for (const [points, tri] of [
      [a, edges],
      [b, body.index.array],
    ]) {
      for (let k = 0; k < tri.length; k++) {
        const i = points === a ? tri[k] : rings.get(tri[k])
        if (i < rim) around[i].push([points, tri[k % 3 === 2 ? k - 2 : k + 1]])
      }
    }
    const coords = around.map(() => new Vector3())
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < rim; i++) {
        v.set(0, 0, 0)
        for (const [points, j] of around[i]) v.add(q.fromBufferAttribute(points, j))
        coords[i].fromBufferAttribute(a, i).lerp(v.multiplyScalar(1 / around[i].length), 0.46)
      }
      for (let i = 0; i < rim; i++) {
        coords[i].toArray(a.array, 3 * i)
        coords[i].toArray(b.array, 3 * seam[i])
      }
    }
    body.computeVertexNormals()
  }
  g.computeVertexNormals()
  for (let i = 0; i < rim; i++) {
    const j = id(i)
    for (const name of ['color', 'normal']) {
      const first = g.attributes[name],
        second = body.attributes[name]
      v.fromBufferAttribute(first, i).lerp(q.fromBufferAttribute(second, j), 0.5)
      if (name === 'normal') v.normalize()
      v.toArray(first.array, i * 3)
      v.toArray(second.array, j * 3)
    }
    if (g.attributes.joints) g.attributes.joints.copyAt(i, body.attributes.joints, j)
    if (body.attributes.art && g.attributes.art) g.attributes.art.copyAt(i, body.attributes.art, j)
  }
}
