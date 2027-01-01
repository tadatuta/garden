import { Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { individuality } from './individuality.js'
import { height } from './map.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { assign, pivot, pulse } from './rig.js'
import { rings } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const scale = 1.81
const period = 15.4
const breathAt = 8.43
const skin = skins[2]
const identity = new Matrix4()

// The two red lobes rest in the hair, with the fork of their stem above.
function cherries(model, origin) {
  const first = model.shapes.length
  const amber = color(0xbc6131)
  const red = color(0x9f4022)
  const wine = color(0x672a20)
  for (const d of [-1, 1]) {
    const x0 = 0.05 * d + 0.001
    const y0 = 0.157 + 0.002 * d
    const z0 = 0.011 + 0.012 * d
    const rows = model.world.cpu ? 15 : 24
    const slices = model.world.cpu ? 22 : 36
    rings(
      model,
      rows,
      slices,
      (j, a) => {
        const q = (Math.PI * j) / (rows - 1)
        const ring = Math.sin(q)
        const ripple = 1 + 0.025 * Math.cos(a * 3 + 0.31 * d) * ring
        const x = (0.048 - 0.002 * d) * ring * Math.cos(a) * ripple
        const z = 0.046 * ring * Math.sin(a) * ripple
        const y = -0.048 * Math.cos(q) - 0.008 * Math.max(0, -Math.cos(q)) ** 7
        return [x0 + x - d * y * 0.1, y0 + y + 0.13 * d * x, z0 + z - y * 0.1]
      },
      (x, y, z) => {
        const position = Math.hypot(
          (x - x0 + 0.016) / 0.022,
          (y - y0 - 0.019) / 0.023,
          (z - z0 - 0.037) / 0.027
        )
        const mottling = Math.sin(173 * x + 125 * z) * Math.sin(251 * y - 140 * z)
        return red
          .clone()
          .lerp(wine, 0.49 * clamp((z0 - z) * 17 + (y0 - y) * 10))
          .lerp(amber, clamp(0.35 + 0.26 * (1 - position) + 0.09 * mottling))
      }
    )
  }
  const fork = [-0.004, 0.238, -0.004]
  const leaf = (x, y, z) =>
    color(0x394a27).lerp(color(0x73804b), 0.38 + 0.18 * Math.sin(116 * x + 7 * y + 39 * z))
  model.curl([[-0.049, 0.196, 0], [-0.03, 0.211, 0.002], fork], [0.0038, 0.0032, 0.0044], leaf, 11, 7)
  model.curl([[0.05, 0.196, 0.019], [0.022, 0.213, 0.009], fork], [0.0045, 0.0042, 0.0045], leaf, 11, 7)
  model.curl(
    [fork, [-0.016, 0.269, -0.008], [-0.029, 0.283, -0.008]],
    [0.0053, 0.0046, 0.0022],
    leaf,
    13,
    7
  )
  for (const g of model.shapes.slice(first)) g.translate(...origin)
  assign(model, first, 3)
}

function wristFrame(matrix, point, forward, back, width) {
  width.crossVectors(forward, back).normalize()
  back.crossVectors(width, forward).normalize()
  return matrix.makeBasis(width, forward, back).setPosition(point)
}

export function blueCrowned(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true)
  const body = { ...reference.actor.body }
  const [free, reaching] = body.arms
  const name = 'Синий плод · девушка с двумя вишнями на голове'
  const model = new Model(w, a.u, a.v, name)
  const { origin } = body.face
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.135,
    length: 1.64,
    wig: 0xaa8b5b,
    skin,
  })
  model.wash(model.shapes[0], [771.9, 772.7, 14.1, 22.9], 0.085)
  body.face = model.faces[0]
  Object.assign(body.face, {
    voice: ['sigh', 5.5, 0.059, period, 0.94],
    breathPeriod: period,
    breathAt,
  })
  cherries(model, origin)
  const artwork = model.place()
  artwork.removeFromParent()
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([portraitBody(reference.geometry), artwork.geometry])
  o.geometry.sitter = body
  o.name = name
  a.body = body
  a.carrier = true
  individuality(a)
  o.position.set(-7.045, 0, 35.62)
  o.rotation.set(0, 0.33, 0)
  o.scale.setScalar(scale)
  if (w.blocks?.[a.collider]) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.3

  const { b } = a
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.139, origin[2] - 0.022]
  const p = new Vector3()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const floorUnder = (x, z) => {
    p.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(p.x, p.z) - o.position.y) / scale
  }
  const { position, joints } = o.geometry.attributes
  const footBases = body.legs.map(() => new Matrix4())

  function fitGround() {
    o.position.y = floor(o.position.x, o.position.z) - 0.032
    o.updateWorldMatrix(true, false)
    for (const [i, leg] of body.legs.entries()) {
      const { ankle, thigh, d } = leg
      const x = d < 0 ? -0.126 : 0.071
      const z = d < 0 ? 0.074 : -0.112
      const pitch = Math.atan2(floorUnder(x, z - 0.09) - floorUnder(x, z + 0.09), 0.18)
      const roll = Math.atan2(floorUnder(x + 0.05, z) - floorUnder(x - 0.05, z), 0.1)
      const foot = footBases[i]
      pivot(
        foot,
        identity,
        ankle,
        pitch,
        d < 0 ? -0.36 : 0.17,
        roll,
        x - ankle[0],
        floorUnder(x, z),
        z - ankle[2]
      )
      let gap = Infinity
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) !== thigh + 2 || position.getY(j) > 0.042) continue
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - floor(p.x, p.z))
      }
      foot.elements[13] += (0.002 - gap) / scale
    }
  }

  const wrist = new Vector3(...reaching.wrist)
  const handDir = wrist
    .clone()
    .sub(new Vector3(...reaching.elbow))
    .normalize()
  const handBack = new Vector3(-1, 0, 0.18)
  handBack
    .addScaledVector(handDir, -handDir.dot(handBack))
    .normalize()
    .applyAxisAngle(handDir, -0.07)
    .negate()
  const handWidth = new Vector3()
  const wristBind = wristFrame(new Matrix4(), wrist, handDir, handBack, handWidth).invert()
  const inverse = new Matrix4()
  const freeHand = new Matrix4()
  const player = new Vector3()
  const surface = new Vector3(-5.77, 2.62, 35.15)
  const wristAt = new Vector3(-5.987, 2.766, 35.127)
  const across = new Vector3(0.67, -0.73, 0.135).normalize()
  const normal = new Vector3(-0.87, -0.43, 0.25).normalize()

  function pose(actor, t, visitor) {
    const frame = t % period
    const followFruit = pulse(frame, 2.86, 3.94, 5.31, 6.55)
    const breathe =
      0.41 * Math.sin((3 * TAU * frame) / period) + 0.36 * pulse(frame, 7.35, 8.25, 8.63, 9.63)
    const sigh = pulse(frame, breathAt - 0.29, breathAt - 0.07, breathAt + 0.34, breathAt + 0.82)
    b[31].elements[7] = breathe

    pivot(b[1], identity, pelvis, 0, -0.05, 0.025 - 0.008 * followFruit, -0.014, 0.022, 0.003)
    pivot(
      b[2],
      b[1],
      pelvis,
      -0.021 + 0.024 * followFruit,
      -0.09 + 0.048 * followFruit,
      0.036 - 0.027 * followFruit,
      0,
      0.004 * breathe
    )
    inverse.copy(o.matrixWorld).invert()
    const noticed = visitor != null && actor.noticedAt != null ? t - actor.noticedAt : -1
    const notice = pulse(noticed, 0.038, 0.28, 1.36, 2.08)
    const glance = pulse(noticed, 0.16, 0.62, 1.43, 2.25)
    if (notice) player.copy(visitor).applyMatrix4(inverse).sub(p.fromArray(origin).applyMatrix4(b[2]))
    const yaw = notice ? clamp(Math.atan2(player.x, player.z) - 0.21, -0.59, 0.56) : 0
    const pitch = notice
      ? clamp(-Math.atan2(player.y, Math.hypot(player.x, player.z)) - 0.16, -0.32, 0.36)
      : 0
    pivot(
      b[3],
      b[2],
      neck,
      0.158 + 0.045 * followFruit + 0.52 * pitch * glance,
      0.18 + 0.12 * followFruit + 0.51 * yaw * glance,
      0.053 - 0.019 * followFruit - 0.026 * glance
    )
    const blinkAt = (at) => pulse(frame, at, at + 0.077, at + 0.122, at + 0.268)
    const lids = Math.max(
      blinkAt(1.18),
      blinkAt(5.19),
      blinkAt(8.56),
      blinkAt(11.93),
      0.74 * blinkAt(12.31)
    )
    expression(
      b,
      body.face,
      lids,
      clamp(0.25 + 0.22 * followFruit + 0.72 * yaw * notice - 0.17 * glance, -1, 1),
      clamp(-0.2 - 0.24 * followFruit - 0.49 * pitch * notice, -1, 1),
      0.12 + 0.13 * notice,
      0.05 + 0.09 * followFruit,
      0.12 + 0.25 * sigh,
      0.15 + 0.05 * followFruit
    )
    actor.fixation = (0.42 + 0.24 * followFruit) * (1 - notice)

    for (const [i, leg] of body.legs.entries()) {
      const { hip, knee, ankle, thigh, d } = leg
      b[thigh + 2].copy(footBases[i])
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [0.16 * d, 0, 1])
    }

    pivot(
      freeHand,
      b[1],
      free.wrist,
      -0.21,
      0.06,
      0.19,
      -0.113 - 0.004 * followFruit,
      0.022 + 0.005 * breathe,
      0.065
    )
    b[free.id + 2].copy(freeHand)
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], freeHand, [-0.98, 0.04, -0.11])
    pivot(b[free.finger], freeHand, free.knuckle, 0.052 + 0.068 * sigh, 0, 0)

    const hand = b[reaching.id + 2]
    wristFrame(
      hand,
      p
        .copy(wristAt)
        .addScaledVector(normal, 0.012 * followFruit)
        .applyMatrix4(inverse),
      handDir.copy(across).transformDirection(inverse),
      handBack.copy(normal).transformDirection(inverse),
      handWidth
    ).multiply(wristBind)
    plant(
      b,
      reaching.id,
      reaching.shoulder,
      reaching.elbow,
      reaching.wrist,
      b[2],
      hand,
      [-0.06, -0.85, 0.55]
    )
    b[reaching.finger].copy(hand)
  }

  a.focusTarget = () => surface
  a.fitGround = fitGround
  a.update = pose
  fitGround()
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
