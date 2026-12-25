import * as T from 'three'
import { Model, ink, gold, cream } from './art.js'
import { color } from '../paint.js'
import { portrait } from './portrait.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { hand, person } from './people.js'
import { assign, bind, attach, blink, drift, pivot } from './rig.js'
import { stageAt, play } from './cycle.js'
import { expression } from './acting.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'

// The original is only about 50 atlas pixels wide here. All the volumes
// behind the silhouette are reconstructed in the local frame of the chair.
const skin = 0xe7c396
const blue = 0x405b71
function limb(m, path, tint = skin) {
  return sweep(m, path, tint, 18)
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
  let neck
  if (upper) {
    limb(m, [
      [0.064, 6.704, -0.208, 0.211, 0.154],
      [0.108, 6.432, -0.126, 0.318, 0.266],
      [0.19, 6.187, 0.011, 0.37, 0.214],
      [0.247, 6.052, 0.113, 0.403, 0.19],
      [0.278, 5.98, 0.191, 0.26, 0.149],
      [0.294, 5.9, 0.336, 0.118, 0.124],
    ])
    const first = m.shapes.length
    arm(m, [-0.021, 6.163, 0.127], [-0.466, 5.639, 0.592], [-0.174, 5.152, 0.968], -1, 1.49)
    assign(m, first, 13)
    arm(m, [0.502, 6.083, 0.151], [0.733, 5.439, 0.438], [0.135, 5.282, 0.559], 1, 1.53)
    neck = [0.286, 6.005, 0.367]
    portrait(m, [0.29, 5.885, 0.583], 3, [0.524, -0.523, -0.33], {
      size: 0.243,
      skin,
      wig: 0x34291d,
      length: 0.58,
    })
  } else {
    limb(m, [
      [-0.172, 3.125, 0.053, 0.196, 0.167],
      [-0.174, 3.26, 0.104, 0.305, 0.236],
      [-0.143, 3.454, 0.164, 0.288, 0.199],
      [-0.044, 3.657, 0.281, 0.229, 0.169],
      [0.065, 3.875, 0.417, 0.266, 0.182],
      [0.156, 4.084, 0.524, 0.357, 0.216],
      [0.201, 4.174, 0.564, 0.367, 0.194],
      [0.263, 4.226, 0.609, 0.196, 0.146],
      [0.338, 4.347, 0.659, 0.111, 0.104],
    ])
    arm(m, [-0.116, 4.131, 0.547], [-0.706, 4.265, 0.668], [-0.882, 4.787, 0.846], -1, 1.68)
    const first = m.shapes.length
    arm(m, [0.43, 4.031, 0.494], [0.96, 4.209, 0.434], [1.16, 4.914, 0.485], 1, 1.58)
    assign(m, first, 13)
    neck = [0.318, 4.277, 0.667]
    portrait(m, [0.423, 4.478, 0.749], 1, [0.231, -0.354, -0.36], {
      size: 0.279,
      skin,
      wig: 0x2a1f18,
      length: 0.81,
    })
    legs(m)
  }
  assign(m, 0, 0)
  const mesh = m.place()
  mesh.material = w.soul
  const face = m.faces[0]
  attach(
    w,
    mesh,
    (actor) => {
      const { b } = actor
      const { reach, slip, release, shiver } = w.judgement.pose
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
        pivot(b[13], b[0], [-0.021, 6.163, 0.127], -0.066 * reach, 0.021 * reach, 0.164 * reach)
      } else {
        pivot(b[13], b[0], [0.43, 4.031, 0.494], 0.094 * reach, -0.058 * slip, 0.167 * slip)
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
    uniforms: { ...w.uniforms, wash: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 wp,n,local;
   void main(){local=position;vec4 v=modelMatrix*vec4(position,1.);wp=v.xyz;n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `uniform sampler2D oil,grain; uniform float wash;varying vec3 wp,n,local;
    void main(){
      vec3 eye=normalize(cameraPosition-wp);
      vec3 N=normalize(n);
      vec2 p=vec2(local.x+.46*local.z,local.y-.26*local.z);
      float coarse=texture2D(oil,p*vec2(.46,.29)).g-.5;
      float streak=texture2D(grain,vec2(p.x*.52+p.y*.171,p.y*.084)).r-.5;
      float f=abs(dot(eye,N));
      float rim=pow(1.-f,2.7);
      float flare=pow(clamp(dot(reflect(-eye,N),normalize(vec3(-.65+.86*wash,.49-.42*wash,.781)))+.053*streak,0.,1.),64.);
      float core=.12+.065*local.y+.46*coarse+.306*streak;
      vec3 c=mix(vec3(.019,.061,.122),vec3(.165,.382,.527),core);
      c+=vec3(.216,.298,.33)*rim+vec3(.91,.765,.416)*flare;
      float glint=smoothstep(.75,1.,rim);
      c+=glint*vec3(.419,.359,.281);
      c+=vec3(.15,.22,.28)*wash*exp(-pow(abs(local.y-5.9+wash*2.05)*3.12,2.));
      float opacity=gl_FrontFacing?.239+.57*rim+.51*flare+.47*coarse+.204*streak:.891;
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
    [r - 0.135, -0.592],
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
  const depth = 0.069 - y
  m.oval([0, depth - 0.066, 0], [r, 0.075, r], 0x1b1111, [], 62)
  const first = m.shapes.length
  portrait(m, [0.443, depth - 0.116, 0.263], 4, [-1.12, -0.48, 0.387], {
    size: 0.199,
    skin: 0x815336,
    wig: 0x2f1a10,
    length: 0.66,
  })
  for (const g of m.shapes.slice(first)) g.deleteAttribute('joints')
  for (let i = 0; i < 17; i++) {
    const [x, , z] = P(i * 2.4, 0.246 + 0.048 * i)
    if (x > 0 && z > 0) continue
    m.oval([x, depth + 0.009, z], [0.069, 0.008, 0.071], i % 3 ? 0x5a371d : 0x956339, [], 14)
  }
  m.place()
  const ripple = new Model(w, u, v, 'Круги в яме')
  for (let k = 0; k < 4; k++) ripple.ring([0, 0, 0], 0.097 + k * 0.097, 0.005, 0xaa7a3a, undefined, 36)
  const waves = ripple.place(1, 0, 0, 0.081)
  waves.position.x -= 0.612
  waves.position.z += 0.17
  return waves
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
  const m = new Model(w, u, v, 'У края ямы · скупость и чревоугодие')
  // The penitent at left is folded forward, his back turned to the pit.
  limb(m, [
    [-2.25, 0.34, -0.25, 0.094],
    [-2.147, 0.539, -0.256, 0.229, 0.306],
    [-2.004, 0.748, -0.247, 0.241, 0.312],
    [-1.801, 0.944, -0.226, 0.191, 0.216],
    [-1.564, 1.091, -0.227, 0.202, 0.229],
    [-1.345, 1.133, -0.221, 0.231, 0.249],
    [-1.226, 1.116, -0.211, 0.183, 0.202],
  ])
  portrait(m, [-2.35, 0.254, -0.24], 4, [0.461, -2.02, -0.26], { size: 0.193, length: 0.57, skin })
  for (const d of [-1, 1]) {
    const z = -0.218 + d * 0.146
    limb(m, [
      [-1.133, 1.149, z, 0.033],
      [-1.182, 1.134, z, 0.136],
      [-1.302, 1.111, z, 0.183],
      [-1.438, 1.012, z, 0.169],
      [-1.61, 0.768, z, 0.145],
      [-1.715, 0.522, z, 0.103],
      [-1.683, 0.388, z, 0.103],
      [-1.624, 0.291, z, 0.081],
      [-1.616, 0.124, z, 0.062],
      [-1.638, 0.012, z, 0.078],
      [-1.746, -0.016, z, 0.074],
      [-1.891, -0.031, z, 0.048],
    ])
    arm(
      m,
      [-2.029, 0.611, -0.234 + d * 0.221],
      [-2.077, 0.244, -0.228 + d * 0.35],
      [-1.788, 0.041, -0.261 + d * 0.333],
      d,
      1.04
    )
  }
  // The other penitent kneels on the uphill side. Keep the hands above
  // the excavated lip, the face below his shoulders.
  limb(m, [
    [1.165, 0.914, 0.038, 0.121],
    [1.427, 1.066, -0.112, 0.256, 0.331],
    [1.594, 1.122, -0.187, 0.258, 0.34],
    [1.882, 1.203, -0.243, 0.216, 0.263],
    [2.104, 1.257, -0.275, 0.199, 0.257],
    [2.344, 1.244, -0.265, 0.244, 0.306],
    [2.474, 1.153, -0.259, 0.129, 0.22],
  ])
  for (const d of [-1, 1]) {
    const z = -0.25 + d * 0.201
    limb(m, [
      [2.33, 1.312, z, 0.113],
      [2.385, 1.207, z, 0.188],
      [2.312, 0.999, z, 0.183],
      [2.137, 0.738, z, 0.143],
      [2.026, 0.518, z, 0.112],
      [2.055, 0.377, z, 0.107],
      [2.241, 0.383, z, 0.095],
      [2.451, 0.416, z, 0.107],
      [2.717, 0.425, z, 0.061],
      [2.85, 0.409, z, 0.073],
      [2.915, 0.379, z + 0.08, 0.055],
      [3.014, 0.362, z + 0.121, 0.031],
    ])
    arm(
      m,
      [1.476, 1.061, -0.106 + d * 0.256],
      [1.695, 0.679, -0.134 + d * 0.391],
      [1.664, 0.376, -0.052 + d * 0.458],
      d,
      1.19
    )
  }
  portrait(m, [1.067, 0.819, 0.124], 3, [0.716, -0.694, 0.216], {
    size: 0.216,
    wig: 0x241911,
    length: 0.61,
    skin,
  })
  m.oval([0.975, 0.581, 0.206], [0.055, 0.04, 0.051], 0x270f0a, [], 17)
  m.curl(
    [
      [0.986, 0.601, 0.201],
      [0.927, 0.533, 0.243],
      [0.89, 0.411, 0.28],
      [0.849, 0.05, 0.32],
      [0.82, -0.608, 0.327],
    ],
    [0.036, 0.036, 0.022, 0.012, 0.009],
    0x582619,
    33,
    9
  )
  // Hooded figure bends over his shoulder, holding his brow.
  const ochre = 0x997344
  limb(
    m,
    [
      [1.62, 0.081, -1.16, 0.26],
      [1.56, 0.298, -1.187, 0.47],
      [1.539, 0.938, -1.065, 0.33],
      [1.477, 1.265, -0.839, 0.315],
      [1.446, 1.511, -0.68, 0.375],
      [1.415, 1.626, -0.635, 0.172],
    ],
    ochre
  )
  for (const d of [-1, 1]) {
    const a = [1.438 + 0.305 * d, 1.519, -0.617],
      b = [d < 0 ? 0.813 : 2.207, 1.273, -0.189],
      c = d < 0 ? [0.884, 1.061, 0.15] : [2.023, 1.395, 0.013]
    arm(m, a, b, c, d, 1.111)
    limb(
      m,
      [
        [...a, 0.133],
        [(a[0] + b[0]) * 0.5, 1.411, -0.451, 0.128],
        [...b, 0.106],
      ],
      ochre
    )
    for (let j = 0; j < 3; j++)
      m.curl(
        [a, [a[0] + 0.14 * d, 1.472 + j * 0.019, -0.347], [b[0] - 0.065 * d, 1.358 + j * 0.017, -0.193]],
        [0.014, 0.022, 0.006],
        0xc9a455,
        11,
        5
      )
  }
  cowl(m, [1.37, 1.729, -0.454], 1, [0.536, -0.428, 0.417], 0.225)
  staticHeads(m)
  for (const [x, z, r] of [
    [-1.95, -0.252, 0.623],
    [1.733, -0.564, 0.737],
    [2.484, -0.278, 0.654],
  ])
    w.block(X(u) + x, Z(v) + z, r)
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
  const ripples = pit(w, u, v)
  const lower = soul(w, u, v, false),
    upper = soul(w, u, v, true)
  const shell = membrane(w, u, v)
  penitents(w, u, v)
  pavilion(w, u, v)
  w.judgement = { lower, upper, shell, ripples, coins: coins(w, u, v), pose: stageAt(0) }
  play(w, w.judgement, shell.position.clone())
}
