import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { fairShoulders } from './shoulders.js'
import { Float32BufferAttribute, MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { resonator } from './chorus.js'
import { digit } from './extremities.js'
import { ribbon } from './eyes.js'
import { terrainY } from './grove.js'
import { base } from './map.js'
import { person } from './people.js'
import { assign, bind, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'

const period = 7.2
const complexion = 0xb6815c
const forward = new Vector3(0, 0, 1)
const up = new Vector3(0, 1, 0)
const point = (p) => new Vector3(...p)
const { smoothstep, lerp } = MathUtils
const bell = (x) => Math.exp(-x * x)

function frame(out, axis, back) {
  const across = new Vector3().crossVectors(axis, back).normalize()
  return out.makeBasis(across, axis, new Vector3().crossVectors(across, axis))
}

// Parallel axes let the same weighted elbow stay rounded as the singer reaches.
function limb(from, to) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const rest = frame(new Matrix4(), axis.normalize(), forward).transpose()
  const next = new Vector3()
  const offset = new Vector3()
  const stretch = new Vector3(1, 1, 1)
  return (out, start, end, back) => {
    next.subVectors(end, start)
    stretch.y = next.length() / length
    frame(out, next.normalize(), back).scale(stretch).multiply(rest)
    out.setPosition(offset.copy(from).applyMatrix4(out).negate().add(start))
  }
}

function pointingHand(w, o, arm) {
  const wrist = point(arm.wrist)
  const axis = wrist.clone().sub(point(arm.elbow)).normalize()
  const bindFrame = frame(new Matrix4(), axis, forward).setPosition(wrist)
  const binding = bindFrame.clone().invert()
  const m = new Model(w, o.actor.u, o.actor.v, 'Кисть над нотами')
  const skin = color(complexion)
  const warm = color(0xa7614a)
  const cream = color(0xe2b38c)
  const dye = (x, y, z) => {
    const knuckle = bell((y - 0.076) / 0.017)
    const tendon = bell((x - 0.019 + 0.19 * (0.078 - y)) / 0.004) * bell((y - 0.052) / 0.031)
    const brush = 0.026 * Math.sin(189 * y + 67 * x) * Math.cos(142 * x - 97 * z)
    return skin
      .clone()
      .lerp(warm, 0.13 * knuckle + 0.11 * smoothstep(-z, 0.001, 0.02))
      .lerp(cream, 0.13 * tendon * smoothstep(z, 0.004, 0.016))
      .multiplyScalar(1 + brush)
  }
  sweep(
    m,
    [
      [0, -0.023, 0, 0.022, 0.021],
      [0, -0.005, 0, 0.024, 0.021],
      [0.001, 0.017, -0.001, 0.027, 0.023],
      [0.002, 0.041, -0.002, 0.033, 0.023],
      [0.002, 0.061, -0.002, 0.037, 0.019],
      [0.001, 0.078, -0.001, 0.036, 0.015],
      [0.001, 0.089, -0.001, 0.033, 0.012],
      [0.003, 0.093, -0.003, 0.026, 0.004],
    ],
    dye,
    w.cpu ? 12 : 19
  )
  nativePalm(m.shapes[0], casting(m), w.cpu ? 12 : 19, arm.d)
  const index = (t) => [
    0.022 + 0.012 * t + 0.004 * t * t,
    0.083 + 0.087 * t,
    0.004 - 0.02 * t - 0.01 * t ** 3,
  ]
  const finger = digit(m, index, 0.0115, complexion, [0, 0, 1], 0.86, 1, 1)
  bind(finger, 18, 26, (_, y) => smoothstep(y, 0.086, 0.117))
  for (let j = 0; j < 3; j++) {
    const length = [0.087, 0.081, 0.067][j]
    const width = [0.011, 0.0102, 0.0087][j]
    digit(
      m,
      (t) => {
        const a = Math.max(0, t - 0.34)
        const b = Math.max(0, t - 0.62)
        return [
          0.004 - j * 0.018 - (0.004 + 0.002 * j) * t,
          0.087 - 0.005 * j + length * (t - (0.34 + 0.07 * j) * a - 0.97 * b),
          0.003 - (0.006 + 0.004 * j) * t - length * (0.77 * a + 0.22 * b),
        ]
      },
      width,
      complexion,
      [0, 0, 1],
      0.86,
      1,
      j + 2
    )
  }
  m.oval([0.021, 0.036, -0.014], [0.017, 0.028, 0.012], dye, [0.18, 0, -0.32], 16)
  digit(
    m,
    (t) => [
      0.023 + 0.028 * Math.sin(t * 2.45) - 0.011 * t,
      0.046 + 0.056 * t,
      -0.01 - 0.04 * t - 0.009 * bell((t - 0.8) / 0.45),
    ],
    0.0132,
    complexion,
    [1, 0, 0.62],
    0.86,
    1,
    0
  )
  assign(m, 0, 18)
  for (const g of m.shapes) {
    g.applyMatrix4(bindFrame)
    g.setAttribute(
      'art',
      new Float32BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    )
  }
  return {
    parts: m.shapes,
    binding,
    knuckle: point(index(0.16)).applyMatrix4(bindFrame).toArray(),
    tip: point(index(1)).applyMatrix4(bindFrame),
    handTip: point(index(1)),
  }
}

function faceForward(g) {
  const a = g.index.array
  for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]
  g.computeVertexNormals()
}
function partedMouth(w, o) {
  const { face } = o.actor.body
  const m = new Model(w, o.actor.u, o.actor.v, 'Открытый рот певчего')
  const rim = (t, lower) => {
    const round = Math.max(0, 1 - t * t) ** 0.77
    const y = -0.501 + 0.014 * t + round * (lower ? -0.159 : 0.029 + 0.013 * Math.cos(5 * t))
    return [0.175 * t, y, 0.743 - 0.079 * t * t - (lower ? 0.009 : 0)]
  }
  const opening = ribbon(
    m,
    24,
    8,
    (t, v) => {
      const [x, bottom, z] = rim(t, true)
      const [, top, depth] = rim(t, false)
      return [x, lerp(bottom, top, v), lerp(z, depth, v) - 0.026 * (1 - t * t) * Math.sin(Math.PI * v)]
    },
    (_, y) => color(0x29120e).lerp(color(0x642a20), 0.72 * bell((y + 0.64) / 0.027))
  )
  faceForward(opening)
  bind(opening, 3, 11, (_x, _y, _z, i) => 1 - Math.floor(i / 25) / 8)
  for (const lower of [false, true]) {
    const lip = ribbon(
      m,
      24,
      6,
      (t, v) => {
        const [x, y, z] = rim(t, lower)
        const round = Math.max(0, 1 - t * t) ** 0.6
        const spread = lower ? -0.068 * (1 + 0.17 * t) : 0.053 + 0.032 * bell((Math.abs(t) - 0.38) / 0.22)
        const outer = lower ? 0.731 - 0.082 * t * t : 0.728 - 0.053 * t * t
        return [x, y + round * spread * v, lerp(z, outer, v) + round * 0.034 * Math.sin(Math.PI * v)]
      },
      (_x, _y, _z, i) => {
        const f = Math.floor(i / 25) / 6
        return color(lower ? 0x985942 : 0x663c2c).lerp(color(complexion), f ** 2)
      }
    )
    if (!lower) faceForward(lip)
    bind(lip, 11, 3, lower ? (x) => smoothstep(Math.abs(x), 0.079, 0.175) : 1)
  }
  m.oval([0, -0.49, 0.718], [0.123, 0.023, 0.016], 0xba9874, [0, 0, 0.05], 18)
  assign(m, 0, 3)
  for (const g of m.shapes) {
    g.scale(face.h * 0.975, face.h, face.h).applyMatrix4(face.frame)
    g.setAttribute(
      'art',
      new Float32BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    )
  }
  return m.shapes
}

function fitSkin(o, replacement) {
  const old = o.geometry
  const g = old.clone()
  const { position, color: pigment, joints } = g.attributes
  const { face, pelvis } = old.sitter
  const p = new Vector3()
  const delta = new Vector3()
  const sockets = old.sitter.arms.map(({ shoulder, elbow, id }) => ({
    centre: point(shoulder),
    axis: point(elbow).sub(point(shoulder)).normalize(),
    id,
  }))
  const indices = []
  const discard = (i) => {
    const a = joints.getX(i),
      b = joints.getY(i)
    return a === 18 || a === 12 || ((a === 3 || a === 11) && b === 10)
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const a = g.index.getX(i),
      b = g.index.getX(i + 1),
      c = g.index.getX(i + 2)
    if (!discard(a) && !discard(b) && !discard(c)) indices.push(a, b, c)
  }
  g.setIndex(indices)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let warm = 0.021 * Math.sin(123 * p.x + 49 * p.y) * Math.cos(111 * p.z - 62 * p.y)
    let glaze = 0.036 * Math.sin(17 * p.y + 27 * p.x) * Math.sin(31 * p.z - 13 * p.y)
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      if (bone === 3 && joints.getY(i) === 2) {
        // A low, irregular forelock breaks the smooth cap over the brow.
        const fringe = smoothstep(p.z, 0.46, 0.76) * bell((p.y - 0.58) / 0.29)
        p.y -= fringe * (0.15 + 0.065 * Math.sin(13 * p.x + 0.94) + 0.024 * Math.cos(36 * p.x))
        const locks = smoothstep(-p.y, 0.31, 0.94)
        p.y += 0.21 * locks
        p.z += 0.13 * locks
        position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
        glaze += 0.045 * Math.sin(61 * p.x + 71 * p.y)
      } else {
        const front = smoothstep(p.z, 0.25, 0.62)
        const cheek = front * bell((Math.abs(p.x) - 0.33) / 0.19) * bell((p.y + 0.22) / 0.17)
        const temple = front * bell((Math.abs(p.x) - 0.53) / 0.14) * bell((p.y - 0.16) / 0.28)
        if (bone === 3 && joints.getY(i) === 3) {
          const mouth = bell((p.x / 0.158) ** 3) * bell(((p.y + 0.572) / 0.111) ** 3)
          p.z -= front * 0.142 * mouth
          position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
        }
        warm += 0.061 * cheek - 0.031 * temple
        glaze += 0.039 * cheek - 0.052 * temple
      }
    } else if (bone <= 2) {
      const rib = bell((p.y - pelvis - 0.33) / 0.15)
      warm += 0.022 * rib * Math.cos(20 * p.x + 12 * p.y)
      glaze += (p.z > 0 ? 0.061 : -0.031) * rib
    }
    if (bone <= 2 || bone === 13 || bone === 16) {
      for (const { centre, axis, id } of sockets) {
        const other = joints.getY(i)
        if (bone !== id && other !== id) continue
        delta.copy(p).sub(centre)
        if (delta.lengthSq() < 0.024)
          joints.setXYZ(i, 2, id, 255 * smoothstep(delta.dot(axis), -0.055, 0.145))
      }
    }
    pigment.setXYZ(
      i,
      pigment.getX(i) * (1 + glaze + 0.41 * warm),
      pigment.getY(i) * (1 + glaze - 0.23 * warm),
      pigment.getZ(i) * (1 + glaze - warm)
    )
  }
  g.computeVertexNormals()
  const mesh = mergeGeometries([g, ...replacement])
  mesh.sitter = old.sitter
  o.geometry = mesh
}

export function leafFinger(w, parent) {
  const u = 1438
  const v = 753
  const o = person(w, u, v, 1, -0.28, 'stand', 4, base(u, v) + 1, 0, 0, false, true)
  if (w.poses.get('stand4m') === o) w.poses.set('stand4m', o.clone(false))

  const actor = o.actor
  const { b, body } = actor
  const { face, pelvis } = body
  actor.trackMount = true
  parent.add(o)
  o.name = 'Певчий, указывающий на ноты'
  parent.updateWorldMatrix(true, false)
  const worldToParent = parent.matrixWorld.clone().invert()
  const terrain = (x, z) => {
    const p = parent.localToWorld(new Vector3(x, 0, z))
    if (w.ground) p.y = terrainY(w.ground, p.x, p.z)
    return p.applyMatrix4(worldToParent).y
  }
  const ground = terrain(1.93, -0.3)
  o.scale.set(0.99, (1.74 - ground) / face.origin[1], 1.03)
  o.position.set(1.94, ground, -0.265)
  o.updateMatrix()
  const inverse = o.matrix.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const localWorld = new Matrix4().multiplyMatrices(parent.matrixWorld, o.matrix)
  const localUp = up.clone().transformDirection(localWorld.clone().invert())
  const left = body.arms.find(({ d }) => d > 0)
  const hand = pointingHand(w, o, left)
  fitSkin(o, [...hand.parts, ...partedMouth(w, o)])

  const chest = [body.hips, pelvis + 0.31, 0]
  const neck = [face.origin[0], pelvis + 0.592, face.origin[2] - 0.014]
  const lips = point([0, -0.51 * face.h, 0.725 * face.h]).applyMatrix4(face.frame)
  const source = resonator(w, 'readerBreath', o, lips.toArray())
  const indexTip = new Object3D()
  indexTip.name = 'Кончик указательного пальца'
  o.add(indexTip)

  const arms = body.arms.map(({ d, id, shoulder, elbow, wrist }) => {
    const start = point(shoulder)
    const middle = point(elbow)
    const end = point(wrist)
    const pointing = d > 0
    const upper = limb(start, middle)
    const lower = limb(middle, end)
    const anchor = new Object3D()
    anchor.name = pointing ? 'Левое плечо певчего' : 'Правое плечо певчего'
    o.add(anchor)
    const shoulderTop = start.clone().add(new Vector3(0.015 * d, 0.057, -0.025))
    const elbowRest = local(pointing ? [1.94, 1.134, 0.259] : [1.55, 1.187, -0.372])
    const elbowAim = local([1.901, 1.122, 0.276])
    const elbowPose = new Vector3()
    const wristRest = local([1.458, 1.006, -0.489])
    const tipRest = local([1.428, 1.094, 0.416])
    const tipAim = local([1.348, 1.076, 0.455])
    const upperBack = direction(pointing ? [0.4, 0.1, 1] : [0.02, 0.04, 1])
    const lowerBack = direction(pointing ? [-0.24, 0.55, 1] : [0.04, 0.1, 1])
    const aim = direction([-0.84, -0.39, 0.38])
    const handAxis = aim.clone()
    const handBack = direction([0.08, 0.82, 0.57])
    const handFrame = new Matrix4()
    const wristPose = new Vector3(),
      shoulderPose = new Vector3(),
      offset = new Vector3()
    const hinge = new Vector3().crossVectors(handAxis, handBack).normalize()
    const rotated = new Vector3()
    return (reach, breath) => {
      shoulderPose.copy(start).applyMatrix4(b[2])
      elbowPose.copy(elbowRest)
      wristPose.copy(wristRest)
      if (pointing) {
        elbowPose.lerp(elbowAim, reach)
        elbowPose.y += 0.007 * breath
        handAxis.copy(aim)
        handAxis.y += 0.027 - 0.094 * reach
        frame(handFrame, handAxis.normalize(), handBack)
        wristPose.copy(tipRest).lerp(tipAim, reach).sub(offset.copy(hand.handTip).applyMatrix4(handFrame))
        handFrame.setPosition(wristPose).multiply(hand.binding)
        b[id + 2].copy(handFrame)
        // The index lift is relative to the fixed wrist, so it cannot roll the palm.
        offset.fromArray(hand.knuckle).applyMatrix4(handFrame)
        b[26].makeRotationAxis(hinge, 0.12 - 0.12 * reach)
        b[26]
          .setPosition(rotated.copy(offset).applyMatrix4(b[26]).negate().add(offset))
          .multiply(handFrame)
        indexTip.position.copy(hand.tip).applyMatrix4(b[26])
      }
      upper(b[id], shoulderPose, elbowPose, upperBack)
      lower(b[id + 1], elbowPose, wristPose, lowerBack)
      if (!pointing) {
        b[id + 2].copy(b[id + 1])
        b[25].copy(b[id + 2])
      }
      anchor.position.copy(shoulderTop).applyMatrix4(b[2])
    }
  })

  const feet = body.legs.map(({ d, hip, knee, ankle, thigh }) => {
    const x = d < 0 ? 1.805 : 2.046
    const z = d < 0 ? -0.437 : -0.367
    const root = point(hip)
    const lower = limb(point(knee), point(ankle))
    const upper = limb(root, point(knee))
    const end = local([x, terrain(x, z) + 0.084, z])
    const joint = local([x + 0.014 * d, terrain(x, z) + 0.507, z + 0.032])
    const foot = new Matrix4().makeRotationY(0.31 + d * 0.135)
    const offset = point(ankle).applyMatrix4(foot).negate().add(end)
    foot.setPosition(offset)
    const { position, joints } = o.geometry.attributes
    const probe = new Vector3()
    let gap = Infinity
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) !== thigh + 2 || joints.getY(i) !== thigh + 2) continue
      probe.fromBufferAttribute(position, i).applyMatrix4(foot).applyMatrix4(localWorld)
      const floor = w.ground
        ? terrainY(w.ground, probe.x, probe.z)
        : parent.getWorldPosition(new Vector3()).y
      gap = Math.min(gap, probe.y - floor)
    }
    const lift = 0.002 - gap
    foot.setPosition(offset.addScaledVector(localUp, lift))
    end.addScaledVector(localUp, lift)
    const a = new Matrix4()
    const c = new Matrix4()
    upper(a, root, joint, forward)
    lower(c, joint, end, forward)
    return () => {
      b[thigh].copy(a)
      b[thigh + 1].copy(c)
      b[thigh + 2].copy(foot)
    }
  })

  // The portrait keeps the parted lips, thin lids and weathered ochre planes
  // of the foreground figure in the painted group.
  b[27].elements.splice(0, 4, 0.37, -0.29, -0.32, -0.09)
  b[27].elements.splice(11, 5, -2, 0.29, 0.28, -0.12, 3.5)
  b[30].elements.splice(0, 8, -0.16, -0.38, 0.38, 0.25, 0.19, 0.29, -0.4, -0.25)
  function pose(t) {
    const at = MathUtils.euclideanModulo(t, period)
    const reach = pulse(at, 0.92, 2.3, 2.58, 4.38)
    const breath = pulse(at, 1.62, 2.6, 2.7, 4.52)
    const settle = pulse(at, 4.6, 5.28, 5.64, 6.93)
    const eyelid = pulse(at, 4.93, 5.018, 5.063, 5.24)
    b[31].elements[7] = 0.54 * breath - 0.16 * settle
    b[27].elements[10] = 0.17 + 0.48 * reach
    pivot(b[2], b[0], chest, 0.055 + 0.037 * reach - 0.014 * settle, -0.046 + 0.055 * reach, 0.035)
    pivot(
      b[3],
      b[2],
      neck,
      0.299 + 0.067 * reach - 0.084 * breath,
      0.309 - 0.101 * reach,
      -0.129 + 0.031 * reach
    )
    expression(
      b,
      face,
      eyelid,
      -0.36 - 0.17 * reach,
      -0.67,
      -0.24 + 0.25 * breath,
      -0.6,
      0.6 + 0.4 * breath,
      0.57,
      0.26
    )
    b[11].makeTranslation(0, -face.h * (0.028 + 0.093 * breath), 0.002 * breath)
    b[11].premultiply(face.frame).premultiply(b[face.slot]).multiply(face.inverse)
    for (const move of arms) move(reach, breath)
    for (const plant of feet) plant()
    source.position.copy(lips).applyMatrix4(b[11])
    source.vibration = breath
  }

  actor.update = (_, t) => pose(t)
  ;(w.afterHands ??= []).push(pose)
  pose(0)
  fairShoulders(o, body, b)
  return o
}
