import { BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'

function temple(w, a) {
  const m = new Model(w, a.u, a.v, 'Кудри и золотая серьга с бирюзой')
  const { slot } = a.body.face

  // A row of tight coils breaks the edge of the crop, sweeping from
  // the parting down the left temple. Sink the roots into the scalp.
  for (let j = 0; j < 10; j++) {
    const centre = 0.19 - j * 0.15
    const edge = 1.095 + 0.48 * centre ** 2 - 0.108 * Math.exp(-((centre + 0.74) ** 2) / 0.047)
    const strand = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14
      const turn = 7.9 * t + 0.39 * Math.cos(j * 2.41)
      const arc = edge - 0.17 * (1 - t) ** 3 + 0.089 * Math.sin(turn)
      const angle = centre + 0.106 * Math.cos(turn) * (1 - 0.41 * t)
      const lift = 0.034 + 0.069 * Math.sin(Math.PI * t) - 0.102 * (1 - t) ** 4
      return [
        (0.754 + lift) * Math.sin(arc) * Math.sin(angle),
        0.14 + (0.963 + lift) * Math.cos(arc),
        -0.057 + (0.859 + lift) * Math.sin(arc) * Math.cos(angle),
      ]
    })
    const brown = color(j % 3 ? 0x37231c : 0x482e22)
    const coil = m.curl(
      strand,
      [0.021, 0.063, 0.051, 0.035, 0.006],
      (x, y, z) => brown.clone().multiplyScalar(1 + 0.26 * Math.cos(46 * y + 23 * z)),
      23,
      7
    )
    bind(coil, slot, 2)
  }

  // Two wires twist round each other, meeting in the pierced lobe.
  // Leave the inside of the hoop open above the blue glass bead.
  const pin = [-0.708, -0.212, -0.035]
  m.oval(pin, [0.041, 0.041, 0.039], 0xe5b65d, [], 12)
  for (const d of [-1, 1]) {
    const wire = Array.from({ length: 73 }, (_, i) => {
      const t = (TAU * i) / 72
      const r = 0.105 + d * 0.009 * Math.cos(7 * t)
      const u = r * Math.sin(t)
      return [
        pin[0] - 0.052 * (1 - Math.cos(t)) + 0.29 * u + d * 0.009 * Math.sin(7 * t),
        pin[1] + 1.25 * (r * Math.cos(t) - 0.105),
        pin[2] + u,
      ]
    })
    m.curl(wire, [0.011, 0.013, 0.011], d < 0 ? 0xaa6729 : 0xf4cb76, 83, 6)
  }
  const stone = [-0.812, -0.475, -0.035]
  for (const d of [-1, 1]) {
    m.oval(
      [stone[0] + d * 0.017, stone[1] + 0.019, stone[2] + d * 0.063],
      [0.029, 0.031, 0.027],
      0xd48f34,
      [],
      10
    )
  }
  m.oval(
    stone,
    [0.055, 0.068, 0.056],
    (x, y, z) =>
      color(0x143a41).lerp(color(0x55ac9b), 0.48 + 6 * (y - stone[1]) + 0.08 * Math.sin(z * 114)),
    [],
    16
  )
  m.oval([-0.85, -0.445, -0.009], [0.011, 0.014, 0.012], 0xffefd0, [], 8)
  assign(m, 0, slot)
  const ornament = m.mesh(w.flesh)
  const g = ornament.geometry.applyMatrix4(a.b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  ornament.name = m.name
  ornament.onBeforeRender = a.o.onBeforeRender
  a.o.add(ornament)
}

function greeting(a) {
  const { b, mount } = a
  const direction = a.body.arms.map(({ wrist, elbow }) =>
    new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  )
  const aim = new Vector3(),
    offset = new Vector3(),
    turn = new Quaternion(),
    roll = new Quaternion()
  let offer = 0
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const step = Math.sin(gait + 0.67 * d) * (mount.gaitWeight ?? 1)
    // Keep the inside hand steady, the other elbow low. Turn the palm
    // upward as the wrist sweeps out past the shoulder.
    const open = d < 0 ? 0.41 * glance + 0.83 * braced : 0
    if (d < 0) offer = open
    aim.set(0.072 * d - 0.92 * open, -0.23 + 0.48 * open + 0.07 * step, 1 - 0.38 * open).normalize()
    turn.setFromUnitVectors(direction[d < 0 ? 0 : 1], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, 1.24 * open))
    offset.fromArray(wrist).applyQuaternion(turn)
    aim.set(
      d * (0.301 + 0.008 * step + 0.245 * open),
      0.351 + 0.017 * step + 0.105 * open + 0.035 * lip * open,
      0.367 + 0.011 * d + 0.016 * open - 0.024 * braced
    )
    target.makeRotationFromQuaternion(turn).setPosition(aim.sub(offset))
  }
  // Release the outer fingers about the knuckles as the palm turns.
  const { finger, knuckle } = a.body.arms[0]
  const release = new Matrix4()
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    if (offer > 0) {
      pivot(release, b[0], knuckle, 0, -0.67 * offer, 0.09 * offer)
      b[finger].multiply(release)
    }
  }
}

export function tawny(w, a) {
  const { b } = a
  a.o.name = 'Всадник с бирюзовой серьгой'
  // The windblown mane fans out behind the poll. The rider leaves
  // space for those locks by opening his inside elbow to the side.
  a.elbowDirection = { 1: [0.87, -0.87, 0.026] }
  a.o.rotation.x = 0.068
  // Hollow waist, strong shoulders, a high cheek plane and a tapered
  // jaw. The corners of the eyes lift under a slightly uneven brow.
  b[27].elements.splice(0, 8, 0.36, 0.14, 0.74, 0.28, 0.24, 0.41, -0.31, 0)
  b[30].fromArray([
    -0.19, -0.52, 0.84, 0.49, 0.76, 0.38, 0.27, 0.56, -0.42, 0.14, -0.26, 0.53, -0.39, -0.18, -0.61, 0.64,
  ])
  b[31].elements.splice(0, 7, 0.76, -0.67, -0.7, 0.51, 0.25, -0.19, 0.43)
  b[31].elements[13] = 1
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.78],
    voice: 'chuckle',
    rate: 0.947,
    look: -1.56,
    pitch: -0.29,
    brace: 0.68,
    clutch: 0.71,
    breath: 4.19,
  }
  temple(w, a)
  greeting(a)
}
