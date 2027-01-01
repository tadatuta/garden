import * as THREE from 'three'

const { Vector3, Color, MathUtils } = THREE
const { smoothstep, lerp } = MathUtils
const { sin, cos, PI, abs, exp } = Math
const bell = (x, w) => exp(-(x * x) / (w * w))
const taper = (t) => sin(PI * t) ** 0.55

// Keep all the small, opaque brush marks of one portrait in a single draw.
function workshop(hairMap) {
  const positions = [],
    pigments = [],
    triangles = [],
    uv = []
  function surface(rows, columns, point, wrap = false, flip = false, pointed = false) {
    const first = positions.length / 3
    const stride = wrap ? columns : columns + 1
    // Both boundaries of the eye meet at a single vertex at each corner.
    const count = (i) => (pointed && (i === 0 || i === rows) ? 1 : stride)
    const triangle = (a, b, c) => (flip ? triangles.push(a, c, b) : triangles.push(a, b, c))
    let start = first
    for (let i = 0; i <= rows; i++) {
      const n = count(i),
        next = count(i + 1)
      for (let j = 0; j < n; j++) {
        const [p, c, st] = point(i / rows, j / columns)
        if (hairMap) uv.push(...(st || [j / columns, i / rows]))
        else if (pointed) uv.push(...st)
        else uv.push(0, 0)
        positions.push(p.x, p.y, p.z)
        pigments.push(c.r, c.g, c.b)
      }
      if (i === rows) break
      for (let j = 0; j < columns; j++) {
        const a = start + (j % n),
          b = start + ((j + 1) % n)
        const c = start + n + (j % next),
          d = start + n + ((j + 1) % next)
        if (a !== b) triangle(a, c, b)
        if (c !== d) triangle(b, c, d)
      }
      start += n
    }
  }
  // Parallel transport prevents sudden turns of the section at the inflection in a curl.
  function stroke(path, radius, dye, steps = 16, sides = 6, flatness = 1, offset = 0) {
    const line = Array.from({ length: steps + 1 }, (_, i) => path(i / steps))
    let right, up, center
    surface(
      steps,
      sides,
      (t, u) => {
        if (u === 0) {
          const i = Math.round(t * steps)
          center = line[i]
          const tangent = line[Math.min(i + 1, steps)]
            .clone()
            .sub(line[Math.max(0, i - 1)])
            .normalize()
          if (!right) right = abs(tangent.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
          up = new Vector3().crossVectors(tangent, right).normalize()
          right = new Vector3().crossVectors(up, tangent)
        }
        const w = Math.max(0.001, radius(t))
        const p = center
          .clone()
          .addScaledVector(right, cos(u * PI * 2) * w * flatness)
          .addScaledVector(up, sin(u * PI * 2) * w)
        return [p, dye(t, u), [0.5 * (1 - cos(2 * PI * u)) + offset, (t * steps) / 9 + offset * 13]]
      },
      true,
      true
    )
  }
  function finish() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(pigments, 3))
    geo.setAttribute(hairMap ? 'uv' : 'ocular', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(triangles)
    geo.computeVertexNormals()
    const group = new THREE.Group()
    group.add(
      new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, map: hairMap || null })
      )
    )
    return group
  }
  return { surface, stroke, finish }
}

function sculpt(role, points, colors) {
  const eve = role === 'eve',
    adam = role === 'adam',
    creator = role === 'creator'
  const wash = new Color(),
    tint = new Color()
  for (let n = 0; n < points.length; n += 3) {
    const x = points[n],
      y = points[n + 1],
      z = points[n + 2],
      a = abs(x)
    if (y < 151 || a > 12) continue
    const h = smoothstep(y, 151, 155)
    const front = smoothstep(z, 1.5, 6.8)
    const eye = bell(a - 3.11, 1.85) * bell(y - 164.77, 1.15) * front
    const jaw = bell(y - 155, 4.7) * smoothstep(z, -2, 4)
    const nose = bell(a, 1.7) * bell(y - 161.95, 2.04) * front
    const mouth = bell(y - 157.97, 1.87) * bell(a, 2.75) * front
    const cheek = bell(a - 4.24, 2.25) * bell(y - 161.34, 2.24) * front
    const chin = bell(y - 154.62, 1.85) * bell(a, 2.8) * front
    const brow = bell(y - 166.4, 1.4) * bell(a - 3.1, 2.4) * front
    // Shape the whole continuous mesh including the inside of the mouth and lids.
    points[n] =
      x *
      (1 -
        h *
          ((eve ? 0.065 : adam ? 0.019 : 0.084) * jaw +
            (eve ? 0.255 : adam ? 0.11 : 0.15) * nose +
            (eve ? 0.253 : adam ? 0.063 : 0.246) * mouth +
            (eve ? 0.04 : 0)))
    points[n] -= Math.sign(x) * 0.69 * smoothstep(a, 7.5, 9.5)
    points[n + 1] =
      y +
      h *
        (jaw * (eve ? 0.99 : adam ? 0.39 : -0.23) -
          (creator ? 0.94 : 0) * chin +
          (adam ? 0.28 : eve ? 0.08 : -0.35) * nose +
          0.18 * cheek)
    points[n + 2] =
      z +
      h *
        ((adam ? 0.37 : eve ? -0.79 : 0.68) * nose +
          (eve ? -0.61 : adam ? 0.04 : -0.21) * mouth +
          (adam ? 0.91 : eve ? -0.29 : 0.21) * chin +
          (adam ? 0.12 : eve ? 0.32 : 0.02) * cheek -
          (eve ? 0.45 : adam ? 0.29 : 0.08) * brow +
          (adam ? 0.47 : 0.41) * eye)
    // The panel shows Adam in strict profile, Eve in three-quarter view.
    // Draw back his brow and round her temples and lower cheeks.
    if (adam) {
      points[n + 2] -= 0.42 * bell(y - 168.22, 3.7) * front
    } else if (eve) {
      points[n] += Math.sign(x) * front * (0.24 * eye + 0.31 * bell(y - 159, 2.4) * bell(a - 5.6, 2))
    } else {
      // Long, almost straight bridge, slightly asymmetric brow and lip.
      points[n + 2] += 0.45 * bell(y - 164.25, 1.72) * bell(a, 1.18) * front
      points[n + 1] += 0.048 * x * (brow + mouth)
    }
    // The bowed head has nearly shut eyes. Bring the two native rims together
    // and lower the outer arc instead of covering the eye with a painted disk.
    const arc = bell(a - 3.1, eve ? 1.4 : 1.04) * bell(y - 164.78, 1.22) * front
    if (eve) {
      // The vertical map must remain monotone through the folded inner rings.
      const lid = MathUtils.clamp(y - 164.28, 0, 0.98)
      points[n + 1] -=
        (0.21 + 0.824 * lid) *
        bell(a - 3.1, 1.72) *
        front *
        bell(Math.max(abs(y - 164.77) - 0.53, 0), 1.12)
      points[n + 2] += arc * 0.44
      points[n + 1] -= arc * 0.21
    } else {
      points[n + 1] += arc * (smoothstep(y, 164.39, 165.14) * (adam ? 0.39 : 0.18) - 0.127)
      if (adam) points[n + 2] += arc * 0.038 + 0.16 * eye * (a - 3.08)
    }
    const glaze = (hex, amount) => wash.lerp(tint.setHex(hex), amount)
    wash.fromArray(colors, n)
    glaze(0xb66f4a, 0.27 * smoothstep(a, 5.6, 8.1) * h)
    const temple = smoothstep(y, 169, 175) * smoothstep(z, 0, 4)
    glaze(eve ? 0xc99c45 : 0x916331, temple * (creator ? 0.63 : 0.37))
    glaze(0x9f7339, 0.16 * brow)
    glaze(0xb95b42, cheek * (adam ? 0.24 : eve ? 0.09 : 0.21))
    if (adam) {
      const flush = bell(a - 4.39, 1.54) * bell(y - 159.12, 1.87) * front
      glaze(0xc05e45, flush * (0.43 + 0.21 * sin(6.1 * y - 1.8 * a)))
    }
    // Cool shadows in the sockets, broken half-tones on the cheek, a narrow
    // highlight down the bridge. Keep these in bind space with the skin.
    const glabella = bell(y - 165, 1.87) * bell(a - 1.26, 0.73) * front
    const malar = bell(y - 162.42, 0.81) * bell(a - 4.5, 1.82) * front
    glaze(0x725a37, (creator ? 0.47 : 0.29) * glabella)
    glaze(0xffeed6, malar * (creator ? 0.17 : 0.36))
    glaze(0xb68455, 0.23 * nose)
    glaze(0xffecc9, bell(a, 0.64) * front * bell(y - 162.82, 2.39) * (creator ? 0.32 : 0.47))
    glaze(0x765032, 0.52 * bell(a - 1.38, 0.62) * front * bell(y - 161.65, 2.26))
    glaze(0x63472b, 0.55 * bell(a - 1.17, 0.53) * front * bell(y - 160.51, 0.53))
    glaze(0x996143, 0.3 * bell(y - 157.84, 0.46) * bell(a - 2.18, 0.45) * front)
    glaze(0x87643a, eye * (eve ? 0.36 : 0.56) + brow * 0.18)
    const fold = bell(y - 165.53 + 0.27 * (a - 3.2) ** 2, 0.17) * eye
    const underEye = bell(y - 163.72 - 0.22 * (a - 3.2) ** 2, 0.32) * eye
    glaze(0x704b2c, 0.61 * fold + 0.44 * underEye)
    glaze(0xfde7bd, bell(y - 165.22, 0.24) * eye * 0.27)
    glaze(
      0x663e28,
      0.97 *
        bell(a - 0.86, 0.56) *
        bell(y - 160.84, 0.6) *
        smoothstep(z, 7.9, 9.0) *
        (1 - smoothstep(z, 9.65, 10.33))
    )
    const nostril =
      smoothstep(y, 160.13, 160.36) *
      (1 - smoothstep(y, 161.42, 161.81)) *
      smoothstep(z, 8.24, 8.82) *
      (1 - smoothstep(z, 9.98, 10.24)) *
      (smoothstep(a, 0.06, 0.27) * (1 - smoothstep(a, 0.92, 1.29)))
    glaze(0x452d19, 0.97 * nostril)
    glaze(0x8a5637, 0.47 * bell(y - 156.38, 0.43) * bell(a, 1.56) * front)
    const lipY = y - 157.91 + 0.13 * (a / 2) ** 2
    const edge = smoothstep(z, 7.5, 8.12) * (1 - smoothstep(a, 1.49, 2.47))
    const lip = edge * (1 - smoothstep(abs(lipY), 0.4, 0.95))
    glaze(lipY > 0 ? 0x93452e : 0xd58062, lip * (eve ? 0.54 : creator ? 0.77 : 0.76))
    glaze(0xffead0, 0.37 * edge * bell(lipY + 0.47, 0.18) * bell(a, 1.36))
    glaze(0x502717, edge * bell(lipY, 0.18) * 0.93)
    glaze(0x64391e, 0.82 * edge * bell(a - 1.87, 0.56) * bell(lipY, 0.45))
    if (creator) {
      const beard =
        (1 - smoothstep(y, 155.44 + 0.117 * a * a, 157.19 + 0.182 * a * a)) * smoothstep(z, -1, 3) * h
      glaze(0x676968, beard * (0.85 + 0.12 * sin(4.9 * x + y)))
      glaze(0x424038, 0.53 * bell(y - 153.6, 1.94) * front)
      const moustache =
        bell(y - 159.22 + 0.21 * a * a, 0.59) * smoothstep(z, 7.2, 8.54) * bell(a - 1.02, 1.31)
      glaze(0x725034, 0.76 * moustache)
    }
    wash.toArray(colors, n)
  }
}

// A sparse depth map of the actual deformed triangles. Sample it in bind
// space so the fine marks stay on the skin when the head turns in the scene.
function cheekSurface(points, index) {
  const cells = new Map()
  const key = (x, y) => Math.floor(x) + 32 * Math.floor(y)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    if (points[a + 1] < 152 || points[a + 1] > 176 || points[a + 2] < 1) continue
    const x = points[a],
      y = points[a + 1],
      z = points[a + 2]
    const u = points[b] - x,
      v = points[b + 1] - y,
      s = points[c] - x,
      t = points[c + 1] - y
    const det = u * t - v * s
    if (det <= 1e-7) continue
    const triangle = [x, y, z, u, v, s, t, det, points[b + 2] - z, points[c + 2] - z]
    for (let xx = Math.floor(x + Math.min(0, u, s)); xx <= x + Math.max(0, u, s); xx++)
      for (let yy = Math.floor(y + Math.min(0, v, t)); yy <= y + Math.max(0, v, t); yy++) {
        const k = key(xx, yy)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(triangle)
      }
  }
  return (x, y, offset = 0) => {
    let best = 0
    for (const [x0, y0, z0, u, v, s, t, det, dz1, dz2] of cells.get(key(x, y)) || []) {
      const b = ((x - x0) * t - (y - y0) * s) / det
      const c = ((y - y0) * u - (x - x0) * v) / det
      if (b >= 0 && c >= 0 && b + c <= 1) best = Math.max(best, z0 + dz1 * b + dz2 * c)
    }
    return new Vector3(x, y, best + offset)
  }
}

// Ordered SOMA-X lid loops from the lacrimal corner to the temple.
// Sample each side independently. The two arches are asymmetric.
const upper = [
  [2425, 9191, 2822, 9263, 2423, 9334, 2436, 9410, 2438, 9499, 2440, 9597, 2435],
  [221, 4726, 618, 4798, 219, 4869, 232, 4945, 234, 5034, 236, 5132, 231],
]
const lower = [
  [2425, 9147, 2823, 9198, 2427, 9270, 2429, 9341, 2431, 9417, 2433, 9505, 2435],
  [221, 4682, 619, 4733, 223, 4805, 225, 4876, 227, 4952, 229, 5040, 231],
]
function eye(role, points, side, { surface, stroke }, portrait) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const rim = (ids) => {
    const row = ids[side < 0 ? 0 : 1].map((i) => new Vector3().fromArray(points, 3 * i))
    return (t) => {
      const x = lerp(row[0].x, row.at(-1).x, t)
      let j = 1
      while (j < row.length - 1 && side * x > side * row[j].x) j++
      const a = row[j - 1],
        b = row[j],
        p = a.clone().lerp(b, (x - a.x) / (b.x - a.x))
      return p
    }
  }
  const high = rim(upper),
    low = rim(lower)
  // The dark eyes on the centre panel have a narrow ring of white.
  const scale = portrait?.daylight ? (portrait.name === 'witness' ? 1.21 : 1.08) : 1
  const irisX = 3.11 * side + (portrait?.gaze?.[0] ?? (adam ? -0.5 : -0.375))
  const irisY = portrait?.gaze?.[1] ?? (adam ? 164.958 : 164.79)
  surface(
    52,
    20,
    (u, v) => {
      const p = low(u).lerp(high(u), v)
      p.z += 0.008 + (adam ? 0.18 : 0.118) * sin(PI * u) * sin(PI * v)
      const paint = new Color(portrait?.blind ? 0x080706 : eve ? 0x72532e : 0xc9d5cd)
      paint.multiplyScalar((0.23 + 0.76 * taper(u)) * (0.42 + 0.48 * sin(PI * v)))
      // A positive first coordinate tags the eye aperture. The iris can
      // move behind the lids without pulling on the rims of the skin.
      return [p, paint, [3 + (p.x - irisX) * scale, (p.y - irisY) * scale]]
    },
    false,
    side === -1,
    true
  )
  const umber = new Color(
    portrait?.daylight && eve ? 0x80543b : eve ? 0x6f5032 : adam ? 0x543c20 : 0x402919
  )
  stroke(
    (t) => {
      const p = high(t)
      p.z += 0.035
      return p
    },
    (t) => (eve ? 0.095 : 0.071) * taper(t),
    () => umber,
    34
  )
  stroke(
    (t) => {
      const p = low(t)
      p.z += 0.01
      return p
    },
    (t) => 0.042 * taper(t),
    () => new Color(0xa77550),
    30
  )
  for (let i = 0; i < 14; i++) {
    const u = 0.28 + i * 0.049 + 0.014 * sin(i * 5)
    const p = high(u)
    stroke(
      (t) =>
        p
          .clone()
          .add(
            new Vector3(side * 0.17 * t * u, (eve ? -0.169 : 0.089) * t * t, (0.15 + 0.04 * cos(i)) * t)
          ),
      (t) => 0.022 * (1 - t),
      () => umber,
      4,
      4
    )
  }
}
function eyebrows(role, skin, side, { stroke }, portrait) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const mark = (t, d) =>
    skin(
      side * (1.34 + 3.9 * t),
      166.58 +
        (portrait ? lerp(...portrait.brow, t) : adam ? -0.02 : eve ? 1.13 : -0.48 + side * 0.24) +
        (portrait?.name === 'witness' ? 0.68 + side * 0.17 : 0.48) * sin(PI * t) -
        0.14 * t +
        d,
      0.012
    )
  const color = new Color(portrait?.ink ?? (eve ? 0xdac496 : adam ? 0xb39453 : 0x8b6946))
  stroke(
    (t) => mark(t, 0),
    (t) =>
      (portrait?.daylight && portrait.female
        ? 0.059
        : portrait
          ? 0.103
          : eve
            ? 0.043
            : adam
              ? 0.066
              : 0.06) *
      taper(t) *
      (1.3 - 0.8 * t),
    () => color,
    26,
    6,
    0.31
  )
  for (let j = 0; j < 31; j++) {
    const s = (0.86 * j) / 31
    stroke(
      (t) => mark(s + 0.14 * t, (-0.041 + 0.07 * t + 0.08 * sin(j * 1.8)) * taper(s)),
      (t) => 0.023 * taper(t),
      () => color.clone().multiplyScalar(0.89 + 0.26 * sin(j * 4)),
      4,
      4
    )
  }
}

// The fine hairs leading into the centre parting lie flat against the scalp.
// Their roots follow the actual crown contour instead of the outer locks.
function parting(role, skin, side, { stroke }) {
  const eve = role === 'eve'
  const root = new Color(eve ? 0xeac985 : 0xbf915b)
  for (let i = 0; i < 19; i++) {
    const fraction = i / 18
    const phase = 4.77 * i + side
    const shade = root.clone().multiplyScalar(0.95 + 0.23 * sin(phase * 2))
    const length = (eve ? 0.91 : 1.34) + 0.46 * cos(phase)
    stroke(
      (t) => {
        const spread = 0.05 + 0.82 * fraction + (2.13 + 1.19 * fraction) * t
        const x = side * (spread + 0.19 * sin(phase + 3 * t))
        const y = 174.94 - 0.21 * fraction - length * t - 0.58 * t ** 2
        const p = skin(x, y, 0.023)
        const lift = 1 - smoothstep(t, 0, 0.21)
        p.y += 0.76 * lift
        p.z -= 0.66 * lift
        return p
      },
      (t) => (0.019 + 0.011 * cos(phase)) * taper(t),
      () => shade,
      14,
      4
    )
  }
}

// Paint the iris in centimetres on the curved sclera. The pupil, limbus
// and catchlight stay sharp up close and filter down at panel distance.
function gaze(mesh, adam) {
  const shift = new THREE.Vector2()
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.gaze = { value: shift }
    shader.vertexShader =
      'attribute vec2 ocular; varying vec2 vOcular;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOcular=ocular;')
    shader.fragmentShader =
      'uniform vec2 gaze; varying vec2 vOcular;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 uvEye = vOcular - vec2(3.,0.) - gaze;
        float radius=length(uvEye);
        float blur=clamp(fwidth(radius)*.6,.023,.9);
        if(vOcular.x>0.){
          float ring=smoothstep(.25-blur,.37+blur,radius)*(1.-smoothstep(.46-blur,.59+blur,radius));
          float rays=cos(23.*atan(uvEye.y,uvEye.x+1.e-5));
          vec3 iris=vec3(.002,.003,.003)+ring*vec3(.059,.066,.058)*(.63+.14*rays-.64*uvEye.y);
          vec2 gleam=uvEye+vec2(.18,-.16);
          iris+=vec3(.6,.76,.72)*exp(-dot(gleam,gleam)/.0021);
          diffuseColor.rgb=mix(iris,diffuseColor.rgb,smoothstep(.61-blur,.67+blur,radius));
        }
      `
      )
  }
  // Adam follows the raised hand. The Creator briefly lowers his gaze.
  return (t, beat = 0) => {
    const attention = smoothstep(beat, 0.1, 0.59)
    shift.set((adam ? 0.082 : -0.102) * attention, (adam ? 0.069 : -0.084) * attention)
  }
}

export function likeness(role, points, colors, index, hair = true, portrait) {
  const shop = workshop()
  sculpt(role, points, colors)
  portrait?.reshape(portrait, points, colors)
  const skin = cheekSurface(points, index)
  for (const side of [-1, 1]) {
    eye(role, points, side, shop, portrait)
    eyebrows(role, skin, side, shop, portrait)
    if (hair && role !== 'adam') parting(role, skin, side, shop)
    if (role === 'creator') beard(skin, side, shop)
  }
  const group = shop.finish()
  if (hair) group.add(coiffure(role))
  group.userData.update =
    role === 'eve' || portrait?.blind ? () => {} : gaze(group.children[0], role === 'adam')
  return group
}

// Pigment is combed along each curved section. Fine lights break up into
// short gold strokes on the convex side of a wave, like the panel detail.
let strandMap
function comb() {
  if (strandMap) return strandMap
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = (y / size) * 2 * PI,
        u = (x / size + 0.006 * sin(v) + 0.003 * sin(v * 3)) * 2 * PI
      const fine = sin(31 * u + 1.7 * sin(v + 2 * u)) + cos(19 * u + cos(3 * v - 3 * u))
      const ribbon = sin(7 * u + sin(v)) + cos(11 * u + 2.5 * cos(v - 3 * u))
      const glint = bell(sin(v + cos(u * 3) * 0.65), 0.38) * Math.max(0, fine + 0.42 * ribbon)
      const k = MathUtils.clamp(0.5 + 0.177 * fine + 0.114 * ribbon + 0.56 * glint, 0.085, 1)
      const n = 4 * (y * size + x)
      data[n] = 255 * k
      data[n + 1] = 255 * k * (0.96 + 0.04 * k)
      data[n + 2] = 255 * k * (0.85 + 0.15 * k)
      data[n + 3] = 255
    }
  strandMap = new THREE.DataTexture(data, size, size)
  strandMap.wrapS = strandMap.wrapT = THREE.RepeatWrapping
  strandMap.generateMipmaps = true
  strandMap.minFilter = THREE.LinearMipmapLinearFilter
  strandMap.magFilter = THREE.LinearFilter
  strandMap.needsUpdate = true
  return strandMap
}

function guide(role, side, u) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const angle = (start) => lerp(start, PI, u)
  // High parting at the crown, away from the forehead. The Creator's
  // temples recede further than the broad arc around Eve's face.
  const root = lerp(adam ? 0.62 : eve ? 0.476 : 0.329, -1.21, u)
  const ring = (y, a, w, d) => new Vector3(side * w * sin(angle(a)), y, -1 + d * cos(angle(a)))
  const knots = [
    new Vector3(-0.14 * side, 166 + 10.18 * cos(root), -0.79 + 9.96 * sin(root)),
    new Vector3(
      side * 2.47 * (1 - u ** 5),
      166 + 9.94 * cos(root - 0.043),
      -0.79 + 9.93 * sin(root - 0.043)
    ),
    ring(
      (adam ? 173.68 : eve ? 173.88 : 174.35) - 3.76 * u ** 2,
      adam ? 0.91 : eve ? 0.87 : 1.07,
      5.95,
      7.56
    ),
    ring(169.6 - 2.58 * u, adam ? 1.21 : eve ? 1.06 : 1.24, 7.99, 9.94),
    ring(165.8 - 2.16 * u, adam ? 1.38 : eve ? 1.148 : 1.18, 8.69, 10.34),
    ring(161.2 - 1.01 * u, adam ? 1.4 : eve ? 1.16 : 1.12, 8.69, 10.47),
  ]
  const phase = side * 0.7 + u * 13
  if (adam) {
    knots.push(
      ring(157.3, 1.47, 8.27, 10.96),
      ring(153.7 + sin(phase), 1.81, 8.42, 10.54),
      ring(152.18 + 0.7 * sin(phase * 2), 1.99, 8.23, 10.15)
    )
  } else if (!eve) {
    // The red mantle sits higher on the side turned toward Eve.
    const crown =
      side < 0 ? 2.32 * bell(u - 0.21, 0.105) : 1.94 * bell(u - 0.52, 0.17) + 0.68 * bell(u - 0.21, 0.15)
    const shoulder = ring(
      149.51 + 1.4 * bell(u - 0.42, 0.225) + 2.1 * bell(u - 0.74, 0.25) + 0.3 * crown,
      0.82,
      11.45 + 1.6 * bell(u - 0.59, 0.21),
      16.3 + 2.2 * bell(u - 0.7, 0.16)
    )
    const tip = ring(
      143.1 + 0.75 * sin(phase * 2) + 4.55 * bell(u - 0.37, 0.215) + 3.2 * bell(u - 0.7, 0.18) + crown,
      0.68,
      14.9 + 1.9 * bell(u - 0.61, 0.2),
      15.2 + 3.3 * smoothstep(u, 0, 0.56) + 3.4 * bell(u - 0.68, 0.22)
    )
    // The last turn of each curl falls back toward the cloth.
    const back = smoothstep(u, 0.62, 0.88)
    tip.z += back * (side > 0 ? 1.34 : 0.66) * (1 - 0.73 * smoothstep(u, 0.84, 0.97))
    tip.y -=
      side > 0
        ? 0.54 * bell(u - 0.446, 0.128)
        : 0.26 * bell(u - 0.34, 0.07) - 0.37 * bell(u - 0.465, 0.055)
    tip.x -= side * (side > 0 ? 0.75 : 0.36) * bell(u - 0.34, 0.085)
    shoulder.y -= 0.14 * bell(u - 0.426, 0.22)
    if (side < 0) shoulder.z -= 0.34 * bell(u - 0.815, 0.08)
    if (side > 0) {
      tip.z -= 1.29 * bell(u, 0.062)
      tip.x -= 0.91 * bell(u, 0.072)
    }
    knots.push(ring(156.9, 1.06, 9.63, 10.15), ring(152.3, 1.02, 10.16, 12.32), shoulder, tip)
  } else {
    knots.push(ring(155, 1.28, 9.89, 10.42), ring(149, 2.05, 11.72, 17.62))
    for (const [y, width, depth] of [
      [142, 15, 20.1],
      [133, 17.3, 21.8],
      [123, 18.5, 21.5],
      [113, 19, 20.6],
      [103, 18.9, 19.5],
      [93, 18.8, 17.4],
      [83, 17.6, 17.4],
      [74, 16.6, 17.1],
    ]) {
      knots.push(
        new Vector3(
          side * (width + (side < 0 ? 5 : 1.8)) * (1 - u),
          y + (3.2 * sin(phase) + 1.7 * sin(phase * 2.4)) * smoothstep(106 - y, 0, 32),
          -depth +
            (1 - u) ** 2 * (side < 0 ? 4.5 : 1.6 - 9.6 * (1 - smoothstep(y, 117, 149))) -
            (side > 0 ? 4.8 : 0) * (1 - smoothstep(y, 88, 106)) * (1 - u)
        )
      )
    }
  }
  const spline = new THREE.CatmullRomCurve3(knots)
  return (t) => {
    const p = spline.getPoint(t)
    // The lock on the bowed side clears Eve’s raised shoulder through the breath.
    if (eve && side < 0) {
      p.x -= 8.59 * bell(u, 0.31) * bell(p.y - 148.6, 5.64)
    }
    const r = Math.hypot(p.x / 7.83, (p.y - 166) / 9.75, (p.z + 0.8) / 9.72)
    const rear = smoothstep(-p.z, -3, 3)
    const minimum = 1.051 + 0.096 * rear * bell(p.y - 172, 4.0) * smoothstep(abs(p.x), 0.4, 4)
    const k = 1 + Math.max(0, minimum / r - 1) * smoothstep(p.y, 163, 168)
    return p.set(p.x * k, 166 + (p.y - 166) * k, -0.8 + (p.z + 0.8) * k)
  }
}

function coiffure(role) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const { stroke, surface, finish } = workshop(comb())
  const base = new Color(eve ? 0xa27316 : adam ? 0x694518 : 0x855826)
  const shade = new Color(eve ? 0x6b4916 : adam ? 0x3d2913 : 0x443015)
  const shine = new Color(eve ? 0xffed8d : adam ? 0xc8a44e : 0xd7ae64)
  const count = eve ? 12 : 14
  const steps = eve ? 83 : adam ? 86 : 60
  for (const side of [-1, 1]) {
    hairline(role, side, stroke, base, shine)
    const support = Array.from({ length: count + 1 }, (_, i) => guide(role, side, i / count))
    // Underpainting between the locks.
    surface(
      eve ? 55 : 20,
      count,
      (t, u) => {
        const p = support[Math.round(u * count)](t * (eve ? 0.785 + 0.014 * sin(u * 19) : 0.78))
        p.x *= 0.989
        p.z *= p.z < 0 ? 1.012 : 0.989
        if (eve && p.y < 156) {
          const wave = 0.455 * p.y + 0.27 * (side * 1.58 + (u * count - 0.5) * 2.39)
          p.x += 0.54 * cos(wave)
          p.z += 0.61 * sin(wave)
        }
        return [p, shade, [u * count, t]]
      },
      false,
      side < 0
    )
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) / count
      const curve = guide(role, side, u)
      const phase = side * 1.58 + j * 2.39
      const width = (eve ? 1.12 : adam ? 0.96 : 1.04) + 0.12 * sin(phase * 7)
      const path = (t) => {
        const p = curve(t)
        const wave = eve
          ? 0.455 * p.y + 0.27 * phase
          : adam
            ? 1.69 * p.y + 0.6 * phase
            : 1.13 * p.y + phase
        const f = smoothstep(170 - p.y, 0, eve ? 20 : 13)
        const move = eve ? 0.68 : adam ? 0.52 : 0.48
        p.x += move * f * cos(wave)
        p.z += move * f * sin(wave + phase * 0.05)
        return p
      }
      const radius = (t) =>
        width *
        (0.5 + 0.5 * smoothstep(t, 0, eve ? 0.18 : 0.37)) *
        (1 - smoothstep(t, eve ? 0.84 + 0.042 * cos(phase) : adam ? 0.82 : 0.866, 1))
      const dye = (t, k) => {
        const t0 = 1 - (eve ? 0.36 : adam ? 0.72 : 0.64) * smoothstep(t, 0.33, 1)
        const temple = !adam && !eve ? bell(t - 0.28, 0.22) * bell(u, 0.28) : 0
        const glint =
          bell(cos(t * (eve ? 34 : adam ? 25 : 17) + 0.26 * phase), 0.34) * (0.58 + 0.42 * sin(phase * 4))
        return base
          .clone()
          .lerp(shine, glint * (eve ? 0.86 : adam ? 0.42 : 0.31) + 0.71 * temple)
          .multiplyScalar(t0 * (1.08 + 0.27 * cos(k * 4 * PI) + 0.22 * cos(phase * 1.85)))
      }
      stroke(path, radius, dye, steps, 9, 1, phase)
      // Fine, broken ribbons catch the light separately along the hair.
      // Stop above shoulder height so they move on the rigid head.
      const last = eve ? 0.36 : adam ? 0.7 : 0.65
      for (let strand = 0; strand < 3; strand++) {
        const seed = strand * 2.61 + phase
        const accent = (t) => {
          const r = lerp(0.012, last, t)
          const p = path(r)
          const a = lerp(1, PI, u) + 0.83 * (strand - 1) + 0.39 * sin(12 * t + seed)
          const lift = radius(r) * (1 + 0.19 * sin(18 * t + seed))
          const tilt = smoothstep(p.y, 168, 176) * 1.19
          p.x += side * lift * sin(a) * cos(tilt)
          p.y += lift * sin(tilt)
          p.z += lift * cos(a) * cos(tilt)
          return p
        }
        const crest = (t) => bell(sin(11 * t + 0.67 * seed), 0.45)
        stroke(
          accent,
          (t) => (0.029 + 0.036 * crest(t)) * taper(t),
          (t) =>
            base
              .clone()
              .lerp(shine, 0.24 + 0.69 * crest(t))
              .multiplyScalar(eve ? 2.39 : 1.31),
          eve ? 36 : 30,
          4,
          1,
          seed
        )
      }
      // A bright filament along the crest of each lock, irregular in length
      // and tone. The ends separate into finer, less orderly curls.
      const fine = (t) => {
        const r = 0.19 + 0.81 * t
        const p = path(r)
        const ang = lerp(0.68, PI, u) + 0.36 * sin(t * 14 + phase)
        const lift = (radius(r) + 0.31 * sin(t * 11 + phase)) * smoothstep(r, 0.19, 0.42)
        p.x += side * lift * sin(ang)
        p.z += lift * cos(ang)
        p.y += 0.37 * sin(phase) * t * t
        return p
      }
      stroke(
        fine,
        (t) => (0.059 + 0.027 * cos(phase)) * taper(t),
        (t) => dye(0.19 + 0.81 * t, 0.5).lerp(shine, 0.36 + 0.29 * sin(phase + t * 11)),
        eve ? 48 : adam ? 41 : 31,
        4,
        1,
        phase
      )
    }
  }
  const hair = finish().children[0]
  hair.userData.drape = true
  return hair
}

// A dilute grey wash on the jaw is already in the base colour. A few
// individual ochre and umber marks pick up the light around the chin.
function beard(skin, side, { stroke }) {
  const brown = new Color(0x694d33),
    light = new Color(0xa99775),
    slate = new Color(0x4d4d47)
  for (let j = 0; j < 19; j++) {
    const u = j / 18
    const root = 0.041 + 0.91 * u + 0.12 * sin(7.39 * j)
    const shade = brown.clone().lerp(light, 0.49 + 0.29 * sin(5 * j))
    const line = (t) => {
      const x = side * (root + 1.69 * t + 0.15 * sin(3 * t + j * 0.17))
      const y = 159.08 + 0.46 * u - 0.42 * t * t - 0.96 * t * t * t + 0.14 * sin(t * 4 + u + 2.44 * j)
      return skin(x, y, 0.002 * sin(t * PI))
    }
    stroke(
      line,
      (t) => 0.021 * taper(t),
      () => shade,
      9,
      4
    )
  }
  for (let j = 0; j < 86; j++) {
    const s = (j + 0.5) / 86
    const root = 0.12 + s * 5.36
    const start = 155.98 + 0.137 * root * root + 0.49 * sin(4.16 * j)
    const shade = slate.clone().lerp(light, 0.45 + 0.22 * sin(4.88 * j))
    const line = (t) => {
      const x = side * (root - 0.91 * s * t + 0.142 * sin(5 * t + j))
      const y = start - (1.89 + 0.36 * sin(3 * j)) * t
      return skin(x, y, 0.017)
    }
    stroke(
      line,
      (t) => 0.032 * taper(t),
      () => shade,
      6,
      4
    )
  }
  for (let j = 0; j < 46; j++) {
    const u = j / 45
    const x = side * (0.04 + u * 3.18)
    const shade = slate.clone().lerp(light, 0.32 + 0.12 * sin(j * 4.1))
    const first = skin(x, 154.76 + 0.44 * u + 0.33 * sin(3 * j), -0.05)
    const last = skin(x * 0.83, 153.83 + 0.39 * u, 0.21)
    last.y = 151.66 + 1.84 * u + 0.37 * cos(j * 4.32)
    const line = (t) => {
      const p = first.clone().lerp(last, t)
      p.x += 0.21 * sin(8 * t + 3.92 * j) * t
      p.z += 0.16 * sin(t * PI) + 0.18 * t * sin(j)
      return p
    }
    stroke(
      line,
      (t) => (0.041 + 0.031 * cos(j * 4.39) ** 2) * taper(t),
      () => shade,
      7,
      5
    )
  }
}

// The small curls at Adam's temple and the centre parting are distinct
// silhouette details, especially in profile.
function hairline(role, side, stroke, base, shine) {
  const adam = role === 'adam',
    eve = role === 'eve'
  const rim = guide(role, side, 0)
  const end = eve ? 0.36 : adam ? 0.72 : 0.69
  for (let i = 0; i < 17; i++) {
    const seed = i * 3.66 + side
    const extent = 0.64 + 0.36 * cos(seed * 1.43)
    const path = (t) => {
      const r = t * end * extent
      const p = rim(r)
      const q = sin(13 * t + seed)
      p.x += side * (0.5 * cos(seed) + 0.31 * sin(8 * t + seed)) * (1 - t * 0.22)
      p.y += 0.36 * sin(7 * t + seed)
      p.z += 0.09 + (0.46 + 0.36 * sin(seed)) * (1 + q * 0.42)
      return p
    }
    const shade = base.clone().lerp(shine, 0.56 + 0.39 * sin(7 * seed))
    stroke(
      path,
      (t) => taper(t) * (0.032 + 0.027 * sin(seed) ** 2),
      () => shade,
      24,
      4,
      1,
      seed
    )
  }
  if (adam) {
    for (let i = 0; i < 13; i++) {
      const phase = 3.412 * i + 1.42 * side
      const curve = new THREE.CatmullRomCurve3(
        [
          [5.75, 170.9, 3.78],
          [7.08, 167.75, 2.66],
          [7.52, 165.27, 2.06],
          [7.9, 162.65, 2.76],
          [7.8, 161.3, 1.73],
          [7.61, 159.91, 2.41],
          [7.84, 160.32, 3.56],
          [7.87, 161.32, 3.21],
          [7.63, 160.93, 2.68],
        ].map(
          ([x, y, z], k) =>
            new Vector3(
              side * (x + 0.47 * sin(phase)),
              y + 0.4 * sin(k * 0.84 + phase),
              z + 0.48 * cos(phase + k * 0.85) - 0.49
            )
        )
      )
      const shade = base.clone().lerp(shine, 0.19 + 0.19 * cos(phase))
      stroke(
        (t) => curve.getPoint(t),
        (t) => (0.047 + 0.029 * cos(phase)) * taper(t),
        () => shade,
        39,
        5,
        1,
        phase
      )
    }
    for (let i = 0; i < 8; i++) {
      const curve = new THREE.CatmullRomCurve3(
        [
          [-1.35, 174.27, 4.21],
          [-0.41, 174.94, 4.32],
          [0.31, 175.66, 4.87],
          [1.22, 174.72, 5.94],
          [1.01, 173.48, 6.54],
          [0.29, 173.18, 5.81],
          [-0.14, 173.94, 5.36],
        ].map(
          ([x, y, z], k) =>
            new Vector3(
              x * side + 0.29 * sin(i * 2.1),
              y + 0.17 * cos(i * 2 + k),
              z + 0.26 * cos(i + k * 0.3) - 0.45
            )
        )
      )
      stroke(
        (t) => curve.getPoint(t),
        (t) => 0.063 * taper(t),
        () => base.clone().lerp(shine, 0.33 + 0.24 * sin(i * 4)),
        34,
        5
      )
    }
  }
}
