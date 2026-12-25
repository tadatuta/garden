import { masonry, ashlar } from './carving.js'
import * as T from 'three'
import { Model, ink, ivory, brown, gold } from './art.js'
import { X, Z, base } from './map.js'
import { person } from './people.js'
import { radial } from '../forms.js'
const coal = 0x141316,
  pitch = 0x0e1012
function blaze(w, u, v, s) {
  const m = new Model(w, u, v, 'Пожар')
  for (let i = 0; i < 32; i++) {
    const x = w.r(-1.8, 1.8),
      z = w.r(-1, 1),
      h = w.r(1.1, 5.94) * (1.18 - 0.24 * Math.abs(x))
    const flame = m.curl(
      [
        [x, 0, z],
        [x + 0.21, h * 0.45, z],
        [x - 0.12, h * 0.81, z - 0.14],
        [x + 0.38, h, z],
      ],
      [0.53, 0.34, 0.181, 0.002],
      i % 5 === 0 ? 0xffda68 : i % 3 ? 0xe14810 : 0xf48c29,
      10,
      6,
      (y) => Math.pow(y / h, 2) * 0.82
    )
    m.luminous(flame)
  }
  const o = m.place(s, 0, 0, base(u, v) + 0.28)
  // The curls also provide coordinates to advect the brush texture upward.
  o.material = w.flames ??= new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: w.uniforms,
    vertexShader: `varying vec3 col,n,wp;varying float rise;attribute float wind;uniform float time;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      p.x+=wind*(.7*sin(time*1.83+p.y)+.3*cos(4.1*time+p.z));
      col=color;wp=p.xyz;n=normal;rise=wind;gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 col,n,wp;varying float rise;uniform float time;uniform sampler2D grain;
    void main(){
      vec2 q=vec2(wp.x+.45*wp.z,wp.y-time*2.61);
      float smoke=texture2D(grain,q*vec2(.26,.086)).b*.67+texture2D(grain,q*.58).b*.33;
      float rim=abs(dot(normalize(n),normalize(cameraPosition-wp)));
      float heat=smoothstep(.19,.71,smoke+.18-.26*rise);
      vec3 c=mix(vec3(.22,.12,.081),col,heat);
      gl_FragColor=vec4(c,(.078+.67*heat)*pow(rim,.52)*(1.-.84*rise));
    }`,
  })

  w.animate.push(
    (t) => (o.scale.y = s * (1 + 0.069 * Math.sin(5.72 * t + u) + 0.041 * Math.sin(9.38 * t + v)))
  )
}
function sparks(w) {
  const g = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 1800; i++) points.push(w.r(38, 74), w.r(0, 1), w.r(-60, -46))
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const fire = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: w.uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time; varying float life; void main(){
 vec3 p=position;
 life=fract(p.y+time*(.052+.02*sin(23.*p.z)));
 p.y=life*19.+2.;p.x+=life*life*6.+sin(2.*time+position.x+life*15.)*.39;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 gl_PointSize=clamp(53./gl_Position.w,1.,4.);
 }`,
      fragmentShader: `varying float life; void main(){gl_FragColor=vec4(1.,.41,.08,(1.-life)*(1.-smoothstep(.14,.46,length(gl_PointCoord-.5))));}`,
    })
  )
  fire.frustumCulled = false
  w.scene.add(fire)
}
function house(w, u, v, tall, castle) {
  const m = new Model(w, u, v, 'Силуэт города')
  const { r } = w,
    h = tall,
    d = r(0.96, 1.86),
    b = castle ? r(1.23, 1.7) : r(0.81, 1.84)
  const stone = r() > 0.36 ? coal : 0x2f201e
  masonry(m, b, d, h, castle)
  if (castle) {
    m.lathe(
      [0, 0, 0],
      [
        [b * 1.16, -0.97],
        [b, 0.37],
        [b * 0.91, h - 0.79],
        [b * 1.07, h - 0.51],
        [b * 1.07, h],
        [0, h],
      ],
      stone,
      18
    )
    m.rod([0, h, 0], [0, h + r(2, 6.3), 0], b * 1.09, 0.02, pitch, 12)
    radial(9, (x, z, a) => m.box([b * x, h + 0.21, b * z], [0.37, 0.51, 0.33], ink, [0, a, 0]))
    m.rod([0, h, 0], [0, h + 6.33, 0], 0.042, 0.018, ink)
    m.oval([0, h + 6.01, 0], [0.132, 0.187, 0.132], gold)
  } else {
    m.box([0, h * 0.5 - 0.59, 0], [2 * b, h + 1.18, 2 * d], stone)
    for (const i of [-1, 1])
      m.box([i * b * 0.534, h + b * 0.521, 0], [1.7 * b, 0.24, 2 * d + 0.51], pitch, [0, 0, -0.83 * i])
    m.box([0, h, 0], [b * 1.39, b * 1.39, d * 1.99], stone, [0, 0, 0.785])
    m.box([-0.7 * b, h + 0.72, 0.51], [0.39, 1.97, 0.37], coal)
  }
  for (let k = 1; k < h - 0.37; k += 1.69)
    radial(castle ? 8 : 6, (x, z, a, j) => {
      if (r() < 0.38) return
      const c = r() < 0.65 ? 0xf3af54 : 0xf96e23
      const loc = castle
        ? [b * x, k, b * z]
        : [((j % 3) - 1) * b * 0.601, k, (j > 2 ? 1 : -1) * (d + 0.012)]
      const yaw = castle ? a : 0
      m.box([loc[0], k - 0.377, loc[2]], [0.398, 0.086, 0.196], 0x543323, [0, yaw, 0])
      for (const j of [-1, 1]) {
        m.box(
          [loc[0] + 0.151 * j * Math.cos(yaw), k, loc[2] - 0.151 * j * Math.sin(yaw)],
          [0.054, 0.722, 0.121],
          0x311f22,
          [0, yaw, 0]
        )
      }
      m.luminous(m.box(loc, [0.21, 0.671, 0.078], c, [0, castle ? a : 0, 0]))
      m.luminous(m.oval([loc[0], k + 0.302, loc[2]], [0.104, 0.236, 0.081], c, [0, castle ? a : 0], 8))
    })
  m.place(1, r(-0.16, 0.16), b)
}
function bridge(w) {
  const m = new Model(w, 1518, 225, 'Мост и ворота')
  for (let j = -1; j <= 1; j++) {
    const x = j * 3.6
    m.box([x, 1.4, 0], [3.63, 0.33, 1.81], coal)
    for (const p of [-1, 1]) {
      ashlar(m, x, p)
      m.box([x + p * 1.67, 0.36, 0], [0.44, 2.76, 1.95], coal)
      m.curl(
        [
          [x - 1.69, -0.25, 0.83 * p],
          [x - 1.31, 0.68, 0.83 * p],
          [x, 1.18, 0.83 * p],
          [x + 1.31, 0.68, 0.83 * p],
          [x + 1.69, -0.25, 0.83 * p],
        ],
        [0.24, 0.28, 0.2, 0.28, 0.24],
        ink
      )
    }
  }
  m.place(1, 0, 0, 0)
  for (let j = -7; j <= 7; j++)
    person(
      w,
      1518 + j * 8.46,
      225 + w.r(-3, 3),
      0.64,
      -1.42,
      j % 4 === 0 ? 'guard' : 'bend',
      j % 3 === 0 ? 5 : 3,
      1.51
    )
  // A red sail in the reflection of the blaze.
  const b = new Model(w, 1634, 222, 'Красный парус')
  b.curl(
    [
      [-2, 0.6, 0],
      [-1, 0.161, 0],
      [0.87, 0.17, 0],
      [1.78, 0.47, 0],
    ],
    [0.041, 0.326, 0.381, 0.041],
    ink
  )
  b.rod([0, 0, 0], [0.76, 3.48, 0], 0.053, 0.019, brown)
  for (let j = 0; j < 14; j++) {
    const a = j / 14
    b.curl(
      [
        [0.13 + 0.62 * a, 0.61 + 2.79 * a, 0],
        [-0.72 + a, 0.539 + 2.41 * a, 0.34],
        [-1.39 + a, 0.69 + 2.38 * a, 0.11],
      ],
      [0.116, 0.15, 0.107],
      j % 3 ? 0xa53e21 : 0x8e311d,
      9,
      6
    )
  }
  b.place(1, -0.34, 0, 0)
}
export function city(w) {
  const { r } = w
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 13; i++) {
      const u = 1387 + i * 33 + r(-8, 8),
        v = 79 + j * 51 + r(-10, 10)
      if (j > 0 && Math.abs(1585 - u) < 42) continue
      const castle = i % 4 === 1 && j < 2
      house(w, u, v, castle ? r(7, 16) : r(3, 9) - j, castle)
      if (i % 2 === 0) blaze(w, u + 8, v + 11, r(0.65, 1.84))
    }
  bridge(w)
  for (let i = 0; i < 26; i++) {
    const u = r(1396, 1793),
      v = r(259, 358)
    if (Math.abs(u - 1580) < 36) continue
    person(w, u, v, r(0.69, 1.22), r(-2, 2), ['guard', 'guard', 'bend', 'kneel'][i % 4], i % 3 ? 5 : 1)
  }
  for (const u of [1400, 1696, 1768]) blaze(w, u, 302, 0.59)
  w.after.push(() => sparks(w))
}
