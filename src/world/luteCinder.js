import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three'
import { Forms } from '../forms.js'
import { color } from '../paint.js'
import { resonator } from './chorus.js'

const period = 10.7
const flashAt = 3.24
const ember = [0.224, 0.264, 0.098]

function painted(form, w, parent, name) {
  const mesh = form.mesh(w.paints[2])
  const g = mesh.geometry
  g.setAttribute('art', new Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  mesh.name = name
  parent.add(mesh)
  return mesh
}

function hide(x, y, z) {
  return color(0x211c16).lerp(color(0x52432e), 0.15 + 0.12 * Math.sin(39 * x + 23 * z - 19 * y))
}

// The ochre flecks are part of the curved hide. The sparser flecks at its
// sides continue around the body where the soundboard hides it in the panel.
const marks = [
  [0.061, 0.102, 0.019],
  [0.011, 0.094, 0.012],
  [0.103, 0.058, 0.015],
  [0.034, 0.043, 0.021],
  [-0.018, 0.038, 0.016],
  [-0.072, 0.018, 0.015],
  [0.086, 0.012, 0.011],
  [0.017, -0.022, 0.015],
  [0.073, -0.048, 0.014],
  [-0.029, -0.046, 0.019],
  [-0.106, -0.042, 0.016],
  [-0.072, -0.075, 0.012],
  [0.014, -0.094, 0.019],
  [-0.126, -0.095, 0.012],
  [-0.045, -0.121, 0.015],
  [-0.117, -0.163, 0.019],
  [-0.067, -0.193, 0.012],
  [-0.16, -0.129, 0.012],
]

function flecked(x, y, z) {
  let ochre = 0
  for (const [a, b, r] of marks) {
    const dx = (x - a) / r
    const dy = (y - b + (x - a) * 0.19) / (r * 1.16)
    ochre = Math.max(ochre, Math.exp(-0.9 * (dx * dx + dy * dy)))
  }
  return hide(x, y, z).lerp(color(0xd9aa6b), ochre * (z > 0.067 ? 0.96 : 0.23))
}

function tongue(w, mesh) {
  const form = new Forms()
  form.curl(
    [
      [0, 0, 0],
      [0.013, 0.038, 0.001],
      [0.016, 0.088, 0.004],
      [0.037, 0.13, 0.001],
      [0.046, 0.163, -0.004],
    ],
    [0.01, 0.025, 0.02, 0.009, 0.0004],
    (x, y, z) => color(0xffd885).lerp(color(0xb94622), Math.min(1, 4.6 * y + 6.4 * Math.abs(z))),
    w.cpu ? 12 : 22,
    8
  )
  const flame = form.mesh(
    new ShaderMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      uniforms: { time: w.uniforms?.time ?? { value: 0 } },
      vertexShader: `varying vec3 dye; varying float edge,lift; uniform float time;
      void main(){
        lift=clamp(position.y/.163,0.,1.);
        vec3 stem=position;
        stem.xz+=lift*lift*vec2(.014*sin(13.*time-4.*lift),.009*cos(11.*time-6.*lift));
        vec4 p=modelViewMatrix*vec4(stem,1.);
        dye=color;
        edge=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `varying vec3 dye; varying float edge,lift;
      void main(){
        float core=smoothstep(.23,.98,edge)*(1.-smoothstep(.18,.86,lift));
        vec3 fire=mix(dye,vec3(1.,.942,.69),core);
        gl_FragColor=vec4(fire,(.14+.84*smoothstep(.0,.71,edge))*(1.-smoothstep(.83,1.,lift)));
      }`,
    })
  )
  flame.position.set(...ember)
  mesh.add(flame)
  return flame
}

export function smoke(w, mesh, origin = ember) {
  const g = new BufferGeometry()
  const count = w.cpu ? 6 : 10
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(3 * count), 3))
  g.setAttribute(
    'stroke',
    new Float32BufferAttribute(
      Array.from({ length: count }, (_, j) => j / count),
      1
    )
  )
  const time = { value: 0 },
    height = { value: 640 }
  const trail = new Points(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, height, grain: w.uniforms?.grain ?? { value: null } },
      vertexShader: `uniform float time,height; attribute float stroke; varying vec2 mark;
      void main(){
        float age=fract(time*.63+stroke), seed=stroke*55.73;
        vec3 offset=vec3(.14*age+.077*age*sin(seed+3.*age),.09+.74*age,.034+.1*age*cos(seed));
        vec4 p=modelViewMatrix*vec4(position+offset,1.);
        gl_Position=projectionMatrix*p;
        float spread=.032+.21*age;
        gl_PointSize=clamp(spread*height*projectionMatrix[1][1]/max(-2.*p.z,.02),1.,54.);
        mark=vec2(age,seed);
      }`,
      fragmentShader: `varying vec2 mark; uniform sampler2D grain;
      void main(){
        vec2 q=2.*gl_PointCoord-1.;
        q.x+=.21*sin(6.*q.y+mark.y);
        q.y*=.76;
        float brush=texture2D(grain,q*.29+vec2(mark.y,mark.x)).b-.5;
        float wash=(1.-smoothstep(.06,.69,dot(q,q)+.52*brush));
        float fade=smoothstep(.02,.23,mark.x)*(1.-smoothstep(.26,1.,mark.x));
        gl_FragColor=vec4(mix(vec3(.36,.22,.112),vec3(.173,.189,.182),smoothstep(.08,.53,mark.x)),.32*wash*fade);
      }`,
    })
  )
  trail.position.set(...origin)
  trail.frustumCulled = false
  trail.onBeforeRender = (renderer) => (height.value = renderer.domElement.height)
  mesh.add(trail)
  return time
}

export function luteCinder(w, lute) {
  const shaft = new Forms()
  // The pole runs past the clasped hands and into the soil outside the book.
  shaft.curl(
    [
      [-3.96, -1.56, 1.982],
      [-3.312, -0.697, 1.946],
      [-2.53, 0.381, 1.857],
      [-2.04, 1.02, 1.716],
      [-1.78, 1.42, 1.65],
      [-1.628, 1.65, 1.65],
      [-1.134, 2.613, 1.65],
      [-0.879, 2.937, 1.65],
      [-0.655, 3.214, 1.65],
      [-0.357, 3.599, 1.65],
      [0.009, 4.06, 1.65],
      [0.204, 4.318, 1.65],
    ],
    [0.006, 0.025, 0.023, 0.021, 0.019, 0.018, 0.016, 0.018, 0.015, 0.011, 0.007, 0.0007],
    (x, y, z) =>
      color(0x211a13).lerp(color(0x906343), Math.max(0, Math.sin(42 * x - 17 * y + 21 * z)) ** 11 * 0.44),
    w.cpu ? 39 : 66,
    8
  )
  painted(shaft, w, lute, 'Тёмный прут у лютни')

  const body = new Forms()
  body.oval([-0.023, -0.049, 0.064], [0.185, 0.261, 0.136], flecked, [0, 0, -0.58], w.cpu ? 29 : 52)
  // The coarse mobile sphere can miss a whole fleck. Place small raised
  // drops of ochre on its surface, using the inverse tilt of the body.
  for (const [x, y, r] of marks) {
    const dx = x + 0.023,
      dy = y + 0.049
    const a = (dx * Math.cos(0.58) - dy * Math.sin(0.58)) / 0.185
    const b = (dx * Math.sin(0.58) + dy * Math.cos(0.58)) / 0.261
    const z = 0.064 + 0.136 * Math.sqrt(Math.max(0, 1 - a * a - b * b))
    body.oval([x, y, z], [r, r * 1.2, 0.006], 0xf9c577, [0, 0, -0.24], 14)
    body.oval([x - 0.002, y + 0.003, z + 0.005], [0.43 * r, 0.48 * r, 0.003], 0xffedd4, [], 12)
  }
  body.oval([0.136, 0.172, 0.075], [0.116, 0.113, 0.098], hide, [0, 0, -0.39], 22)
  body.oval([0.098, 0.202, 0.161], [0.027, 0.029, 0.016], 0x2e271b, [], 12)
  body.oval([0.092, 0.209, 0.175], [0.008, 0.01, 0.004], 0xb89564, [], 9)

  const paws = [
    {
      path: [
        [-0.113, -0.186, 0.067],
        [-0.243, -0.126, 0.064],
        [-0.279, -0.019, 0.062],
      ],
      angle: 0.51,
      size: 1,
    },
    {
      path: [
        [0.011, 0.138, 0.048],
        [-0.081, 0.168, 0.057],
        [-0.101, 0.26, 0.055],
      ],
      angle: 0.39,
      size: 0.94,
    },
    {
      path: [
        [0.103, -0.13, 0.029],
        [0.165, -0.097, 0.004],
        [0.193, -0.021, 0.004],
      ],
      angle: -0.84,
      size: 0.64,
    },
    {
      path: [
        [0.146, 0.092, 0.016],
        [0.189, 0.118, 0.018],
        [0.201, 0.17, 0.015],
      ],
      angle: -0.69,
      size: 0.52,
    },
  ]
  for (const { path, size } of paws)
    body.curl(path, [0.052 * size, 0.037 * size, 0.027 * size], hide, 13, 8)
  const mesh = painted(body, w, lute, 'Крапчатое существо у розетки')
  mesh.position.set(-0.88, 2.95, 1.65)
  const fingers = paws.map(({ path, angle, size }) => {
    const form = new Forms()
    form.oval([0, 0, 0], [0.03, 0.036, 0.025], hide, [], 11)
    for (const [x, y] of [
      [-0.058, 0.09],
      [-0.01, 0.123],
      [0.042, 0.085],
    ])
      form.curl(
        [
          [0.24 * x, 0.01, 0],
          [0.63 * x, 0.54 * y, 0.008],
          [x, y, 0.011],
        ],
        [0.012, 0.008, 0.0015],
        hide,
        8,
        6
      )
    const paw = painted(form, w, mesh, 'Кончики лапки')
    paw.position.set(...path[2])
    paw.scale.setScalar(size)
    paw.rotation.z = angle
    return paw
  })

  const flame = tongue(w, mesh)
  const sootTime = smoke(w, mesh)
  resonator(w, 'luteCinder', mesh, ember)
  function move(t) {
    const dt = (t + period - flashAt) % period
    const flare = Math.exp(-13 * dt)
    const flicker = Math.sin(14.9 * t) * 0.11 + Math.sin(21.7 * t + 1.2) * 0.055
    flame.scale.set(1 + 0.46 * flare - flicker, 1 + flicker + 0.56 * flare, 1 + 0.26 * flare)
    flame.rotation.z = 0.14 * Math.sin(8.1 * t + 0.63)
    sootTime.value = t
    for (const [i, paw] of fingers.entries()) {
      paw.rotation.x = 0.08 + 0.12 * Math.sin(2.64 * t + i * 1.74) + 0.22 * flare
      paw.rotation.z = paws[i].angle + 0.09 * Math.sin(1.43 * t + i * 1.55) - 0.12 * flare
    }
  }
  move(0)
  w.animate.push(move)
  return mesh
}
