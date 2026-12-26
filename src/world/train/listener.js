import { Matrix4, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// Short chestnut waves part a little off centre. The longer sweep curls
// back into the darker mass just above the raised fingers.
function waves(m, slot) {
  const brown = color(0x523521)
  const ochre = color(0xad7847)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const lock = Array.from({ length: 23 }, (_, i) => {
        const t = i / 22
        const arch = Math.sin(Math.PI * t)
        const angle = 0.19 * (1 - t) + d * (1.49 * t + 0.108 * Math.sin(t * 5.7))
        const arc = 1.13 - 0.091 * j + 0.55 * t ** 2 + (0.079 - d * 0.036) * Math.sin(7 * t)
        const lift = 0.072 * arch + 0.022 * Math.cos(11 * t + j) - 0.086 * (2 * t - 1) ** 6
        return [
          (0.767 + lift) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.96 + lift) * Math.cos(arc),
          (0.882 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const wave = m.curl(
        lock,
        [0.009, 0.052, 0.068, 0.047, 0.004],
        (x, y, z) =>
          brown.clone().lerp(ochre, 0.13 + 0.31 * y + 0.12 * Math.cos(38 * y + 19 * z + 3 * j)),
        29,
        7
      )
      bind(wave, slot, 2)
    }
  }
}

function listen(a) {
  const { b, body, mount } = a
  const { wrist, knuckle, finger } = body.arms[0]
  const up = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(1, 0, 0.18)
  palm.addScaledVector(up, -palm.dot(up)).normalize().applyAxisAngle(up, 0.07)
  const across = new Vector3().crossVectors(palm, up)
  const rest = new Matrix4()
    .makeBasis(palm, up, across)
    .setPosition(...wrist)
    .invert()
  const head = new Matrix4()
  const edge = new Vector3()
  // The raised elbow opens sideways. The other wrist stays outside
  // the leading rider's hip, below the shoulder he turns towards us.
  a.elbowDirection = { '-1': [-0.89, -0.93, 0.41], 1: [0.74, -1, -0.31] }
  a.carry = (d, point, target) => {
    const { glance, braced, lip } = a.character
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const rock = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.62)
    if (d > 0) {
      pivot(
        target,
        b[1],
        point,
        0.46,
        0.67,
        -0.12,
        0.29 - point[0],
        0.286 + 0.013 * rock - 0.041 * braced - point[1],
        0.307 - 0.026 * braced - point[2]
      )
      return
    }
    // Measure from the moving cheek. Draw the fingers closer as he
    // listens and tip the wrist back a little on the answering breath.
    const draw = 0.59 * glance + 0.41 * (a.listening ?? 0)
    head.multiplyMatrices(b[body.face.slot], body.face.frame)
    up.set(0.21 - 0.11 * draw, 1, -0.12 + 0.16 * lip).normalize()
    palm.set(0.72 + 0.09 * draw, 0, -0.68)
    edge.crossVectors(palm, up).normalize()
    palm.crossVectors(up, edge)
    target
      .makeBasis(palm, up, edge)
      .setPosition(-0.151 + 0.022 * draw, -0.148 + 0.047 * draw + 0.005 * rock, 0.091 + 0.016 * lip)
      .multiply(rest)
      .premultiply(head)
  }

  // Undo the riding grip around the row of knuckles, keeping the
  // fingertips together as the thumb turns away from the cheek.
  const release = new Matrix4()
  const offset = new Vector3()
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    release.makeRotationAxis(across, 0.68 + 0.086 * a.character.glance)
    offset.fromArray(knuckle).applyMatrix4(release).negate()
    release.setPosition(offset.x + knuckle[0], offset.y + knuckle[1], offset.z + knuckle[2])
    b[finger].multiply(release)
  }
}

export function listener(w, a) {
  const { b } = a
  a.o.name = 'Всадник с ладонью у щеки'
  a.o.rotation.z = 0.074
  // A long fine bridge between shadowed eyes, a slight rise of one
  // brow and a narrow chin below a small, almost level mouth.
  b[27].elements.splice(0, 8, 0.31, -0.24, 0.16, 0.27, 0.12, 0.39, -0.18, 0.14)
  b[30].fromArray([
    -0.33, -0.59, 0.43, 0.54, -0.19, 0.79, -0.53, 0.24, 0.12, 0.36, -0.51, 0.48, 0.29, 0.43, -0.61, 0.21,
  ])
  b[31].elements.splice(0, 7, 0.33, -0.43, -0.52, 0.18, -0.12, -0.39, 0.41)
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.46],
    voice: 'chuckle',
    rate: 0.96,
    look: -0.94,
    pitch: -0.49,
    brace: 0.32,
    clutch: 0.14,
    breath: 4.16,
  }
  hairStudy(w, a, 'Каштановые пряди у висков', waves)
  listen(a)
}
