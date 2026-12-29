// Right leaf, above the red sail. The two thin black crossings can be
// traced into the masonry. Their depth, rear faces and joints are inferred.
import { Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { Model } from './art.js'
import { X, Z, base } from './map.js'
import { color, fb } from '../paint.js'

const soot = 0x110f10,
  char = 0x211a18,
  edge = 0x533627
const stone = (x, y, z) =>
  color(0x211c1c)
    .multiplyScalar(0.48 + 0.46 * fb(3 * x + z, 5 * y) + 0.32 * fb(x + 6 * z, 22 * y))
    .lerp(color(0x805035), 0.13 * Math.max(0, Math.sin(17 * y + z)) * Math.max(0, z))
const timber = (x, y, z) => color(char).multiplyScalar(0.62 + 0.58 * fb(x + z, 37 * y))

// Keep both bridgeheads on the same level even where the hillside slopes.
// Heights are absolute world y. Do not derive them from a camera.
export const crossings = [
  { left: 1421, right: 1487, v: 130, y: 15.25, name: 'Верхняя балка над круглым светом' },
  { left: 1683, right: 1750, v: 130, y: 12.46, name: 'Обугленная балка над правым пожаром' },
]

function breach(m, b, d, y, side, burn) {
  // A broken wall on three sides of a rectangular opening. The light can
  // actually pass through, including on the way back from the rear slope.
  for (const s of [-1, 1]) {
    m.box([(s * (b + 0.32)) / 2, y + 0.71, 0], [b - 0.32, 1.42, 2 * d], stone)
    for (let j = 0; j < 5; j++) {
      const x = s * (0.36 + 0.022 * Math.cos(13 * j + s))
      for (const f of [-1, 1])
        m.box([x, y + 0.14 + j * 0.28, f * d], [0.12, 0.26, 0.18], j === 1 ? edge : char)
    }
    m.box([0, y + 0.05, s * d], [1.04, 0.1, 0.27], edge)
  }
  m.box([0, y + 1.54, 0], [b * 2 + 0.07, 0.24, d * 2 + 0.06], stone)
  // The broken parapet is stepped along the depth as well as in profile.
  for (let j = 0; j < 7; j++) {
    const width = (2 * b) / 7
    const x = side * (-b + width * (j + 0.5))
    const h = burn
      ? [0.21, 0.44, 0.16, 0.12, 0.09, 0.6, 0.39][j]
      : [0.28, 0.68, 0.83, 1.25, 1.93, 2.34, 1.86][j]
    const depth = d * (0.56 + 0.04 * j)
    m.box([x, y + 1.66 + h / 2, -d + depth], [width + 0.004, h, 2 * depth], stone)
    m.box([x, y + 1.66 + h, -d + depth], [width + 0.024, 0.07, 2 * depth + 0.03], char, [
      0,
      0,
      0.09 * Math.sin(j),
    ])
  }
  const deck = y + 1.66
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * b * 0.38
    const h = i === 1 ? 0.89 : 0.15 + 0.2 * (1 + Math.sin(i * 7.1))
    m.rod([x, deck - 0.06, d * 0.88], [x + 0.11 * side, deck + h, d * 0.55], 0.071, 0.034, timber, 6)
  }
}

function pier(w, u, v, top, side, burn, name) {
  const m = new Model(w, u, v, name)
  const b = burn ? 1.36 : 1.24,
    d = 1.19
  const foot = base(u, v) - 1.34
  const mass = (x, width, a, b, depth, c = stone) =>
    m.box([x, (a + b) / 2, 0], [width, b - a, depth * 2], c)
  mass(0, 2 * b, foot, top, d)
  for (const sign of [-1, 1]) {
    // Sloping buttresses and recessed seams visible at street level.
    for (const end of [-1, 1]) {
      const x = sign * (b - 0.135)
      for (let j = 0; j < 4; j++) {
        const h = (top - foot - 0.64) / 4
        const z = end * (d + 0.12 - 0.038 * j)
        m.box([x, foot + (j + 0.5) * h, z], [0.345 - 0.045 * j, h, 0.43 - 0.064 * j], stone)
        m.box([x, foot + (j + 1) * h, z], [0.37 - 0.044 * j, 0.115, 0.49 - 0.066 * j], char)
      }
    }
    for (let i = 1; i <= 3; i++) {
      const y = top - 1.2 - 2 * i
      if (y < foot + 1.3) continue
      const x = 0.42 * Math.sin(i * 2.1 + u)
      m.box([x, y, sign * (d + 0.008)], [0.161, 0.71, 0.036], soot)
      if (i === 1 && side > 0)
        m.luminous(m.box([x, y + 0.07, sign * (d + 0.031)], [0.056, 0.34, 0.023], 0xc79655))
      m.box([x, y - 0.37, sign * d], [0.342, 0.083, 0.237], edge)
    }
  }
  for (const [y, h] of [
    [top - 0.46, 0.1],
    [top - 0.13, 0.18],
  ]) {
    mass(0, 2 * b + 0.19, y - h / 2, y + h / 2, d + 0.09, char)
  }
  breach(m, b, d, top, side, burn)
  m.place(1, 0, 1.68, 0)
}

function crossing(w, span, east) {
  const { left, right, v, y, name } = span
  const length = X(right) - X(left)
  const m = new Model(w, left, v, name)
  const finish = length - 1.09
  const start = east ? 1.09 : 0.99
  // Two overlapping ends sit on the projecting corbels. Leave the top
  // face uninterrupted for the feet of the tiny silhouettes on the beam.
  for (const side of [-1, 1]) {
    const x = side < 0 ? start : finish
    const inward = -side
    m.box([x + inward * 0.18, -0.294, 0], [0.57, 0.23, 0.59], stone)
    for (const f of [-1, 1]) {
      const z = f * 0.158
      m.rod([x - inward * 0.015, -0.92, z], [x + inward * 0.93, -0.14, z], 0.066, 0.048, timber, 6)
      m.box([x + inward * 0.48, -0.103, z], [0.061, 0.219, 0.133], edge)
    }
  }
  m.box([(start + finish) / 2, -0.09, 0], [finish - start, 0.18, 0.39], timber)
  for (let i = 0; i < 7; i++) {
    const x = start + ((finish - start) * (i + 0.5)) / 7
    m.box([x, -0.071, 0.196], [(finish - start) / 7 - 0.011, 0.015, 0.012], i % 3 === 0 ? edge : soot)
  }
  const x = finish - 0.46
  m.box([x, 0.082, 0.086], [0.24, 0.19, 0.21], timber)
  for (const h of [0.08, 0.14]) m.box([x, h, 0.086], [0.25, 0.021, 0.22], edge)
  m.rod([x, -0.04, 0.12], [x - 0.81, 2.25, 0.06], 0.059, 0.023, char, 7)
  m.curl(
    [
      [x - 0.81, 2.25, 0.06],
      [x - 0.87, 1.86, 0.06],
      [x - 0.85, 1.37, 0.06],
    ],
    [0.014, 0.012, 0.009],
    char,
    9,
    5
  )
  m.place(1, 0, 0, y)
}

export function burntQuays(w, roofFire) {
  for (const [i, span] of crossings.entries()) {
    const { left, right, y, v } = span
    const east = i === 1
    pier(w, left, v, y, -1, east, east ? 'Крыша с языками огня' : 'Западный пролом')
    pier(w, right, v, y, 1, false, east ? 'Правая стена в дыму' : 'Ступенчатая стена над водой')
    crossing(w, span, east)
    if (east) roofFire(left, v + 4, 0.45, y + 1.66)
  }
}

// Smoke is lit *behind* the exposed spans. Integrate a soft oval of light
// along the sightline in local space so the contour is independent of the
// viewing angle. Project pigment in world space to avoid a screen halo.
export function smokeLight(w) {
  const shell = new SphereGeometry(1, 22, 14)
  const material = new ShaderMaterial({
    uniforms: w.uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 local,eye,centre;
      void main(){
        local=position;
        centre=modelMatrix[3].xyz;
        eye=transpose(mat3(modelMatrix))*(cameraPosition-centre)/
          vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain,oil;
      uniform float time;
      varying vec3 local,eye,centre;
      void main(){
        vec3 ray=normalize(local-eye);
        vec3 p=local-ray*dot(local,ray);
        float chord=max(0.,1.-dot(p,p));
        vec2 uv=vec2(p.x+.38*p.z,p.y-.19*p.x);
        vec2 shift=vec2(centre.x*.093,-time*.039);
        vec2 turn=texture2D(grain,uv*.24+shift).gb-.5;
        float curl=texture2D(grain,uv*.7+turn*.22+shift*1.85).b;
        float dust=texture2D(oil,uv*vec2(.68,1.98)+.08*turn+shift*.45).r;
        float light=clamp(.39+.52*curl+.38*dust+.29*turn.x,0.,1.);
        float heat=smoothstep(57.,65.,centre.x);
        vec3 dye=mix(vec3(.82,.74,.41),vec3(.53,.65,.61),heat);
        float fade=chord*chord*smoothstep(1.,4.,length(eye));
        gl_FragColor=vec4(dye*(.51+.58*light),fade*light*.84);
      }`,
  })
  for (const [u, v, y, a, b, d, angle] of [
    [1451, 109, 15.2, 3.66, 5.33, 1.53, -0.25],
    [1488, 105, 18.97, 7.9, 0.77, 1.43, 0.39],
    [1522, 110, 11.77, 3.6, 6.19, 1.58, 0.24],
    [1626, 81, 10.87, 2.7, 6.15, 1.4, 0.48],
    [1713, 111, 13.47, 3.6, 5.45, 1.57, -0.28],
  ]) {
    const light = new Mesh(shell, material)
    light.position.set(X(u), y, Z(v))
    light.name = 'Просвет в дыму'
    light.scale.set(a, b, d)
    light.rotation.z = angle
    w.scene.add(light)
  }
}
