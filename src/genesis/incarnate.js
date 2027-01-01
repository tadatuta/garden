import * as T from 'three'

// Pigment in the ground layer. The long, mostly vertical fissures run
// through smaller cells of varnish. Use a periodic field to avoid UV seams.
let paint
function glaze() {
  if (paint) return paint
  const n = 512
  const rgba = new Uint8Array(n * n * 4)
  let state = 213
  const sample = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const offsets = Float32Array.from({ length: 32 * 16 * 2 }, sample)
  const { sin, cos, PI, exp, floor } = Math
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i * 2 * PI) / n,
        v = (j * 2 * PI) / n
      const x = i / 16 + 0.083 * sin(v * 5 + cos(3 * u)) + 0.029 * sin(v * 24) + 0.03 * sample()
      const y = j / 32 + 0.06 * cos(5 * u + sin(v * 4)) + 0.014 * cos(29 * u) + 0.015 * sample()
      let a = 10,
        b = 10
      for (let ky = floor(y) - 1; ky <= floor(y) + 1; ky++)
        for (let kx = floor(x) - 1; kx <= floor(x) + 1; kx++) {
          const k = 2 * ((kx & 31) + 32 * (ky & 15))
          const d = (kx + 0.2 + 0.6 * offsets[k] - x) ** 2 + (ky + 0.15 + 0.7 * offsets[k + 1] - y) ** 2
          if (d < a) {
            b = a
            a = d
          } else if (d < b) b = d
        }
      const vein =
        0.64 * exp(-430 * (b - a) ** 2) * (0.43 + 0.16 * sin(4 * v + 3 * u) + 0.095 * cos(5 * u - 10 * v))
      const body =
        0.8 +
        0.18 * (sample() - 0.5) +
        0.036 * sin(29 * u + 4 * v + cos(v * 3)) +
        0.032 * cos(14 * v + 6 * u)
      const ochre =
        0.038 * cos(4 * u + 5 * v) +
        0.048 * sin(9 * u - 3 * v + 0.8 * sin(7 * v)) +
        0.048 * (sample() - 0.5)
      const k = 4 * (i + n * j)
      rgba[k] = 255 * T.MathUtils.clamp(body + 0.45 * ochre - 0.86 * vein, 0, 1)
      rgba[k + 1] = 255 * T.MathUtils.clamp(body - 0.22 * ochre - vein, 0, 1)
      rgba[k + 2] = 255 * T.MathUtils.clamp(body - 0.96 * ochre - 1.05 * vein, 0, 1)
      rgba[k + 3] = 255
    }
  paint = new T.DataTexture(rgba, n, n)
  paint.wrapS = paint.wrapT = T.RepeatWrapping
  paint.magFilter = T.LinearFilter
  paint.minFilter = T.LinearMipmapLinearFilter
  paint.generateMipmaps = true
  paint.needsUpdate = true
  return paint
}

// Locate the dorsal surface and last joint of each digit in bind space.
// The nail bed and its pale edge can then move with the native phalanges.
function digits(points, joints) {
  const coords = new Float32Array(points.length)
  const delta = new T.Vector3()
  const rest = (name) => joints[name].rest
  for (const side of ['Left', 'Right']) {
    const hand = side + 'Hand'
    const dorsal = rest(hand + 'Middle2')
      .clone()
      .sub(rest(hand))
      .cross(
        rest(hand + 'Index2')
          .clone()
          .sub(rest(hand + 'Pinky2'))
      )
      .normalize()
      .multiplyScalar(side === 'Left' ? -1 : 1)
    const tips = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].map((name, k) => {
      const finger = hand + name
      const end = rest(finger + 'End')
      const line = end
        .clone()
        .sub(rest(finger + (k === 4 ? 3 : 4)))
        .normalize()
      const across = line.clone().cross(dorsal).normalize()
      return { end, line, across, width: [0.51, 0.52, 0.48, 0.41, 0.63][k] }
    })
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i],
        y = points[i + 1],
        z = points[i + 2]
      if (x > 0 !== (side === 'Left')) continue
      if (Math.abs(x) > 51) {
        let best = 6
        for (const { end, line, across, width } of tips) {
          delta.fromArray(points, i).sub(end)
          const d = delta.lengthSq()
          if (d >= best) continue
          best = d
          coords[i] = delta.dot(across) / width
          coords[i + 1] = 1.35 + delta.dot(line) / (0.77 * width + 0.23)
          coords[i + 2] = delta.dot(dorsal) / width
        }
      } else if (y < 3 && z > 4) {
        let best = 4
        for (const [a, b, w] of [
          [17.5, 9, 0.84],
          [19.8, 8.3, 0.5],
          [21.3, 7.25, 0.47],
          [22.5, 5.96, 0.42],
          [23.5, 4.65, 0.39],
        ]) {
          const u = (Math.abs(x) - a) / w,
            v = (z - b) / w
          if (u * u + v * v >= best) continue
          best = u * u + v * v
          coords[i] = u
          coords[i + 1] = v
          coords[i + 2] = (y - 0.7) / w
        }
      }
    }
  }
  return coords
}

// Bind-space projections keep the brushwork on the skin when joints turn.
export function varnish(geometry, points, joints) {
  geometry.setAttribute('nail', new T.BufferAttribute(digits(points, joints), 3))
  geometry.setAttribute('groundcoat', new T.BufferAttribute(points, 3))
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: glaze() }
    shader.vertexShader =
      'attribute vec3 groundcoat, nail; varying vec3 nailCoord; varying vec3 pigmentCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        nailCoord=nail;
        pigmentCoord=groundcoat/21.;
      `
      )
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec3 nailCoord; varying vec3 pigmentCoord;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec3 plane=cross(dFdx(pigmentCoord),dFdy(pigmentCoord));
        plane=plane*plane/max(dot(plane,plane),1.e-24);
        vec3 patina=plane.x*texture2D(grain,pigmentCoord.zy).rgb
          +plane.y*texture2D(grain,pigmentCoord.xz).rgb
          +plane.z*texture2D(grain,pigmentCoord.xy).rgb;
        diffuseColor.rgb*=.055+1.215*patina;
        vec2 nailUV=abs(nailCoord.xy);
        float r=length(max(vec2(0.),nailUV-.40));
        float plate=smoothstep(.38,.83,nailCoord.z);
        float border=plate*(1.-smoothstep(.52,.78,r));
        float nailBed=plate*(1.-smoothstep(.37,.53,r));
        diffuseColor.rgb*=1.-.22*(border-nailBed);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.67),
          nailBed*(.32+.42*smoothstep(.40,.71,nailCoord.y)));
      `
      )
  }
  return material
}
