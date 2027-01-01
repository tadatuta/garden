import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { limbs } from './clearance.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { individuality } from './individuality.js'
import { height } from './map.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { assign, blink, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const scale = 1.81
const period = 13.6
const identity = new Matrix4()
const skin = skins[0]

// The back of the hand faces the viewer. Nearly closed fingers run toward
// the taper, and the thumb lies on the shoulder of the vessel's broad end.
function grippingHand(model, arm) {
  const origin = new Vector3(...arm.wrist)
  const wrist = new Vector3(0.002, -0.098, 0.108)
  const first = model.shapes.length
  const palm = [
    [0.001, -0.116, 0.051, 0.02, 0.017],
    [0.002, -0.098, 0.049, 0.024, 0.019],
    [0.002, -0.079, 0.044, 0.028, 0.02],
    [0.001, -0.063, 0.037, 0.034, 0.02],
    [0.001, -0.041, 0.031, 0.039, 0.019],
    [0, -0.022, 0.023, 0.04, 0.015],
    [0, -0.007, 0.017, 0.038, 0.012],
    [0, 0.006, 0.016, 0.029, 0.008],
    [0, 0.015, 0.016, 0.017, 0.004],
  ]
  sweep(model, palm, skin, 16, [0, 0, 1])
  nativePalm(model.shapes[first], casting(model), 16, arm.d)
  const lengths = [0.069, 0.086, 0.09, 0.075]
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.0185
    digit(
      model,
      (t) => [
        x * (1 + 0.09 * t) + 0.002 * Math.sin(Math.PI * t),
        -0.007 + lengths[j] * t,
        0.014 - 0.006 * t + 0.003 * t * t - 1.5 * x * x,
      ],
      0.0097 + 0.00041 * j,
      skin,
      [0, 0, 1],
      0.86,
      1,
      4 - j
    )
  }
  const thumb = (t) => [
    0.021 + 0.033 * Math.sin(1.03 * t),
    -0.061 + 0.065 * t,
    0.029 - 0.008 * t + 0.009 * Math.sin(Math.PI * t),
  ]
  sweep(
    model,
    [
      [...thumb(0), 0.017, 0.015],
      [...thumb(0.22), 0.017, 0.014],
      [...thumb(0.44), 0.012, 0.01],
    ],
    skin,
    12,
    [0, 0, 1]
  )
  digit(model, (t) => thumb(0.31 + 0.69 * t), 0.013, skin, [0, 0, 1], 0.86, 1, 0)
  const bind = origin.clone().sub(wrist)
  for (const g of model.shapes.slice(first)) {
    const { position } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i)
      const cuff = 0.059 * clamp((-y - 0.009) / 0.089) ** 1.5
      const petal = 0.034 * Math.exp(-(((x + 0.023) / 0.033) ** 2 + ((y + 0.044) / 0.031) ** 2))
      position.setZ(i, position.getZ(i) + cuff + petal)
    }
    g.computeVertexNormals()
    g.translate(bind.x, bind.y, bind.z)
  }
  assign(model, first, arm.id + 2)
  arm.knuckle = [origin.x, origin.y + 0.1, origin.z - 0.063]
  return bind.negate()
}

export function blueVessel(w, o, grip) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, false)
  const body = { ...reference.actor.body }
  body.arms = body.arms.map((arm) => ({ ...arm }))
  const [holding, free] = body.arms
  const name = 'Синий плод · человек у широкого края сосуда'
  const model = new Model(w, a.u, a.v, name)
  const { origin } = body.face
  portrait(model, origin, 0, [0, 0, 0], {
    size: 0.138,
    length: 0.84,
    wig: 0x685538,
    skin,
  })
  model.wash(model.shapes[0], [744.6, 777.8, 20.5, 27.7], 0.075)
  body.face = model.faces[0]
  Object.assign(body.face, {
    voice: ['sigh', 5.3, 0.063, period, 1.12],
    breathPeriod: period,
    breathAt: 4.23,
  })
  const handBind = new Matrix4().makeTranslation(...grippingHand(model, holding).toArray())
  const artwork = model.place()
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([portraitBody(reference.geometry, holding), artwork.geometry])
  artwork.removeFromParent()
  o.geometry.sitter = body
  o.name = name
  a.body = body
  a.carrier = true
  individuality(a)
  o.position.set(-7.92, 0, 34.49)
  o.rotation.set(0, -0.22, 0)
  o.scale.setScalar(scale)
  if (w.blocks?.[a.collider]) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.32

  const { b } = a
  const footBases = body.legs.map(() => new Matrix4())
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.138, origin[2] - 0.022]
  const p = new Vector3()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const floorUnder = (x, z) => {
    p.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(p.x, p.z) - o.position.y) / scale
  }
  const { position, joints } = o.geometry.attributes

  function fitGround() {
    o.position.y = floor(o.position.x, o.position.z) - 0.078
    o.updateWorldMatrix(true, false)
    for (const [i, leg] of body.legs.entries()) {
      const { ankle, thigh, d } = leg
      const x = ankle[0] + 0.027,
        z = d < 0 ? -0.11 : -0.18
      const pitch = Math.atan2(floorUnder(x, z - 0.085) - floorUnder(x, z + 0.085), 0.17)
      const roll = Math.atan2(floorUnder(x + 0.05, z) - floorUnder(x - 0.05, z), 0.1)
      const foot = footBases[i]
      pivot(foot, identity, ankle, pitch, d * 0.115, roll, x - ankle[0], floorUnder(x, z), z - ankle[2])
      let gap = Infinity
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) !== thigh + 2 || position.getY(j) > 0.042) continue
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - floor(p.x, p.z))
      }
      foot.elements[13] += (0.002 - gap) / scale
    }
  }

  const shell = new Vector3()
  const outward = new Vector3()
  const along = new Vector3()
  const across = new Vector3()
  const inverse = new Matrix4()
  const gaze = new Vector3()
  const player = new Vector3()
  const holdingPole = [0.045, -1, 0.21]
  const settling = (t) => pulse(t % period, 4.37, 5.43, 7.34, 10.54)
  const shoulder = new Matrix4()

  function fitGrip(t) {
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    outward.set(0.33, 0.33, 0.885)
    along.set(-0.89, 0.41, 0.19)
    grip(shell, outward, along).applyMatrix4(inverse)
    outward.transformDirection(inverse)
    along.transformDirection(inverse)
    across.crossVectors(along, outward).normalize()
    outward.crossVectors(across, along).normalize()
    const hand = b[holding.id + 2]
    hand
      .makeBasis(across, along, outward)
      .setPosition(p.copy(shell).addScaledVector(outward, -0.0045))
      .multiply(handBind)
    shoulder.copy(b[2])
    shoulder.elements[12] -= 0.05255
    shoulder.elements[14] += 0.0101
    holdingPole[0] = 0.1307 - 0.0262 * settling(t)
    plant(b, holding.id, holding.shoulder, holding.elbow, holding.wrist, shoulder, hand, holdingPole)
    b[holding.finger].copy(hand)
  }

  function pose(actor, t, visitor) {
    const frame = t % period
    const lean = pulse(frame, 0.34, 1.43, 3.1, 4.68)
    const rim = settling(t)
    const breath = Math.sin(((TAU * frame) / period) * 3) + 0.29 * pulse(frame, 3.33, 4.16, 4.45, 5.17)
    b[31].elements[7] = 0.48 * breath
    pivot(b[1], identity, pelvis, 0, 0, -0.018 - 0.012 * lean, -0.017 - 0.016 * lean)
    pivot(
      b[2],
      b[1],
      pelvis,
      0.381 + 0.029 * lean + 0.002 * rim,
      0.0831 + 0.2202 * rim,
      0.091 + 0.017 * lean,
      -0.00447 + 0.063 * rim,
      0.004 * breath + 0.008 * rim,
      0.04565 + 0.053 * rim
    )

    const noticed = visitor != null && actor.noticedAt != null ? t - actor.noticedAt : -1
    const notice = pulse(noticed, 0.027, 0.25, 1.48, 2.14)
    const follow = pulse(noticed, 0.18, 0.61, 1.56, 2.22)
    const eyes = body.face
    grip(gaze).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(p.fromArray(origin))
    if (notice) player.copy(visitor).applyMatrix4(inverse).sub(p)
    const turn = notice ? clamp(Math.atan2(player.x, player.z) + 0.28, -0.55, 0.48) : 0
    const raise = notice
      ? clamp(-Math.atan2(player.y, Math.hypot(player.x, player.z)) - 0.37, -0.38, 0.28)
      : 0
    pivot(
      b[3],
      b[2],
      neck,
      0.141 + 0.059 * lean - 0.056 * rim + 0.52 * raise * follow,
      -0.33 -
        0.23 * rim -
        0.036 * lean +
        0.33 * (Math.atan2(gaze.x, gaze.z) + 0.165) +
        0.67 * turn * follow,
      0.361 + 0.039 * lean - 0.055 * rim - 0.11 * follow
    )
    expression(
      b,
      eyes,
      blink(t, actor.id),
      clamp(-0.23 - 0.18 * lean + 0.54 * turn * notice, -1, 1),
      clamp(-0.46 - 0.26 * lean + 0.2 * rim - 0.64 * raise * notice, -1, 1),
      0.22 + 0.11 * rim + 0.18 * notice,
      0.075 + 0.13 * rim,
      0.245 + 0.115 * pulse(frame, 3.84, 4.19, 4.5, 5.07),
      0.13 + 0.14 * lean
    )
    actor.fixation = (0.63 + 0.21 * lean) * (1 - notice)

    pivot(b[free.id], b[2], free.shoulder, 0.06 + 0.19 * rim, 0, 0.17 - 0.069 * rim, 0.012)
    pivot(b[free.id + 1], b[free.id], free.elbow, 0.035 * rim, 0.035, -0.075)
    b[free.id + 2].copy(b[free.id + 1])
    pivot(b[free.finger], b[free.id + 2], free.knuckle, 0.075 * rim, 0, 0)

    for (const [i, leg] of body.legs.entries()) {
      const { hip, knee, ankle, thigh, d } = leg
      b[thigh + 2].copy(footBases[i])
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [0.13 * d, 0, 1])
    }
    fitGrip(t)
  }

  a.focusTarget = () => grip(gaze)
  a.fitGround = fitGround
  a.update = pose
  fitGround()
  pose(a, 0)
  supportedPose(w, a, () => {})
  // The first sitter moves the vessel after the clearance pass. Plant the
  // fitted wrist on its final frame before skinning either character.
  w.afterHands.push((t) => {
    if (a.last !== t) return
    fitGrip(t)
    limbs(a)
  })
}
