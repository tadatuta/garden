import { loft } from './embers/loft.js'
import { loftFigures, rafters } from './embers/rafters.js'
import { burntQuays, smokeLight } from './skyline.js'
import { sceneRandom } from './identity.js'
import { fireField, firelight } from './firelight.js'
import { sentinel } from './procession/p57.js'
import { hauler } from './procession/p54.js'
import { roper } from './procession/p55.js'
import { fuller } from './procession/p56.js'
import { courier } from './procession/p58.js'
import { dyer } from './procession/p59.js'
import { founder } from './procession/p60.js'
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
import { harbourBoat, quayGable } from './harbour.js'
import { Model, ink, gold } from './art.js'
import { X, Z, base } from './map.js'
import { person } from './people.js'
import { terrainY } from './grove.js'
import { radial } from '../forms.js'
const coal = 0x141316,
  pitch = 0x0e1012
function blaze(w, hearths, u, v, s, deck) {
  const draw = deck == null ? w.r : sceneRandom('city/roof/' + u)
  const m = new Model(w, u, v, 'Пожар')
  const floor = deck ?? base(u, v)
  hearths.push({ x: X(u), y: deck ?? terrainY(w.ground, X(u), Z(v)), z: Z(v), size: s })
  for (let i = 0; i < 32; i++) {
    const x = draw(-1.8, 1.8),
      z = draw(-1, 1),
      h = draw(1.1, 5.94) * (1.18 - 0.24 * Math.abs(x))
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
      const offset = deck == null ? (terrainY(w.ground, wx, wz) - floor) / s : 0
      art.setXY(j, Math.max(0, y), i * 2.39996)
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
    vertexShader: `varying vec3 col,wp,radial; varying float rise,above;
    attribute float wind; attribute vec3 art; uniform float time;
    void main(){
      // An ascending disturbance first narrows, then bends the tip.
      // Every tongue has its own phase and the root stays on the bank.
      float t=time*(3.7+.71*sin(art.y))-1.84*art.x+art.y;
      float gust=sin(t)+.42*sin(2.21*t+.48*art.x);
      vec3 local=position;
      local.y+=art.x*(.104*gust+.071*sin(3.42*time+modelMatrix[3].x*.93));
      local.xz+=wind*vec2(.41*gust+.64*wind,.24*cos(.83*t));
      vec4 p=modelMatrix*vec4(local,1.);
      col=color;wp=p.xyz;rise=wind;
      radial=mat3(modelMatrix)*normal;
      above=art.x;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader:
      firelight +
      `
    varying vec3 col,wp,radial; varying float rise,above;
    uniform float time; uniform sampler2D grain,oil;
    void main(){
      // Interpolate the signed radius before taking the absolute value.
      // Otherwise opposite edges of a four-sided mobile tongue can both
      // be bright and leave a solid triangular cutout against the bank.
      float edge=abs(dot(normalize(radial),normalize(cameraPosition-wp)));
      vec2 q=vec2(wp.x+.39*wp.z,wp.y-time*2.06);
      vec2 eddy=texture2D(grain,q*vec2(.15,.071)+wp.z*.043).gb-.5;
      vec2 curl=vec2(wp.z-.42*wp.x,wp.y-time*2.75)*vec2(.27,.081);
      float roll=texture2D(grain,curl+.23*eddy).b-.5;
      float stroke=texture2D(oil,q*vec2(.213,.084)+eddy*.19).g-.5;
      float braid=texture2D(grain,q*vec2(.28,.095)+eddy*.31+.14*roll).b;
      float fibre=texture2D(grain,q*vec2(.091,.183)+.15*eddy).g-.5;
      float fuel=braid+.64*roll+.38*eddy.y+.41*stroke+.16*edge+.46*fibre;
      float heat=smoothstep(.21,.85,fuel+.24-.68*rise);
      float root=smoothstep(.0,.31,above+.083*roll);
      float core=smoothstep(.56,.95,fuel+.22-.91*rise)*root;
      vec3 copper=mix(vec3(.52,.093,.022),col*vec3(.99,.72,.49),.66);
      vec3 c=mix(copper,vec3(1.,.51,.119),heat);
      c=mix(c,vec3(1.,.919,.597),core*core)*flicker(wp.xz,time);
      float veil=smoothstep(.0,.115,rise)*(.35+.65*root)*(1.-smoothstep(.36,.99,rise));
      veil*=smoothstep(.082,.58,fuel-.38*rise)*smoothstep(.16,.92,edge);
      gl_FragColor=vec4(c,veil*(.096+.44*heat));
    }`,
  })
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 1.7
}
function sparks(w, hearths) {
  const g = new T.BufferGeometry(),
    points = [],
    seeds = []
  // Keep the original draw count in the scene's random stream. Lift
  // each cinder from the same bed of coals that lights the buildings.
  for (let i = 0; i < 1800; i++) {
    const p = hearths[i % hearths.length]
    points.push(p.x, p.y, p.z)
    seeds.push(w.r(-1, 1), w.r(0, 1), w.r(-1, 1), p.size)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  const fire = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: w.uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time; attribute vec4 seed;
    varying vec3 mark;
    void main(){
      float life=fract(seed.y+time*(.087+.046*seed.z));
      float turn=seed.y*44.+life*(4.+3.*seed.z)+.56*time;
      vec3 p=position;
      float h=life*(1.47-.47*life);
      p.y+=seed.w*(.41+h*(9.+6.*seed.x));
      p.xz+=seed.w*(seed.xz*(1.36+1.7*life)+vec2(cos(turn),sin(turn))*(.18+.76*life));
      p.x+=.019*(p.y-position.y)*(p.y-position.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      float shine=.61+.39*cos(3.*turn+time*4.);
      gl_PointSize=clamp((45.+34.*seed.z+28.*shine)/max(.1,gl_Position.w),1.28,8.);
      mark=vec3(life,shine,.54*cos(turn));
    }`,
      fragmentShader: `varying vec3 mark;
    void main(){
      vec2 p=gl_PointCoord-.5;
      p.x=(p.x-p.y*mark.z)*1.6;
      float speck=1.-smoothstep(.05,.48,length(p));
      float fade=smoothstep(.0,.09,mark.x)*(1.-smoothstep(.14,1.,mark.x));
      vec3 c=mix(vec3(1.,.29,.045),vec3(1.,.868,.409),mark.y*(1.-mark.x));
      gl_FragColor=vec4(c,speck*fade*(.23+.76*mark.y));
    }`,
    })
  )
  fire.frustumCulled = false
  fire.name = 'Искры над пожарами'
  w.scene.add(fire)
}
function house(w, u, v, tall, castle, quay, bridgehead, ceiling) {
  const m = new Model(w, quay ? loft.u : u, quay ? loft.v : v, quay ? 'Круглое окно' : 'Силуэт города')
  const { r } = w,
    // Preserve the draws for the rest of the street. The landing must
    // stay in the same world position in both levels of detail.
    depth = r(0.96, 1.86),
    width = castle ? r(1.23, 1.7) : r(0.81, 1.84),
    h = quay ? loft.h : Math.min(tall, ceiling),
    d = quay ? loft.d : depth,
    b = quay ? loft.b : width
  const stone = r() > 0.36 ? coal : 0x2f201e
  // Sample every old bay even when the ruin has lost the entire storey.
  // The next draw fixes the position of the neighbouring house.
  const spire = castle ? r(2, 6.3) : 0
  if (!bridgehead && !quay) masonry(m, b, d, h, castle)
  if (!bridgehead && castle) {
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
    m.rod([0, h, 0], [0, h + spire, 0], b * 1.09, 0.02, pitch, 12)
    radial(9, (x, z, a) => m.box([b * x, h + 0.21, b * z], [0.37, 0.51, 0.33], ink, [0, a, 0]))
    m.rod([0, h, 0], [0, h + 6.33, 0], 0.042, 0.018, ink)
    m.oval([0, h + 6.01, 0], [0.132, 0.187, 0.132], gold)
  } else if (!bridgehead) {
    m.box([0, h * 0.5 - 0.59, 0], [2 * b, h + 1.18, 2 * d], stone)
    if (quay) quayGable(m, b, d, h)
    else {
      for (const i of [-1, 1])
        m.box([i * b * 0.534, h + b * 0.521, 0], [1.7 * b, 0.24, 2 * d + 0.51], pitch, [0, 0, -0.83 * i])
      m.box([0, h, 0], [b * 1.39, b * 1.39, d * 1.99], stone, [0, 0, 0.785])
      m.box([-0.7 * b, h + 0.72, 0.51], [0.39, 1.97, 0.37], coal)
    }
  }
  for (let k = 1; k < tall - 0.37; k += 1.69)
    radial(castle ? 8 : 6, (x, z, a, j) => {
      if (r() < 0.38) return
      const c = r() < 0.65 ? 0xf3af54 : 0xf96e23
      if (bridgehead || k >= h - 0.37) return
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
      // Most façades read as silhouettes against the burning roofs.
      // Use the bay index so downstream actors keep their pose seeds.
      if (Math.sin(1.27 * u + 4.34 * j + 0.94 * k) < 0.52) {
        m.box(loc, [0.26, 0.69, 0.072], 0x080909, [0, yaw, 0])
        m.oval([loc[0], k + 0.302, loc[2]], [0.13, 0.23, 0.061], 0x080909, [0, yaw, 0], 8)
        return
      }
      m.luminous(m.box(loc, [0.21, 0.671, 0.078], c, [0, castle ? a : 0, 0]))
      m.luminous(m.oval([loc[0], k + 0.302, loc[2]], [0.104, 0.236, 0.081], c, [0, castle ? a : 0], 8))
    })
  const yaw = r(-0.16, 0.16)
  if (!bridgehead) return m.place(1, quay ? loft.yaw : yaw, b)
}
// Breaths, hardware and glances run on the same clock throughout the column.
const bridgePeriod = 21.8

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
    // Pick the base anatomy from the portrait, not the colour of the
    // hair or the position along the deck. The pennant interrupts the file.
    const portrait = procession[j + 7]
    const fugitive = person(
      w,
      1518 + (place - 7) * 8.46,
      225 + rearRow[place],
      0.64,
      -1.42,
      j % 4 === 0 ? 'guard' : 'bend',
      j % 3 === 0 ? 5 : 3,
      1.565,
      0,
      0,
      portrait.feminine
    )
    const dress = fugitive.actor.pose === 'guard' ? costume : penitent
    dress(w, fugitive, portrait, bridgePeriod, 1.61 + (((j + 7) * 7) % 15) * 1.27)
    rank[place] = fugitive
    if (j === 4) {
      const { cloth, grip } = pennon(w, fugitive)
      w.animate.push(
        accents(w, 'pennonSilk', cloth, bridgePeriod, [9.61], [0, 0, 0]),
        accents(w, 'shaftBrush', grip, bridgePeriod, [15.12], [0, 0, 0])
      )
    }
  }
  // The first mesh for each pose can be a member of this procession.
  // Keep its original geometry for later sitters before fitting individual
  // hands, pikes and hair. Cloning without children leaves the clasp here.
  for (const [key, template] of w.poses) {
    if (rank.includes(template)) w.poses.set(key, template.clone(false))
  }
  // Each gaze follows physical order, even where the cast IDs cross.
  sentinel(w, rank[3], rank[2].actor)
  hauler(w, rank[0], rank[1].actor)
  roper(w, rank[1], rank[0].actor)
  fuller(w, rank[2], rank[1].actor)
  courier(w, rank[4], rank[3].actor)
  dyer(w, rank[5], rank[4].actor)
  founder(w, rank[6], rank[5].actor)
  pikeman(w, rank[7], rank[6].actor)
  ashFace(w, rank[8], rank[7].actor)
  sideLight(w, rank[10], rank[9].actor)
  pilgrim(w, rank[11], rank[10].actor)
  glassblower(w, rank[12], rank[11].actor)
  brim(w, rank[13], rank[12].actor)
  charcoal(w, rank[14], rank[13].actor)
  harbourBoat(w)
}
export function city(w) {
  let gable
  const hearths = []
  const { r } = w
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 13; i++) {
      const u = 1387 + i * 33 + r(-8, 8),
        v = 79 + j * 51 + r(-10, 10)
      if (j > 0 && Math.abs(1585 - u) < 42) continue
      const castle = i % 4 === 1 && j < 2
      const quay = j === 2 && (i === 2 || i === 4)
      const height = castle ? r(7, 16) : r(3, 9) - j
      const bridgehead = (j === 1 && [1, 3, 9, 11].includes(i)) || (j === 2 && (i === 3 || i === 4))
      const ceiling = j === 1 && (i === 2 || i === 10) ? 4.3 : j === 0 ? (i === 1 ? 5 : 6) : Infinity
      const houseMesh = house(w, u, v, height, castle, quay, bridgehead, ceiling)
      if (quay && houseMesh) gable = houseMesh
      // Keep the hearths behind the gable and the low crossing, away from the sail.
      if (i % 2 === 0) {
        // The flames below the tightrope show through the gap. Leave
        // enough depth for the longest tongue to pass behind the walker.
        const fireV = bridgehead ? 150 : v + (quay ? -10 : 11)
        blaze(w, hearths, u + 8, fireV, r(0.65, 1.84))
      }
    }
  bridge(w)
  westBank(w)
  vanguard(w)
  grey(w)
  pall(w)
  cinder(w)
  glimmer(w)
  fugitives(w)
  for (const u of [1400, 1696, 1768]) blaze(w, hearths, u, 302, 0.59)
  burntQuays(w, (...args) => blaze(w, hearths, ...args))
  rafters(w)
  loftFigures(w, gable)
  w.uniforms.hearthMap.value = fireField(hearths)
  w.after.push(() => {
    sparks(w, hearths)
    soot(w)
    smokeLight(w)
  })
}
// Nested soot columns, graduated from an ochre underpainting to cool
// slate. The mesh closes on itself so it can be seen from the bridge too.
function soot(w) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: w.uniforms,
    vertexShader: `uniform float time; varying float level,rim; varying vec3 wp;
    void main(){
      level=position.y;
      vec4 p=modelMatrix*vec4(position,1.);
      float t=p.y*.69-time*.83+modelMatrix[3].x;
      p.xz+=position.xz*level*(.96*sin(t)+.53*cos(p.z*.86+1.3*t));
      p.x+=level*(.94*sin(3.42*level+time*.352+p.z*.218)+level*7.3);
      p.z+=level*1.6*cos(level*5.46+time*.34+p.x*.13);
      wp=p.xyz;
      vec4 eye=viewMatrix*p;
      rim=abs(dot(normalize(normalMatrix*normal),normalize(eye.xyz)));
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:
      firelight +
      `
    uniform float time; uniform sampler2D grain,oil;
    varying float level,rim; varying vec3 wp;
    void main(){
      // Roll cool edges up and out into the sky. Two oblique sections
      // through the same column retain relief seen from either shore.
      vec3 p=wp-vec3(.31,1.16,.052)*time;
      vec2 flow=vec2(p.x+.37*p.z,p.y);
      vec2 fold=texture2D(grain,flow*.034).gb-.5;
      vec2 turned=vec2(p.z-.46*p.x,p.y+.14*p.x);
      float roll=texture2D(grain,turned*.049+fold*.23).b-.5;
      float band=texture2D(grain,flow*.106+fold*.39+roll*.14).b;
      float brush=texture2D(oil,flow*vec2(.085,.063)+fold*.12).g-.5;
      float coal=band+fold.y*.65+roll+.33*brush;
      float broken=smoothstep(.16,.72,coal);
      float fade=smoothstep(.0,.13,level)*(1.-smoothstep(.42,1.,level+.21*(coal-.5)));
      float curl=smoothstep(.19,.53,coal)*(1.-smoothstep(.53,.74,coal));
      vec3 haze=mix(vec3(.031,.036,.034),vec3(.26,.312,.291),
                    clamp(.34*band+.33*level+.22*brush+.49*curl*(1.-rim),0.,1.));
      float under=(1.-smoothstep(.026,.48,level))*(1.-broken*.68);
      haze+=vec3(.48,.27,.083)*under*flicker(wp.xz,time);
      gl_FragColor=vec4(haze,fade*smoothstep(.0,.76,rim)*(.11+.79*broken));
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
