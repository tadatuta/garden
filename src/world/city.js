import { accents } from './chorus.js'
import { glimmer } from './procession/glimmer.js'
import { cinder } from './procession/cinder.js'
import { pall } from './procession/pall.js'
import { grey } from './procession/grey.js'
import { vanguard } from './procession/vanguard.js'
import { westBank } from './procession/westBank.js'
import { fugitives } from './embers/index.js'
import { costume, penitent } from './costume.js'
import { procession } from './procession/index.js'
import { pennon } from './procession/pennon.js'
import { sideLight } from './procession/p66.js'
import { pikeman } from './procession/p61.js'
import { ashFace } from './procession/p62.js'
import { pilgrim } from './procession/p63.js'
import { glassblower } from './procession/p64.js'
import { brim } from './procession/p67.js'
import { charcoal } from './procession/p68.js'
import { masonry, ashlar } from './carving.js'
import * as T from 'three'
import { Model, ink, ivory, brown, gold } from './art.js'
import { X, Z, base } from './map.js'
import { person } from './people.js'
import { pulse } from './rig.js'
import { terrainY } from './grove.js'
import { radial } from '../forms.js'
const coal = 0x141316,
  pitch = 0x0e1012
function blaze(w, u, v, s) {
  const m = new Model(w, u, v, 'Пожар')
  const floor = base(u, v)
  for (let i = 0; i < 32; i++) {
    const x = w.r(-1.8, 1.8),
      z = w.r(-1, 1),
      h = w.r(1.1, 5.94) * (1.18 - 0.24 * Math.abs(x))
    const flame = m.curl(
      [
        [x, -0.32, z],
        [x, h * 0.105, z],
        [x + 0.21, h * 0.45, z],
        [x - 0.12, h * 0.81, z - 0.14],
        [x + 0.38, h, z],
      ],
      [0.29, 0.39, 0.186, 0.089, 0.002],
      i % 5 === 0 ? 0xffda68 : i % 3 ? 0xe14810 : 0xf48c29,
      15,
      8,
      (y) => Math.min(1, Math.max(0, y / h))
    )
    // Seat the base of each tongue on the same triangle as the bank.
    // Art.x carries the rise above the fuel, so only that part flickers.
    m.luminous(flame)
    const { position, art } = flame.attributes
    for (let j = 0; j < position.count; j++) {
      const wx = X(u) + s * position.getX(j),
        wz = Z(v) + s * position.getZ(j)
      const y = position.getY(j)
      const offset = (terrainY(w.ground, wx, wz) - floor) / s
      art.setX(j, Math.max(0, y))
      position.setY(j, y + offset)
    }
  }
  const o = m.place(s, 0, 0, floor)
  // The curls also provide coordinates to advect the brush texture upward.
  o.material = w.flames ??= new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: w.uniforms,
    vertexShader: `varying vec3 col,n,wp; varying float rise;
    attribute float wind; attribute vec3 art; uniform float time;
    void main(){
      vec3 local=position;
      local.y+=art.x*(.078*sin(time*5.21+modelMatrix[3].x)+.048*cos(time*9.8+position.x));
      vec4 p=modelMatrix*vec4(local,1.);
      p.x+=wind*(.34*sin(time*1.83+p.y)+.253*cos(4.1*time+p.z)+.6*wind);
      col=color;wp=p.xyz;n=normal;rise=wind;gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 col,n,wp; varying float rise;
    uniform float time; uniform sampler2D grain,oil;
    void main(){
      vec2 q=vec2(wp.x+.45*wp.z,wp.y-time*1.95);
      vec2 eddy=texture2D(grain,q*vec2(.21,.089)).gb-.5;
      float brush=texture2D(oil,q*vec2(.213,.084)+eddy*.136).g-.5;
      float smoke=texture2D(grain,q*vec2(.49,.136)+eddy*.36).b + .38*eddy.y+.44*brush;
      float rim=abs(dot(normalize(n),normalize(cameraPosition-wp)));
      float heat=smoothstep(.35,.73,smoke+.12-.33*rise);
      vec3 c=mix(vec3(.16,.094,.054),col*vec3(.81,.64,.46),heat);
      c=mix(c,vec3(.987,.803,.436),smoothstep(.81,.989,heat)*(.6+.4*brush));
      float fade=(1.-smoothstep(.13,.89,rise))*smoothstep(.0,.085,rise);
      gl_FragColor=vec4(c,(.047+.42*heat)*rim*fade);
    }`,
  })
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 1.7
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
// A strained breath passes along three stooped figures in the column.
const bridgePeriod = 21.8
const bridgeStudies = [
  (t) => {
    const forward = pulse(t, 17.79, 18.14, 18.56, 19.35)
    const release = pulse(t, 18.32, 18.64, 18.92, 19.77)
    return {
      fix: 0.31 * pulse(t, 17.58, 18.14, 18.56, 19.35),
      pitch: -0.064 * forward,
      brow: 0.14 * forward,
      smile: -0.1 * forward,
      breath: 0.18 * forward - 0.19 * release,
    }
  },
  (t) => {
    const listen = pulse(t, 16.94, 17.28, 17.83, 18.61)
    const inhale = pulse(t, 17.54, 17.87, 18.06, 18.55)
    return {
      fix: 0.32 * pulse(t, 16.76, 17.28, 17.83, 18.61),
      yaw: 0.104 * listen,
      tilt: -0.036 * listen,
      brow: 0.18 * listen,
      smile: -0.12 * listen,
      breath: 0.25 * inhale - 0.1 * listen,
    }
  },
  (t) => {
    const brace = pulse(t, 16.15, 16.69, 17.12, 18.06)
    const inhale = pulse(t, 16.24, 16.62, 16.77, 17.16)
    return {
      fix: 0.35 * brace,
      squint: 0.15 * brace,
      pitch: 0.089 * brace,
      brow: -0.2 * brace,
      smile: -0.24 * brace,
      breath: 0.3 * inhale - 0.22 * brace,
    }
  },
]

// Preserve the original random draws and actor IDs. The rear row
// follows the far edge of the deck behind the mounted groups.
const rearRow = [
  -3.62, -4.92, -3.92, -4.92, -5.14, -3.84, -4.63, -3.82, -4.86, -3.69, -4.75, -4.21, -5.02, -3.88, -4.78,
]
// In the panel the shaft rises directly behind the ochre head. Move
// the two pairs as a unit, keeping the original voices and pose seeds.
const filePosition = [0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 9, 10, 13, 14]
export function bridge(w) {
  const m = new Model(w, 1518, 225, 'Мост и ворота')
  ashlar(m)
  m.place(1, 0, 0, 0)
  // Even the crown of the low opening is below standing eye height.
  for (let i = -8; i <= 8; i++) w.block(X(1518) + 0.602 * i, Z(225), 1.05)
  const rank = []
  for (let j = -7; j <= 7; j++) {
    w.r(-3, 3)
    const place = filePosition[j + 7]
    const fugitive = person(
      w,
      1518 + (place - 7) * 8.46,
      225 + rearRow[place],
      0.64,
      -1.42,
      j % 4 === 0 ? 'guard' : 'bend',
      j % 3 === 0 ? 5 : 3,
      1.565
    )
    const dress = fugitive.actor.pose === 'guard' ? costume : penitent
    dress(w, fugitive, procession[j + 7], bridgePeriod, 1.61 + (((j + 7) * 7) % 15) * 1.27)
    rank[place] = fugitive
    const react = bridgeStudies[j + 3]
    if (react) {
      fugitive.actor.study = (t) => react(t % bridgePeriod)
      fugitive.actor.focusTarget = rank[place - 1].actor
    }
    if (j === 4) {
      const { cloth, grip } = pennon(w, fugitive)
      w.animate.push(
        accents(w, 'pennonSilk', cloth, bridgePeriod, [9.61], [0, 0, 0]),
        accents(w, 'shaftBrush', grip, bridgePeriod, [15.12], [0, 0, 0])
      )
    }
  }
  // Each gaze follows physical order, even where the cast IDs cross.
  pikeman(w, rank[7], rank[6].actor)
  ashFace(w, rank[8], rank[7].actor)
  sideLight(w, rank[10], rank[9].actor)
  pilgrim(w, rank[11], rank[10].actor)
  glassblower(w, rank[12], rank[11].actor)
  brim(w, rank[13], rank[12].actor)
  charcoal(w, rank[14], rank[13].actor)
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
  const skiff = b.place(1, -0.34, 0, 0)
  w.animate.push((t) => {
    skiff.rotation.x = 0.057 * Math.sin(t * 1.46)
    skiff.rotation.z = 0.032 * Math.sin(t * 1.01 + 2.31)
    skiff.position.y = 0.024 * Math.sin(2.91 * t)
    skiff.position.z = Z(222) + 0.184 * Math.cos(t * 0.46)
  })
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
  westBank(w)
  vanguard(w)
  grey(w)
  pall(w)
  cinder(w)
  glimmer(w)
  fugitives(w)
  for (const u of [1400, 1696, 1768]) blaze(w, u, 302, 0.59)
  w.after.push(() => {
    sparks(w)
    soot(w)
  })
}
// Nested soot columns, graduated from an ochre underpainting to cool
// slate. The mesh closes on itself so it can be seen from the bridge too.
function soot(w) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: w.uniforms,
    vertexShader: `uniform float time; varying float level; varying vec3 wp,N;
   void main(){
    level=position.y;
    vec4 p=modelMatrix*vec4(position,1.);
    p.x+=level*(.94*sin(3.42*level+time*.352+p.z*.218)+level*7.3);
    p.z+=level*1.6*cos(level*5.46+time*.34+p.x*.13);
    wp=p.xyz; N=normalMatrix*normal;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
    fragmentShader: `uniform float time; uniform sampler2D grain,oil;
   varying float level; varying vec3 wp,N;
   void main(){
    vec2 p=vec2(wp.x+.37*wp.z,wp.y-time*1.146);
    vec2 erosion=texture2D(grain,p*.036).gb-.5;
    float band=texture2D(grain,p*.127+erosion*.46-time*.0017).b;
    float brush=texture2D(oil,p*.039).g-.5;
    float coal=band+erosion.y*.761+brush*.365;
    float broken=smoothstep(.156,.682,coal);
    float rim=clamp(abs(normalize(N).z),.0,1.);
    float fade=smoothstep(.0,.173,level)*(1.-smoothstep(.328,1.,level));
    vec3 haze=mix(vec3(.027,.029,.028),vec3(.195,.233,.201),.43*band+.38*level+brush*.21);
    haze+=vec3(.436,.253,.064)*(1.-smoothstep(.046,.45,level))*(1.-broken*.68);
    gl_FragColor=vec4(haze,fade*rim*(.135+.78*broken));
   }`,
  })
  const g = new T.SphereGeometry(1, 26, 22).scale(1, 0.5, 1).translate(0, 0.5, 0)
  for (const [i, [u, v, s]] of [
    [1405, 142, 0.91],
    [1450, 112, 0.792],
    [1518, 97, 1.31],
    [1564, 191, 0.76],
    [1624, 98, 1.03],
    [1667, 177, 1.02],
    [1747, 151, 0.741],
    [1776, 102, 1.31],
  ].entries()) {
    const cloud = new T.Mesh(g, material)
    cloud.name = 'Дым над горящим городом'
    cloud.scale.set(4.7 * s, (i % 3 === 0 ? 26 : 22) * s, 5.8 * s)
    cloud.position.set(X(u), base(u, v) + 1.33, Z(v))
    cloud.frustumCulled = false
    w.scene.add(cloud)
  }
}
