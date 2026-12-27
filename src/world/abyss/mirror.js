import * as T from 'three'
import { clamp, color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { fitPads } from '../footing.js'
import { X, Z } from '../map.js'
import { assign, palette, vertexRig } from '../rig.js'
import { portrait } from '../portrait.js'
import { rings } from '../sculpt.js'

function hide(x, y, z) {
  const grain = fb(13 * x - 4 * y, 17 * z + y)
  const moss = clamp(0.56 + 0.27 * y + 0.16 * Math.sin(6 * x + 2 * z) + 0.19 * grain)
  return color(0x38300f)
    .lerp(color(0x959227), moss)
    .multiplyScalar(0.92 + 0.11 * grain)
}

// Splay the hocks on opposite sides of the seated woman. The forward
// spur of each foot divides into three twigs, each with a smaller barb.
function leg(m, limb, side) {
  const z = (span) => 1.21 + side * span
  const front = side > 0
  const x = front ? -4.57 : -4.44
  const spread = front ? 1.38 : 1.2
  limb(
    m,
    [
      [-4.44, 1.53, z(0.17), 0.055],
      [-4.46, 1.39, z(0.33), 0.237, 0.254],
      [-4.56, 1.14, z(0.51), 0.234, 0.212],
      [x - 0.15, 0.84, z(0.71), 0.182, 0.177],
      [x - 0.18, 0.51, z(0.89), 0.147, 0.163],
      [x - 0.16, 0.296, z(1), 0.168, 0.157],
      [x - 0.114, 0.178, z(1.061), 0.149, 0.14],
      [x + 0.024, 0.137, z(spread - 0.077), 0.114, 0.153],
      [-4.211, 0.103, z(spread), 0.1, 0.13],
      [-4.027, 0.081, z(spread), 0.078, 0.145],
      [-3.918, 0.067, z(spread), 0.045, 0.108],
      [-3.877, 0.059, z(spread), 0.002],
    ],
    hide
  )
  const horn = (x, y, z) => hide(x, y, z).lerp(color(0x25170e), clamp((x + 4.1) * 1.33))
  for (const i of [-1, 0, 1]) {
    const point = (x, y, fan, bend = 0) => [x, y, z(spread + i * fan + bend)]
    const end = (front ? -2.37 : -2.71) - 0.18 * Math.abs(i) + i * 0.076
    const joint = point(-3.355, 0.043, 0.216, 0.061)
    m.curl(
      [
        point(-4.124, 0.105, 0.069),
        point(-3.929, 0.068, 0.103),
        point(-3.669, 0.044, 0.174),
        joint,
        point(-3.069, 0.026, 0.283, 0.052),
        point(end - 0.08, 0.036, 0.327, 0.114),
        point(end, 0.081, 0.352, 0.116),
      ],
      [0.042, 0.054, 0.042, 0.031, 0.023, 0.013, 0.001],
      horn,
      28,
      9
    )
    m.curl(
      [
        joint,
        point(-3.23, 0.073, 0.234, 0.136),
        point(-3.021, 0.046, 0.264, 0.204),
        point(-2.946, 0.02, 0.266, 0.261),
      ],
      [0.026, 0.018, 0.012, 0.001],
      horn,
      13,
      7
    )
  }
}

// The mirror and its socket share an axis. A section runs from the
// round back through the rolled brass moulding to the recessed inner lip.
function socket(m) {
  const section = [
    [0.001, -1.02],
    [0.164, -1],
    [0.32, -0.923],
    [0.432, -0.811],
    [0.518, -0.633],
    [0.545, -0.476],
    [0.531, -0.286],
    [0.485, -0.142],
    [0.448, -0.089],
    [0.457, -0.089],
    [0.469, -0.075],
    [0.47, -0.052],
    [0.462, -0.041],
    [0.449, -0.034],
    [0.451, -0.007],
    [0.464, 0.005],
    [0.469, 0.033],
    [0.462, 0.059],
    [0.443, 0.071],
    [0.431, 0.065],
    [0.427, 0.057],
    [0.416, 0.071],
    [0.408, 0.076],
    [0.394, 0.067],
    [0.388, 0.05],
    [0.388, 0.01],
  ]
  rings(
    m,
    section.length,
    80,
    (j, a) => {
      const [r, depth] = section[j]
      const radius = j < 8 ? r * (1 + 0.019 * Math.cos(7 * a + depth * 4)) : r
      return [radius * Math.cos(a), radius * Math.sin(a), depth]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / 80)
      if (row <= 8) return hide(x, y + 1.34, z).multiplyScalar(1 + 0.38 * y)
      const sheen = clamp(0.35 + 0.43 * Math.cos(4 * x + 7 * y) + 0.21 * fb(x * 27, y * 18))
      const edge = [11, 17, 18, 22].includes(row)
      return color(0x5e3519)
        .lerp(color(0xffce6d), sheen)
        .multiplyScalar(edge ? 1.5 : row === 20 || row > 23 ? 0.43 : 1)
    }
  )
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    m.oval(
      [0.452 * Math.cos(a), 0.452 * Math.sin(a), 0.062],
      [0.012, 0.012, 0.009],
      i % 3 ? 0xac773a : 0xf6c070,
      [],
      7
    )
  }
}

// Project the same portrait as the sitter onto the bowed glass. Compress
// depth to retain the order of eyelids, curls and lips. The reflected
// image shifts with the eye while the glint sweeps across both surfaces.
function glass(w, u, v, skin) {
  const m = new Model(w, u, v, 'Отражение в бронзе')
  portrait(m, [0, -0.064, 0], 2, [0.145, 0.098, -0.142], {
    size: 0.165,
    skin: 0xefd0ac,
    wig: 0x573322,
    length: 2.71,
  })
  m.oval([0.017, -0.317, -0.064], [0.226, 0.095, 0.072], skin, [], 22)
  m.oval([0, -0.234, -0.047], [0.064, 0.119, 0.057], 0xbd8e64, [], 16)
  // Keep the mask separate from the wind attribute used by the shadow pass.
  for (const shape of m.shapes) {
    const mask = new T.BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3)
    mask.array.fill(1)
    shape.setAttribute('art', mask)
  }
  rings(
    m,
    22,
    80,
    (j, a) => {
      const r = 0.402 * (1 - j / 21)
      return [r * Math.cos(a), r * Math.sin(a), 0.223 - r * r]
    },
    0
  )
  // The bronze stays rigid. Reuse the sitter's expression in the
  // miniature portrait, including the mirrored left and right irises.
  assign(m, 0, 0)
  const o = m.place()
  const bones = palette(13)
  const face = m.faces[0]
  o.bindReflection = (source) => {
    const scale = face.h / source.h
    const intoGlass = face.frame
      .clone()
      .scale(new T.Vector3(-scale, scale, scale))
      .multiply(source.inverse)
    const fromGlass = intoGlass.clone().invert()
    return (pose) => {
      for (let i = 0; i < 10; i++) {
        const other = i === 2 ? 3 : i === 3 ? 2 : i
        bones[face.slot + i].multiplyMatrices(intoGlass, pose[source.slot + other]).multiply(fromGlass)
      }
    }
  }
  o.material = new T.ShaderMaterial({
    // Only the painted likeness animates. Keep the bronze's contact
    // shadow on the rigid pass, independent of the cast's bone palette.
    defines: { JOINT_COUNT: bones.length },
    uniforms: { oil: w.uniforms.oil, grain: w.uniforms.grain, bones: { value: bones } },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      #define ARTICULATED 1
      ${vertexRig}
      attribute vec3 art;
      varying vec3 p, eye, likeness;
      varying float face;
      void main(){
        face=art.x;
        eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
        p=position;
        if(face>.5){
          p=(deformation()*vec4(position,1.)).xyz;
          p.xy+=vec2(.065,-.026)+normalize(eye).xy*.112;
          p.z=.245-dot(p.xy,p.xy)+p.z*.078;
        }
        likeness=color*(.53+.34*max(0.,dot(normal,normalize(vec3(-.53,.72,.58)))));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 p, eye, likeness;
      varying float face;
      uniform sampler2D oil,grain;
      void main(){
        float r=length(p.xy);
        if(face>.5 && r>.388)discard;
        vec3 strokes=texture2D(oil,p.xy*.81).rgb-.5;
        vec3 n=normalize(vec3(2.*p.xy,1.)+.052*strokes);
        vec3 v=normalize(eye-p);
        vec3 ray=reflect(-v,n);
        float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
        float light=max(0.,dot(ray,normalize(vec3(-.16,.74,.68))));
        vec3 c=mix(vec3(.118,.052,.024),vec3(.067,.098,.119),smoothstep(-.26,.36,ray.y));
        c+=vec3(.36,.27,.14)*pow(light,7.);
        c=mix(c,likeness*vec3(.89,.71,.62),face*(1.-smoothstep(.291,.39,r))*.93);
        c+=vec3(1.,.91,.7)*(pow(light,139.)+.46*rim);
        c+=.1*strokes+.036*(texture2D(grain,p.xy).g-.5);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  return o
}

export function mirror(w, u, v, { limb, skin }) {
  const feet = new Model(w, u, v, 'Демон с выпуклым зеркалом')
  for (const side of [-1, 1]) leg(feet, limb, side)
  const demon = feet.place()
  const p = demon.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i)))
  fitPads(w.ground, demon, 0.254, 0.96, 0)
  const m = new Model(w, u, v, 'Оправа')
  socket(m)
  const body = m.place()
  demon.add(body)
  body.position.set(-4.02, 1.349, 1.46)
  const reflection = glass(w, u, v, skin)
  body.add(reflection)
  reflection.position.set(0, 0, 0)
  const breathe = (t) => {
    const air = Math.sin(1.65 * t + 0.24 * Math.sin(0.87 * t))
    body.position.y = 1.349 + 0.021 * air
    body.rotation.set(-0.04 - 0.021 * air, 0.966 + 0.035 * Math.sin(0.79 * t), -0.084, 'YXZ')
    body.scale.set(1 + 0.009 * air, 1 + 0.012 * air, 1)
  }
  breathe(0)
  w.animate.push(breathe)
  w.block(X(u) - 4.317, Z(v) + 1.21, 0.638)
  return reflection
}
