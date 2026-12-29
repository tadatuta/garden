// Right leaf, above the red sail. The three thin black crossings can be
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

// Keep a world-space tread line and derive the sockets from its slope.
// Heights are absolute world y. Do not derive them from a camera.
export const crossings = [
  { left: 1421, right: 1487, v: 130, y: 15.25, slope: -0.038, name: 'Верхняя балка над круглым светом' },
  { left: 1683, right: 1750, v: 130, y: 12.46, slope: 0.38, name: 'Обугленная балка над правым пожаром' },
  { left: 1489, right: 1547, v: 177, y: 7.47, slope: -0.055, name: 'Нижняя балка над парусом' },
]

export function abutment(span, side) {
  const end = (X(span.right) - X(span.left)) / 2 - 1.12
  return span.y + side * end * span.slope
}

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

// The lower opening is a small square beside the pole bearer. On each
// side the forward course projects far enough for the figure above it.
function sill(m, y, side, b, d) {
  const step = side === 1 ? 0.78 : 0.4
  const h = side === 1 ? 0.37 : 0.28
  for (const s of [-1, 1]) {
    m.box([(s * (b + 0.16)) / 2, y + h / 2, 0], [b - 0.16, h, 2 * d], stone)
    m.box([s * 0.17, y + h / 2, d], [0.036, h, 0.06], edge)
  }
  m.box([0, y + (step + h) / 2, 0], [2 * b, step - h, 2 * d], stone)
  m.box([-0.88 * side, y + step - 0.044, 0.98], [0.72, 0.088, 0.6], char)
  for (let i = 0; i < 6; i++) {
    const x = side * (i * 0.284 - 0.4)
    const high = (side < 0 ? [0.54, 1.32, 1.79, 2.65, 2.56, 2.61] : [0.21, 0.24, 0.7, 1.39, 1.56, 1.22])[
      i
    ]
    m.box([x, y + step + high / 2, -0.095], [0.285, high, 1.99], stone)
    m.box([x, y + step + high, -0.095], [0.301, 0.068, 2.03], char)
  }
  if (side < 0) {
    for (const [x, height] of [
      [-0.88, 2.54],
      [-0.65, 2.28],
      [-0.33, 1.72],
    ]) {
      m.rod([x, y + step, 0.76], [x + 0.32, y + height, 0.28], 0.091, 0.052, timber, 6)
    }
  }
}
function pier(w, u, v, top, side, burn, name, low) {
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
  if (low) sill(m, top, side, b, d)
  else breach(m, b, d, top, side, burn)
  m.place(1, 0, 1.68, 0)
}

function crossing(w, span) {
  const { left, right, v, y, name, slope } = span
  const length = X(right) - X(left)
  const m = new Model(w, (left + right) / 2, v, name)
  const end = length / 2 - 1.12
  const angle = Math.atan(slope)
  // The box is rotated around its own centre. Translate its upper face
  // onto the tread line, also for the very steep eastern crossing.
  const thickness = 0.119
  const depth = 0.34
  const cosine = Math.cos(angle)
  const width = (2 * end) / cosine
  m.box([0, -thickness / (2 * cosine), 0], [width, thickness, depth], timber, [0, 0, angle])
  for (const side of [-1, 1]) {
    const x = side * end
    const a = x * slope
    m.box([x - side * 0.092, a - 0.209, 0], [0.523, 0.218, 0.45], stone, [0, 0, angle])
    for (const sign of [-1, 1]) {
      const z = sign * 0.123
      const tip = x - side * 0.57
      m.rod([x + 0.09 * side, a - 0.71, z], [tip, tip * slope - 0.088, z], 0.055, 0.044, timber, 6)
      const band = x - side * 0.35
      m.box([band, band * slope - 0.066 / cosine, z], [0.039, 0.139, 0.118], edge, [0, 0, angle])
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = end * ((2 * i + 1) / 7 - 1)
    m.box([x, x * slope - 0.037, 0.17], [width / 7 - 0.009, 0.012, 0.009], i % 3 === 0 ? edge : soot, [
      0,
      0,
      angle,
    ])
  }
  m.place(1, 0, 0, y)
}

// The long pole in the western silhouette emerges from the roof on the
// right of the crossing and leans away from the person on the timber.
function pole(w, span, top) {
  const m = new Model(w, span.right, span.v, 'Жердь за верхней балкой')
  m.rod([-0.19, 1.54, 0.55], [0.85, 4.95, 0.31], 0.071, 0.027, char, 8)
  m.rod([0.85, 4.92, 0.31], [1, 5.025, 0.28], 0.032, 0.021, char, 7)
  m.curl(
    [
      [0.79, 4.75, 0.32],
      [0.87, 4.59, 0.34],
      [0.84, 4.23, 0.35],
      [0.87, 3.88, 0.32],
    ],
    [0.014, 0.031, 0.048, 0.009],
    char,
    14,
    6
  )
  m.place(1, 0, 0, top)
}

export function burntQuays(w, roofFire) {
  for (const [i, span] of crossings.entries()) {
    const { left, right, v } = span
    const east = i === 1
    const a = abutment(span, -1),
      b = abutment(span, 1)
    pier(
      w,
      left,
      v,
      a,
      -1,
      east,
      ['Западный пролом', 'Крыша с языками огня', 'Стена у нижней балки'][i],
      i === 2
    )
    pier(
      w,
      right,
      v,
      b,
      1,
      false,
      ['Ступенчатая стена над водой', 'Правая стена в дыму', 'Стена со светлым окном'][i],
      i === 2
    )
    crossing(w, span)
    if (i === 0) pole(w, span, b)
    if (east) roofFire(left, v + 4, 0.45, a + 1.66)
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
        // The low opening scatters a thin haze. The skyline shafts
        // above it break through a much thicker cloud of smoke.
        float density=mix(.29,.84,smoothstep(6.5,7.9,centre.y));
        gl_FragColor=vec4(dye*(.51+.58*light),fade*light*density);
      }`,
  })
  for (const [u, v, y, a, b, d, angle, yaw = 0] of [
    // A thin stroke of yellow haze widens to the left of the round loft.
    // Its long axis starts at the sill and projects outward over the quay.
    [1436, 201, 6.31, 1.9, 0.248, 0.305, -0.11, 0.4],
    [1451, 109, 15.2, 3.66, 5.33, 1.53, -0.25],
    [1488, 105, 18.97, 7.9, 0.77, 1.43, 0.39],
    [1524, 154, 7.92, 3.15, 4.9, 1.33, 0.24],
    [1626, 81, 10.87, 2.7, 6.15, 1.4, 0.48],
    [1713, 111, 13.47, 3.6, 5.45, 1.57, -0.28],
  ]) {
    const light = new Mesh(shell, material)
    light.position.set(X(u), y, Z(v))
    light.name = 'Просвет в дыму'
    light.scale.set(a, b, d)
    light.rotation.set(0, yaw, angle, 'YXZ')
    w.scene.add(light)
  }
}
