import { vanity } from './abyss/vanity.js'
import { mirror } from './abyss/mirror.js'
import w152 from './abyss/w152.js'
import w153 from './abyss/w153.js'
import w154 from './abyss/w154.js'
import w155 from './abyss/w155.js'
import w156 from './abyss/w156.js'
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
import { hand } from './people.js'
import { assign, bind, attach, blink, drift, pivot, pulse } from './rig.js'
import { stageAt, play, plunges, waterline } from './cycle.js'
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
    uniforms: {
      ...w.uniforms,
      wash: { value: 0 },
      aperture: { value: 0 },
      pressure: { value: 0 },
      crest: { value: 6.24 },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 wp,n,local,rest;
   uniform float aperture, pressure, crest;
   varying float swell;
   void main(){
    local=position;rest=position;
    float band=1.-smoothstep(3.19,4.28,local.y);
    float offset=(local.y-crest)*3.;
    swell=pressure*exp(-offset*offset);
    float radial=length(local.xz);
    local.xz*=1.+aperture*band*.75/max(.36,radial)+.057*swell;
    local.y+=.045*aperture*band*sin(5.*atan(local.z,local.x));
    // Bend the reflection with the pressure front. The chair is on
    // world axes and the membrane is stretched separately on each one.
    vec3 scale=vec3(modelMatrix[0].x,modelMatrix[1].y,modelMatrix[2].z);
    vec3 bent=normal;
    bent.y+=.342*dot(position.xz,normal.xz)*offset*swell;
    n=bent/scale;
    vec4 v=modelMatrix*vec4(local,1.);wp=v.xyz;
    gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `uniform sampler2D oil,grain,varnish; uniform float wash;varying vec3 wp,n,local,rest;
    varying float swell;
    void main(){
      vec3 eye=normalize(cameraPosition-wp);
      // Curved, crossed brush tracks in the unmoving pigment layer.
      // Project along two diagonals so the strokes wrap behind the seat.
      vec2 p=vec2(rest.x+.56*rest.z,rest.y-.19*rest.z);
      vec2 q=vec2(rest.z-.65*rest.x,rest.y+.21*rest.x);
      vec3 base=texture2D(oil,p*vec2(.4,.28)).rgb-.5;
      float coarse=base.g;
      float sweep=p.x+.47*p.y-.124*p.x*p.x;
      float streak=texture2D(grain,vec2(sweep*.69,p.y*.084)).r-.5;
      float tracks=texture2D(varnish,vec2(sweep*1.67,p.y*.098)).g-.47;
      float crosshatch=texture2D(varnish,vec2((q.y-.69*q.x)*.81,q.x*.13)).r-.53;
      float tooth=.79*tracks+.64*crosshatch+.18*coarse;
      vec3 N=normalize(n+.077*base+.026*tooth);
      float f=clamp(abs(dot(eye,N)),0.,1.);
      float rim=pow(1.-f,2.7);
      float flare=pow(clamp(dot(reflect(-eye,N),normalize(vec3(-.65+.86*wash,.49-.42*wash,.781)))+.053*streak,0.,1.),64.);
      float core=.09+.056*local.y+.58*coarse+.34*streak+.64*tooth;
      vec3 c=mix(vec3(.014,.031,.071),vec3(.124,.278,.441),clamp(core,0.,1.));
      float warm=smoothstep(-.15,.84,N.x-.41*N.y);
      c+=vec3(.081,.137,.174)*rim+vec3(.55,.48,.33)*flare;
      float glint=smoothstep(.68,.96,rim)*(1.+tooth);
      c+=glint*mix(vec3(.08,.14,.21),vec3(.79,.57,.35),warm);
      c+=vec3(.15,.22,.28)*swell*(.9+.36*streak);
      float seat=smoothstep(5.81,6.34,rest.y);
      c*=1.-.54*seat;
      float lip=1.-smoothstep(3.19,3.246,rest.y);
      c+=vec3(.23,.21,.17)*lip;
      float opacity=gl_FrontFacing?.24+.51*rim+.47*flare+.38*coarse+.14*streak+.17*lip+.26*tooth:.81;
      gl_FragColor=vec4(c,clamp(opacity+.21*seat,.05,1.));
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
function cowl(m, p, k, angles, size, dye = 0xa48450, role) {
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
  if (role) {
    const ornament = m.shapes.length
    role.ornament(m)
    placeParts(m, ornament, p, angles, [size, size, size])
  }
  const firstFacePart = m.shapes.length
  portrait(m, p, k, angles, {
    size,
    skin: role?.skin ?? 0xd2b37e,
    wig: role?.wig ?? 0x392e21,
    length: role?.length ?? 0.31,
    beard: role?.beard,
  })
  role?.finishFace?.(m, firstFacePart)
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
function pavilion(w, u, v) {
  const reflection = mirror(w, u, v, { limb, skin })
  vanity(w, u, v, reflection)
  const roles = [w152, w153, w154, w155, w156]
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
    const role = roles[i],
      {
        shade,
        glance: [side, up],
        at,
        shock,
      } = role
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
    const hood = new Model(w, u, v, role.name)
    cowl(hood, [x, y, z], role.profile, [0.331, -0.42, tilt], 0.201, shade, role)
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
    face.voice = role.voice
    face.breathPeriod = role.voice[3]
    face.breathAt = role.at
    assign(hood, 0, face.slot)
    const o = hood.place()
    o.material = w.flesh
    attach(
      w,
      o,
      ({ b, id }) => {
        // Eyes lead the head into a common event, then linger as the
        // hood turns back. Clamp small idle motions to the acting window.
        const { t } = w.judgement.pose
        const active = pulse(t, 4, 5.5, 26.5, 28)
        const glance = active * pulse(t, at - 1.48, at - 0.71, at + 0.71, at + 2.16)
        const turn = active * pulse(t, at - 1.17, at - 0.11, at + 1.1, at + 3.2)
        const flinch = shock * pulse(t, at - 0.35, at + 0.08, at + 0.19, at + 1.06)
        const watch = drift(t, id, 7, 4.01) * active
        const splash = t - plunges[4].t - 0.083 * i
        const glanceDown = pulse(splash, -0.197, 0.019, 0.446, 1.233) * (1 - 0.17 * i)
        const nod = pulse(splash, -0.033, 0.304, 0.724, 1.624) * (1 - 0.19 * i)
        pivot(
          b[face.slot],
          b[0],
          [x, y - 0.156, z],
          0.14 * nod + 0.031 * watch - 0.193 * up * turn - 0.095 * flinch,
          -0.12 * nod - 0.056 * watch + 0.228 * side * turn,
          0.025 * nod + 0.026 * active * Math.sin(t + i) + 0.053 * side * flinch,
          0.01 * turn,
          0.011 * flinch,
          0.018 * turn
        )
        expression(
          b,
          face,
          Math.max(active * blink(t, id), flinch * 0.67, 0.21 * glanceDown),
          -0.45 + 0.13 * watch + 0.54 * glance * side,
          -0.45 + 0.62 * glance * up - 0.43 * glanceDown,
          0.19 * watch + 0.21 * turn - 0.58 * flinch,
          -0.47 + 0.12 * turn,
          0.058 + role.lip * (0.48 * turn + 0.5 * flinch)
        )
      },
      { face, u, v }
    )
  }
  staticHeads(m)
  // The robes of the five heads reach the floor, across the rear aisle.
  for (const [x, z] of [
    [2.68, -1.59],
    [3.31, -1.12],
    [3.79, -0.67],
  ])
    w.block(X(u) + x, Z(v) + z, 0.602)
  for (const d of [-1, 1])
    for (const [x, z] of [
      [2.681, -2.461],
      [3.953, -1.87],
      [4.94, -1.287],
      [5.26, -0.339],
    ])
      w.block(X(u) + x * d, Z(v) + z, 0.78)
  return reflection.parent
}

export function judgement(w, u, v) {
  pit(w, u, v)
  const lower = soul(w, u, v, false),
    upper = soul(w, u, v, true)
  const shell = membrane(w, u, v)
  const cast = penitents(w, u, v)
  const flow = pitFlow(w, shell.position, cast.face)
  const mirrorMount = pavilion(w, u, v)
  w.judgement = {
    mirrorMount,
    lower,
    upper,
    shell,
    flow,
    ...cast,
    coins: coins(w, u, v),
    pose: stageAt(0),
  }
  play(w, w.judgement, shell.position.clone())
}
