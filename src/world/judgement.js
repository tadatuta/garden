import { hooded } from './abyss/hood.js'
import { lower } from './abyss/lower.js'
import { upper as suspended } from './abyss/upper.js'
import { avarice } from './abyss/avarice.js'
import { gluttony } from './abyss/gluttony.js'
import * as T from 'three'
import { Model, ink, gold, cream } from './art.js'
import { color } from '../paint.js'
import { portrait } from './portrait.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { hand, person } from './people.js'
import { assign, bind, attach, blink, drift, pivot } from './rig.js'
import { stageAt, play, waterline } from './cycle.js'
import { pitFlow } from './pitFlow.js'
import { expression } from './acting.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'

// The original is only about 50 atlas pixels wide here. All the volumes
// behind the silhouette are reconstructed in the local frame of the chair.
const skin = 0xe7c396
const blue = 0x405b71
function limb(m, path, tint = skin) {
  const centers = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const cross = new T.CatmullRomCurve3(
    path.map(([, , , r, d = r]) => new T.Vector3(r, d, 0)),
    false,
    'catmullrom'
  )
  const n = (path.length - 1) * 3
  const sections = Array.from({ length: n + 1 }, (_, i) => {
    const { x, y } = cross.getPoint(i / n)
    return [...centers.getPoint(i / n).toArray(), Math.max(0.001, x), Math.max(0.001, y)]
  })
  return sweep(m, sections, tint, 21)
}
function fingers(m, elbow, wrist, d, s = 1.62) {
  const first = m.shapes.length
  hand(m, [0, 1, 0], [0, 0.21, 0], d, skin, false, 1.54)
  const q = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, -1, 0),
    new T.Vector3(...wrist).sub(new T.Vector3(...elbow)).normalize()
  )
  for (const g of m.shapes.slice(first))
    g.translate(0, -0.21, 0)
      .scale(s, s, s)
      .applyQuaternion(q)
      .translate(...wrist)
}
function arm(m, a, b, c, d, scale = 1.62) {
  const mix = (p, q, k, h) => [...p.map((v, i) => v + (q[i] - v) * k), h * scale]
  limb(m, [
    mix(a, b, -0.14, 0.024),
    mix(a, b, 0.02, 0.077),
    mix(a, b, 0.24, 0.073),
    mix(a, b, 0.75, 0.052),
    mix(a, b, 0.96, 0.048),
    mix(b, c, 0.06, 0.05),
    mix(b, c, 0.26, 0.054),
    mix(b, c, 0.66, 0.039),
    mix(b, c, 0.98, 0.026),
    mix(b, c, 1.03, 0.016),
  ])
  fingers(m, b, c, d, scale)
}
function legs(m) {
  for (const d of [-1, 1]) {
    const x = d * 0.118,
      z = 0.068 - d * 0.146,
      dy = d * 0.041
    const first = m.shapes.length
    const g = limb(m, [
      [x - 0.153, 3.532, z, 0.139, 0.162],
      [x - 0.166, 3.365, z, 0.207, 0.199],
      [x - 0.116, 3.14, z, 0.221, 0.215],
      [x - 0.013, 2.839, z, 0.192, 0.189],
      [x + 0.131, 2.565, z, 0.142, 0.147],
      [x + 0.195, 2.431 + dy, z, 0.133, 0.132],
      [x + 0.206, 2.365 + dy, z, 0.127, 0.125],
      [x + 0.176, 2.286 + dy, z, 0.114, 0.112],
      [x + 0.094, 2.091 + dy, z - 0.027, 0.131, 0.133],
      [x + 0.041, 1.936 + dy, z - 0.044, 0.124, 0.127],
      [x - 0.023, 1.723 + dy, z - 0.077, 0.094, 0.086],
      [x - 0.103, 1.473 + dy, z - 0.087, 0.069, 0.066],
      [x - 0.137, 1.35 + dy, z - 0.086, 0.074, 0.068],
      [x - 0.138, 1.274 + dy, z - 0.081, 0.076, 0.069],
      [x - 0.108, 1.213 + dy, z - 0.042, 0.082, 0.085],
      [x - 0.032, 1.121 + dy, z + 0.021, 0.088, 0.103],
      [x + 0.051, 1.043 + dy, z + 0.06, 0.064, 0.121],
      [x + 0.108, 1.015 + dy, z + 0.071, 0.025, 0.093],
    ])
    for (let k = -2; k <= 2; k++) {
      const b = z + 0.066 + k * 0.043
      m.curl(
        [
          [x + 0.025, 1.082 + dy, b],
          [x + 0.103, 1.017 + dy, b],
          [x + 0.164 - 0.009 * Math.abs(k), 1.002 + dy, b + 0.019],
        ],
        [0.029, 0.027, 0.012],
        0xd5a37c,
        10,
        7
      )
    }
    for (const part of m.shapes.slice(first))
      bind(part, 0, d < 0 ? 14 : 15, (_, y) => 1 - T.MathUtils.smoothstep(y, 2.27, 2.49))
    const c = g.attributes.color,
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const shade = 0.98 - 0.128 * Math.exp(-((p.getY(i) - 2.347) ** 2) / 0.018)
      c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * shade)
    }
  }
}
function soul(w, u, v, upper) {
  const m = new Model(w, u, v, upper ? 'Узник · тянущаяся рука' : 'Узник · у края оболочки')
  const { neck, animate } = (upper ? suspended : lower)(m, { arm, limb, legs, skin })
  assign(m, 0, 0)
  const mesh = m.place()
  mesh.material = w.soul
  const face = m.faces[0]
  attach(
    w,
    mesh,
    (actor) => {
      const { b } = actor
      const { reach, slip, release, shiver, gather, recoil } = w.judgement.pose
      const look = upper ? reach : slip
      pivot(
        b[face.slot],
        b[0],
        neck,
        upper ? 0.198 * reach : -0.373 * reach + 0.231 * slip,
        upper ? -0.116 * look : -0.217 * reach,
        0.071 * shiver
      )
      if (upper) {
        pivot(
          b[13],
          b[0],
          [-0.021, 6.163, 0.127],
          -0.086 * reach,
          0.021 * reach,
          -0.397 * reach + 0.21 * recoil
        )
      } else {
        pivot(
          b[13],
          b[0],
          [0.43, 4.031, 0.494],
          0.094 * reach - 0.21 * gather,
          -0.058 * slip,
          0.167 * slip + 0.509 * gather
        )
        pivot(
          b[16],
          b[0],
          [-0.116, 4.131, 0.547],
          0.081 * reach - 0.271 * gather,
          -0.085 * slip,
          -0.421 * reach - 0.58 * gather + 0.059 * shiver
        )
        pivot(
          b[14],
          b[0],
          [0.077, 2.39, 0.214],
          -0.096 * release,
          0.088 * slip,
          -0.185 * slip + 0.044 * shiver
        )
        pivot(b[15], b[0], [0.313, 2.47, -0.078], 0.09 * release, -0.07 * slip, 0.114 * release)
      }
      expression(
        b,
        face,
        0.526 * release,
        upper ? -0.21 + look * 0.42 : 0.17 - 0.81 * reach,
        upper ? -0.76 + 0.19 * look : 0.68 - 0.97 * release,
        -0.9 + 0.53 * reach,
        -0.48,
        0.61 + 0.33 * slip
      )
      animate(actor, w.judgement.pose)
    },
    { faces: m.faces }
  )
  return mesh
}

function membrane(w, u, v) {
  const m = new Model(w, u, v, 'Синяя оболочка')
  // Rounded lower opening around the hips. The crown runs up inside the bowl.
  const path = new T.CatmullRomCurve3(
    [
      [0.36, 3.192, -0.145],
      [0.598, 3.239, -0.088],
      [0.973, 3.452, -0.029],
      [1.283, 3.82, 0],
      [1.431, 4.231, 0.018],
      [1.453, 4.671, 0.033],
      [1.373, 5.117, 0.051],
      [1.216, 5.559, 0.054],
      [1.021, 5.948, 0.062],
      [0.891, 6.29, 0.057],
      [0.868, 6.706, 0.018],
    ].map((p) => new T.Vector3(...p))
  )
  const profile = Array.from({ length: 69 }, (_, i) => path.getPoint(i / 68))
  const point = (i, a) => {
    const { x: r, y, z: offset } = profile[i]
    const edge = Math.sin(a * 3 + i * 0.042) * 0.012 + Math.cos(a * 7 - i * 0.032) * 0.006
    return [
      offset + (r + edge) * Math.sin(a),
      y + 0.011 * Math.cos(2 * a + i * 0.058),
      (r * 0.968 + edge) * Math.cos(a),
    ]
  }
  rings(m, profile.length, 96, point, blue)
  const shell = m.place()
  shell.material = new T.ShaderMaterial({
    uniforms: { ...w.uniforms, wash: { value: 0 }, aperture: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 wp,n,local;
   uniform float aperture, wash;
   void main(){
    local=position;
    float band=1.-smoothstep(3.19,4.28,local.y);
    float wave=exp(-pow(abs(local.y-6.12+wash*2.38)*3.,2.));
    float radial=length(local.xz);
    local.xz*=1.+aperture*band*.75/max(.36,radial)+.057*wave*wash;
    local.y+=.045*aperture*band*sin(5.*atan(local.z,local.x));
    vec4 v=modelMatrix*vec4(local,1.);wp=v.xyz;n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `uniform sampler2D oil,grain; uniform float wash;varying vec3 wp,n,local;
    void main(){
      vec3 eye=normalize(cameraPosition-wp);
      vec3 N=normalize(n);
      vec2 p=vec2(local.x+.46*local.z,local.y-.26*local.z);
      float coarse=texture2D(oil,p*vec2(.46,.29)).g-.5;
      float streak=texture2D(grain,vec2(p.x*.52+p.y*.171,p.y*.084)).r-.5;
      float f=clamp(abs(dot(eye,N)),0.,1.);
      float rim=pow(1.-f,2.7);
      float flare=pow(clamp(dot(reflect(-eye,N),normalize(vec3(-.65+.86*wash,.49-.42*wash,.781)))+.053*streak,0.,1.),64.);
      float core=.12+.065*local.y+.46*coarse+.306*streak;
      vec3 c=mix(vec3(.019,.061,.122),vec3(.165,.382,.527),core);
      c+=vec3(.216,.298,.33)*rim+vec3(.91,.765,.416)*flare;
      float glint=smoothstep(.75,1.,rim);
      c+=glint*vec3(.419,.359,.281);
      c+=vec3(.15,.22,.28)*wash*exp(-pow(abs(local.y-5.9+wash*2.05)*3.12,2.));
      float lip=1.-smoothstep(3.19,3.246,local.y);
      c+=vec3(.52,.62,.74)*lip;
      float opacity=gl_FrontFacing?.217+.54*rim+.51*flare+.37*coarse+.171*streak+.23*lip:.84;
      gl_FragColor=vec4(c,opacity);
    }`,
  })
  shell.renderOrder = 3
  w.after.push(() => w.scene.add(shell))
  w.scene.remove(shell)
  return shell
}

function pit(w, u, v) {
  const cx = X(u),
    cz = Z(v),
    y = base(u, v),
    r = 1.536
  w.uniforms.sink.value.set(cx, cz, r)
  w.block(cx, cz, r)
  const m = new Model(w, u, v, 'Яма под троном')
  const P = (a, r, h = 0) => [Math.sin(a) * r, h, Math.cos(a) * r]
  const wall = [
    [r + 0.152, 0],
    [r + 0.028, 0.021],
    [r - 0.012, 0.027],
    [r - 0.044, -0.005],
    [r - 0.058, -0.042],
    [r - 0.091, -0.252],
    [r - 0.135, waterline - 0.113],
  ]
  rings(
    m,
    wall.length,
    96,
    (j, a) => {
      const [x, , z] = P(a, wall[j][0])
      const surface = terrainY(w.ground, cx + x, cz + z) - y
      return [x, wall[j][1] + (j < 5 ? surface : j === 5 ? 0.43 * surface : 0), z]
    },
    (x, h, z) =>
      color(0x9b5030)
        .lerp(color(0x180d0b), T.MathUtils.smoothstep(-h + 0.085, 0.04, 0.61))
        .multiplyScalar(0.855 + 0.095 * Math.cos(27 * x + 8 * z))
  )
  // One half-submerged face picks up the gold reflected from the opposite wall.
  const first = m.shapes.length
  portrait(m, [0.684, waterline - 0.089, -0.429], 4, [-1.09, -0.64, 0.387], {
    size: 0.224,
    skin: 0x815336,
    wig: 0x2f1a10,
    length: 0.66,
  })
  for (const g of m.shapes.slice(first)) g.deleteAttribute('joints')
  m.place()
}
// Arcs at the hem are rolled back over the cheeks, leaving a dark lining.
function cowl(m, p, k, angles, size, dye = 0xa48450) {
  const start = m.shapes.length
  const hood = [
    [0.02, 0.21, 0.08],
    [0.55, 0.23, 0.06],
    [0.96, 0.24, 0.11],
    [1.12, 0.32, 0.32],
    [1.23, 0.39, 0.74],
    [1.32, 0.27, 1.01],
    [1.31, 0.19, 1.07],
    [1.19, 0.14, 1.05],
    [1.12, 0.09, 0.83],
    [1.1, 0.05, 0.52],
  ]
  rings(
    m,
    hood.length,
    46,
    (i, a) => {
      const [r, h, z] = hood[i],
        s = Math.sin(a),
        c = Math.cos(a)
      const l = c < 0 ? 1.55 : 1.17
      return [
        s * r * (1 + 0.036 * Math.sin(a * 8)),
        h + c * r * l,
        z - 0.33 * s * s - 0.42 * Math.max(0, -c),
      ]
    },
    (x, y, z) => color(dye).multiplyScalar(0.68 + 0.21 * Math.cos(8 * x + 1.3 * y) + 0.21 * z)
  )
  placeParts(m, start, p, angles, [size, size, size])
  portrait(m, p, k, angles, { size, skin: 0xd2b37e, wig: 0x392e21, length: 0.31 })
}
function staticHeads(m) {
  for (const g of m.shapes) g.deleteAttribute('joints')
  return m.place()
}
function penitents(w, u, v) {
  const left = avarice(w, u, v, { limb, skin })
  const { right, face } = gluttony(w, u, v, { limb, skin })
  const hood = hooded(w, u, v, { limb, cowl, skin })
  for (const [x, z, r] of [
    [-1.95, -0.252, 0.623],
    [1.733, -0.564, 0.737],
    [2.484, -0.278, 0.654],
  ])
    w.block(X(u) + x, Z(v) + z, r)
  return { left, right, hood, face }
}
function coins(w, u, v) {
  return [0, 1, 2].map(() => {
    const m = new Model(w, u, v, 'Летящий дукат')
    m.lathe(
      [0, 0, 0],
      [
        [0, -0.012],
        [0.061, -0.012],
        [0.067, -0.008],
        [0.067, 0.009],
        [0.061, 0.013],
        [0, 0.013],
      ],
      0xffbd4d,
      28
    )
    for (const d of [-1, 1]) {
      m.ring([0, 0.014 * d, 0], 0.053, 0.004, cream, undefined, 25)
      for (let j = 0; j < 16; j++) {
        const a = (Math.PI * j) / 8
        m.oval(
          [0.043 * Math.cos(a), 0.014 * d, 0.043 * Math.sin(a)],
          [0.0035, 0.003, 0.0035],
          0xffda6a,
          [],
          6
        )
      }
      for (const sign of [-1, 1])
        m.rod([-0.03, 0.014 * d, -0.03 * sign], [0.03, 0.014 * d, 0.03 * sign], 0.006, 0.006, cream, 7)
    }
    // Catch the light above the dark opening, even on the thin rim.
    for (const g of m.shapes) {
      const c = g.attributes.color
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 1.7, c.getY(i) * 1.54, c.getZ(i) * 1.16)
    }
    return m.place()
  })
}
function mirror(w, u, v) {
  const m = new Model(w, u, v, 'Демон с выпуклым зеркалом')
  const green = (x, y, z) =>
    color(0x656111).multiplyScalar(0.9 + 0.09 * Math.cos(32 * z + 7 * y) + 0.21 * Math.sin(3 * x + 2 * y))
  // A green, legged mirror with bifurcated twigs for fingers.
  const x = -4.317,
    y = 1.349,
    z = 1.21
  limb(
    m,
    [
      [x - 0.187, 0.679, z - 0.36, 0.216],
      [x - 0.137, 0.916, z - 0.159, 0.437],
      [x, 1.293, z, 0.535],
      [x + 0.055, 1.489, z, 0.471],
      [x + 0.026, 1.72, z - 0.062, 0.351],
      [x - 0.073, 1.884, z - 0.152, 0.05],
    ],
    green
  )
  for (const d of [-1, 1]) {
    const b = z + d * 0.388
    limb(
      m,
      [
        [x - 0.171, 1.413, z + d * 0.213, 0.226],
        [x - 0.351, 1.211, b, 0.213],
        [x - 0.474, 0.658, b, 0.156],
        [x - 0.419, 0.327, b, 0.163],
        [x - 0.356, 0.172, b, 0.146],
        [x - 0.104, 0.113, b + 0.122, 0.116],
        [x + 0.363, 0.108, b + 0.221, 0.089],
        [x + 0.851, 0.083, b + 0.392, 0.026],
      ],
      green
    )
    for (let i = -1; i <= 1; i++) {
      const f = b + 0.349 + i * 0.237
      m.curl(
        [
          [x + 0.446, 0.115, b + 0.248],
          [x + 0.694, 0.125, f],
          [x + 1.112, 0.097, f + 0.186 * i],
          [x + 1.42, 0.08, f + 0.212 * i],
          [x + 1.738, 0.121, f + 0.286 * i],
        ],
        [0.046, 0.046, 0.032, 0.02, 0.002],
        0x462c18,
        26,
        7
      )
      for (const t of [1, -1])
        m.curl(
          [
            [x + 1.08, 0.097, f + 0.17 * i],
            [x + 1.25, 0.15, f + 0.145 * i + 0.133 * t],
            [x + 1.541, 0.161, f + 0.229 * t],
          ],
          [0.016, 0.012, 0.002],
          ink,
          11,
          5
        )
    }
  }
  const start = m.shapes.length
  m.oval(
    [0, 0, 0],
    [0.426, 0.458, 0.235],
    (x, y, z) => color(0x14181a).lerp(color(0xc89259), 0.83 * Math.exp(-15 * (x * x + (y - 0.28) ** 2))),
    [],
    39
  )
  for (const r of [0.406, 0.437, 0.457])
    m.ring([0, 0, 0.039], r, 0.023, r < 0.435 ? cream : gold, [0, 0, 0], 56)
  portrait(m, [0.021, -0.065, 0.192], 2, [0.19, -0.14, 0.161], {
    size: 0.148,
    skin: 0xa66440,
    wig: 0x291108,
    length: 1.42,
  })
  m.oval([-0.211, 0.203, 0.176], [0.061, 0.036, 0.031], cream, [0, 0, 0.53], 12)
  placeParts(m, start, [x + 0.237, y, z + 0.276], [0.022, 0.86, -0.085])
  staticHeads(m)
  w.block(X(u) + x, Z(v) + z, 0.638)
}

function pavilion(w, u, v) {
  mirror(w, u, v)
  person(w, u - 33, v + 6, 1.63, -0.895, 'sit', 2)
  const m = new Model(w, u, v, 'Багряный полог и соглядатаи')
  // Gathered canopy with an opening in the right flank.
  for (const side of [-1, 1]) {
    const panel = (j, t) => {
      const s = j / 58
      const pleats =
        0.154 * Math.sin(t * 53 + 1.6 * s) +
        0.062 * Math.cos(t * 25 + s * 2.3) +
        0.051 * Math.sin(t * 111 - s * 3)
      const width = 2.51 * Math.sin(t * 1.62) + 2.66 * (1 - t) ** 3
      const x =
        side * (1.85 + s * (width + 1.05) + 0.101 * s * Math.sin(s * 8) + pleats * (1.24 * s + 0.37))
      const z =
        -0.721 - t * (0.63 + s * 1.64) + pleats * s + (1 - t) ** 3 * (side > 0 ? 1.38 : -0.287) * s
      const h = terrainY(w.ground, X(u) + x, Z(v) + z) - base(u, v)
      return [x, (8.977 - 0.343 * t) * (1 - s) + h * s - 0.39 * s ** 9 + 0.126 * s * Math.sin(t * 8), z]
    }
    const sheet = (j, a) => panel(j, 0.5 - 0.5 * Math.cos(a))
    rings(
      m,
      59,
      160,
      (j, a) => {
        const p = sheet(j, a)
        p[2] += 0.037 * Math.sin(a)
        return p
      },
      (x, y, z) =>
        color(0xa1342e).lerp(color(0x380f13), 0.57 + 0.383 * Math.sin(12 * z + 2.63 * y + 4 * x))
    )
    for (const t of [0, 0.017, 0.033, 1]) {
      const pts = Array.from({ length: 59 }, (_, j) => panel(j, t))
      m.curl(
        pts,
        pts.map(() => (t ? 0.012 : 0.029)),
        t ? 0xd48c69 : 0x781c1c,
        61,
        5
      )
    }
  }
  for (const [i, [x, y, z, tilt]] of [
    [2.083, 4.543, -1.214, 0.13],
    [2.604, 4.269, -1.007, -0.16],
    [2.494, 3.666, -0.723, 0.338],
    [2.916, 3.331, -0.465, -0.24],
    [3.293, 2.815, -0.076, 0.31],
  ].entries()) {
    const shade = i % 2 ? 0x443525 : 0xb3884c
    limb(
      m,
      [
        [x + 0.528, 0.058, z - 0.683, 0.603],
        [x + 0.472, y * 0.307, z - 0.469, 0.576],
        [x + 0.365, y * 0.445, z - 0.42, 0.514],
        [x + 0.244, y - 1.389, z - 0.346, 0.397],
        [x + 0.195, y - 0.562, z - 0.238, 0.372],
        [x + 0.09, y - 0.142, z - 0.132, 0.163],
      ],
      shade
    )
    // Each watcher has a separate gaze and breath. The folds behind
    // them stay on the frame of the pavilion, clear of the moving heads.
    const hood = new Model(w, u, v, 'Соглядатай у полога')
    cowl(hood, [x, y, z], i, [0.331, -0.42, tilt], 0.201, shade)
    if (i >= 3)
      arm(
        m,
        [x - 0.094, y - 0.471, z - 0.074],
        [x - 0.19, y - 0.812, z + 0.274],
        [x - 0.607, y - 0.683, z + 0.357],
        -1,
        1.165
      )
    if (i === 0)
      for (const d of [-1, 1])
        hood.curl(
          [
            [x, y + 0.231, z],
            [x + 0.243 * d, y + 0.34, z],
            [x + 0.337 * d, y + 0.577, z],
          ],
          [0.076, 0.041, 0.004],
          gold,
          18,
          9
        )
    const face = hood.faces[0]
    assign(hood, 0, face.slot)
    const o = hood.place()
    o.material = w.flesh
    attach(
      w,
      o,
      ({ b, id }, t) => {
        const watch = drift(t, id, 7, 4.01)
        pivot(
          b[face.slot],
          b[0],
          [x, y - 0.156, z],
          0.053 * watch,
          -0.093 * watch,
          0.031 * Math.sin(t + i)
        )
        expression(b, face, blink(t, id), -0.56 + 0.34 * watch, -0.53, 0.4 * watch, -0.47, 0.08)
      },
      { face, u, v }
    )
  }
  staticHeads(m)
  for (const d of [-1, 1])
    for (const [x, z] of [
      [2.681, -2.461],
      [3.953, -1.87],
      [4.94, -1.287],
      [5.26, -0.339],
    ])
      w.block(X(u) + x * d, Z(v) + z, 0.78)
}

export function judgement(w, u, v) {
  pit(w, u, v)
  const lower = soul(w, u, v, false),
    upper = soul(w, u, v, true)
  const shell = membrane(w, u, v)
  const cast = penitents(w, u, v)
  const flow = pitFlow(w, shell.position, cast.face)
  pavilion(w, u, v)
  w.judgement = { lower, upper, shell, flow, ...cast, coins: coins(w, u, v), pose: stageAt(0) }
  play(w, w.judgement, shell.position.clone())
}
