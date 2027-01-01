import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { fairShoulders } from './shoulders.js'
import { Float32BufferAttribute, MathUtils, Matrix3, Matrix4, Vector3 } from 'three'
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

const point = (p) => new Vector3(...p)
const front = new Vector3(0, 0, 1)
const bell = (x) => Math.exp(-x * x)
const { lerp, smoothstep } = MathUtils
const period = 7.2
const ochre = 0xbb8d69

function frame(out, axis, back) {
  const across = new Vector3().crossVectors(axis, back).normalize()
  return out.makeBasis(across, axis, new Vector3().crossVectors(across, axis))
}

function bone(from, to) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const rest = frame(new Matrix4(), axis.normalize(), front).transpose()
  const next = new Vector3()
  const shift = new Vector3()
  const scale = new Vector3(1, 1, 1)
  return (matrix, a, b, back) => {
    next.subVectors(b, a)
    scale.y = next.length() / length
    frame(matrix, next.normalize(), back).scale(scale).multiply(rest)
    matrix.setPosition(shift.copy(from).applyMatrix4(matrix).negate().add(a))
  }
}

function palm(m, { d, elbow, wrist, id }) {
  const start = m.shapes.length
  const axis = point(wrist).sub(point(elbow)).normalize()
  const rest = frame(new Matrix4(), axis, front).setPosition(...wrist)
  const thumb = d
  const skin = color(ochre)
  const flushed = color(0x995a42)
  const light = color(0xd9ad81)
  const wristTone = color(0xcba986)
  const pigment = (x, y, z) => {
    const dorsal = smoothstep(z, 0, 0.019)
    const cords = bell((y - 0.05) / 0.038) * (0.5 + 0.5 * Math.cos(398 * x + 21 * y))
    const joints = bell((y - 0.081) / 0.018)
    return skin
      .clone()
      .lerp(wristTone, 0.79 * (1 - smoothstep(y, -0.014, 0.052)))
      .lerp(light, 0.21 * dorsal * cords)
      .lerp(flushed, 0.17 * joints)
  }
  sweep(
    m,
    [
      [0, -0.029, 0, 0.022, 0.02],
      [0, -0.009, 0, 0.023, 0.021],
      [0, 0.009, 0.001, 0.026, 0.021],
      [0.002 * thumb, 0.032, -0.001, 0.033, 0.02],
      [0.003 * thumb, 0.056, -0.003, 0.039, 0.018],
      [0, 0.078, 0, 0.041, 0.016],
      [-0.002 * thumb, 0.091, 0.001, 0.035, 0.011],
      [-0.003 * thumb, 0.096, 0, 0.027, 0.003],
    ],
    pigment,
    m.world.cpu ? 11 : 18
  )
  nativePalm(m.shapes[start], casting(m), m.world.cpu ? 11 : 18, d)
  for (let j = 0; j < 4; j++) {
    const root = thumb * (0.027 - 0.0185 * j)
    const fan = thumb * [0.027, 0.009, -0.008, -0.025][j]
    const length = [0.088, 0.103, 0.092, 0.073][j]
    const origin = 0.085 - 0.005 * Math.abs(j - 1)
    digit(
      m,
      (t) => [
        root + fan * (0.44 * t + 0.56 * t * t),
        origin + length * (t - 0.065 * t ** 3),
        0.002 + 0.005 * Math.sin(Math.PI * t) - (0.014 + j * 0.006) * t * t,
      ],
      0.0111 - 0.0006 * j,
      ochre,
      [0, 0, 1],
      0.86,
      1,
      j + 1
    )
  }
  m.oval([0.023 * thumb, 0.035, -0.009], [0.022, 0.028, 0.015], pigment, [0, 0, -0.38 * thumb], 16)
  digit(
    m,
    (t) => [thumb * (0.024 + 0.06 * t - 0.008 * t ** 3), 0.037 + 0.072 * t, -0.002 - 0.022 * t * t],
    0.014,
    ochre,
    [0.57 * thumb, 0, 1],
    0.86,
    1,
    0
  )
  assign(m, start, id + 2)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(rest)
  return rest.invert()
}

function reverse(g) {
  const a = g.index.array
  for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]
  g.computeVertexNormals()
}

function openMouth(m, face) {
  const first = m.shapes.length
  const rim = (t, lower) => {
    const arch = Math.max(0, 1 - t * t) ** 0.78
    const y = -0.5 - 0.024 * t + arch * (lower ? -0.159 : 0.029 + 0.02 * Math.cos(5 * t))
    return [0.195 * t, y, 0.755 - 0.088 * t * t - (lower ? 0.005 : 0)]
  }
  const inner = ribbon(
    m,
    24,
    8,
    (t, v) => {
      const [x, bottom, low] = rim(t, true)
      const [, top, high] = rim(t, false)
      return [x, lerp(bottom, top, v), lerp(low, high, v) - (1 - t * t) * 0.044 * Math.sin(Math.PI * v)]
    },
    (_, y) => color(0x30140f).lerp(color(0x884334), 0.72 * bell((y + 0.644) / 0.036))
  )
  reverse(inner)
  bind(inner, 3, 11, (_x, _y, _z, i) => 1 - Math.floor(i / 25) / 8)
  for (const lower of [false, true]) {
    const lip = ribbon(
      m,
      24,
      7,
      (t, v) => {
        const [x, y, z] = rim(t, lower)
        const arch = Math.max(0, 1 - t * t) ** 0.7
        return [
          x,
          y + arch * v * (lower ? -0.068 : 0.062 + 0.023 * bell((Math.abs(t) - 0.36) / 0.23)),
          lerp(z, (lower ? 0.697 : 0.719) - 0.085 * t * t, v) + arch * 0.027 * Math.sin(Math.PI * v),
        ]
      },
      (_x, _y, _z, i) =>
        color(lower ? 0xad6b4d : 0x7e4b33).lerp(color(ochre), (Math.floor(i / 25) / 7) ** 2)
    )
    if (!lower) reverse(lip)
    bind(lip, 11, 3, lower ? (x) => smoothstep(Math.abs(x), 0.084, 0.195) : 1)
  }
  m.oval([0, -0.486, 0.729], [0.119, 0.022, 0.022], 0xcdad8a, [0, 0, -0.08], 17)
  assign(m, first, 3)
  for (const g of m.shapes.slice(first)) {
    g.scale(face.h * 1.014, face.h, face.h).applyMatrix4(face.frame)
  }
}

function finishSkin(o, details) {
  const old = o.geometry
  const g = old.clone()
  const { position, joints, color: pigment } = g.attributes
  const { face, arms, pelvis } = o.actor.body
  const sockets = arms.map(({ shoulder, elbow, id }) => ({
    centre: point(shoulder),
    along: point(elbow).sub(point(shoulder)).normalize(),
    id,
  }))
  const p = new Vector3()
  const delta = new Vector3()
  const dye = new Vector3()
  const copper = new Vector3(0.65, 0.38, 0.22)
  const idx = g.index.array
  const surface = []
  const discard = (i) => {
    const a = joints.getX(i),
      b = joints.getY(i)
    return a === 15 || a === 18 || a === 12 || ((a === 3 || a === 11) && b === 10)
  }
  for (let i = 0; i < idx.length; i += 3) {
    if (!discard(idx[i]) && !discard(idx[i + 1]) && !discard(idx[i + 2])) {
      surface.push(idx[i], idx[i + 1], idx[i + 2])
    }
  }
  g.setIndex(surface)
  for (let i = 0; i < position.count; i++) {
    const a = joints.getX(i),
      b = joints.getY(i)
    p.fromBufferAttribute(position, i)
    const brush = 0.044 * Math.sin(71 * p.x + 119 * p.y) * Math.cos(102 * p.z - 23 * p.y)
    const warm = 0.047 * Math.sin(19 * p.y + 29 * p.x) * Math.sin(17 * p.z - 12 * p.y)
    let stain = 0.19 + warm
    const head = a >= 3 && a <= 12
    const hair = a === 3 && b === 2
    if (head) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const forward = smoothstep(p.z, 0.28, 0.64)
      if (hair) {
        const lock = smoothstep(-p.y, 0.36, 0.94)
        p.y += 0.15 * lock
        p.z += 0.075 * lock
        const fringe = forward * bell((p.y - 0.59) / 0.31)
        p.y -= 0.045 * fringe * (1 + 0.73 * Math.cos(8 * p.x))
      } else {
        const cheek = forward * bell((Math.abs(p.x) - 0.36) / 0.157) * bell((p.y + 0.18) / 0.138)
        stain += 0.11 * cheek
        if (a === 3 && b === 3) {
          // Carve space behind the open lips while preserving the nose and chin.
          const aperture = bell((p.x / 0.171) ** 3) * bell(((p.y + 0.568) / 0.117) ** 3)
          p.z -= 0.151 * forward * aperture
        }
      }
      position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
    } else {
      for (const { centre, along, id } of sockets) {
        if (b !== id && a !== id) continue
        delta.copy(p).sub(centre)
        if (delta.lengthSq() < 0.024)
          joints.setXYZ(i, 2, id, 255 * smoothstep(delta.dot(along), -0.064, 0.147))
      }
      if (a <= 2) stain += 0.13 * bell((p.y - pelvis - 0.32) / 0.25) * (0.49 - 0.47 * Math.cos(26 * p.x))
    }
    if (!hair) {
      dye.fromBufferAttribute(pigment, i)
      const tone = dye.x
      dye.lerp(delta.copy(copper).multiplyScalar(tone), stain).multiplyScalar(0.93 + brush)
      pigment.setXYZ(i, dye.x, dye.y, dye.z)
    }
  }
  g.computeVertexNormals()
  for (const part of details) {
    part.setAttribute(
      'art',
      new Float32BufferAttribute(new Float32Array(3 * part.attributes.position.count), 3)
    )
  }
  o.geometry = mergeGeometries([g, ...details])
  o.geometry.sitter = old.sitter
}

export function leafFolds(w, parent) {
  const u = 1447
  const v = 740
  const o = person(w, u, v, 1, 0.047, 'stand', 1, base(u, v) + 1, 0, 0, false, true)
  if (w.poses.get('stand1m') === o) w.poses.set('stand1m', o.clone(false))
  const actor = o.actor
  const { b, body } = actor
  const { face } = body
  actor.trackMount = true
  o.name = 'Певчий со скрещёнными руками'
  parent.add(o)
  parent.updateWorldMatrix(true, false)
  const inverseParent = parent.matrixWorld.clone().invert()
  const terrain = (x, z) => {
    const p = parent.localToWorld(new Vector3(x, 0, z))
    if (w.ground) p.y = terrainY(w.ground, p.x, p.z)
    return p.applyMatrix4(inverseParent).y
  }
  const ground = terrain(2.79, -1.67)
  o.position.set(2.79, ground, -1.79)
  o.scale.set(1.28, (2.85 - ground) / face.origin[1], 1.17)
  o.updateMatrix()
  const inverse = o.matrix.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const world = new Matrix4().multiplyMatrices(parent.matrixWorld, o.matrix)
  const worldInverse = new Matrix3().setFromMatrix4(world.clone().invert())
  const details = new Model(w, u, v, 'Скрещённые руки и раскрытые губы')
  const arms = body.arms.map((arm) => {
    const { d, id, shoulder, elbow, wrist, finger } = arm
    const left = d > 0
    const bindFrame = palm(details, arm)
    const from = point(shoulder)
    const upper = bone(from, point(elbow))
    const lower = bone(point(elbow), point(wrist))
    const root = new Vector3()
    const joint = new Vector3()
    const end = new Vector3()
    const elbowRest = local(left ? [3.032, 2.008, -1.597] : [2.496, 1.968, -1.578])
    const elbowOpen = local(left ? [3.067, 2.029, -1.605] : [2.453, 1.989, -1.578])
    const wristRest = local(left ? [2.667, 2.132, -1.535] : [2.791, 2.016, -1.373])
    const wristOpen = local(left ? [2.664, 2.142, -1.488] : [2.823, 2.043, -1.355])
    const upperBack = direction(left ? [-0.13, 0.18, 1] : [0.1, 0.03, 1])
    const lowerBack = direction(left ? [0.11, 0.09, 1] : [0.01, 0.13, 1])
    const long = direction(left ? [-0.58, 0.78, -0.03] : [0.91, 0.12, 0.045])
    const back = direction(left ? [-0.12, -0.11, 1] : [0.13, 0.12, 1])
    const palmAxis = new Vector3()
    return (arrival) => {
      root.copy(from).applyMatrix4(b[2])
      joint.copy(elbowRest).lerp(elbowOpen, arrival)
      end.copy(wristRest).lerp(wristOpen, arrival)
      upper(b[id], root, joint, upperBack)
      lower(b[id + 1], joint, end, lowerBack)
      palmAxis.copy(long)
      palmAxis.y += (left ? 0.063 : 0.038) * arrival
      frame(b[id + 2], palmAxis.normalize(), back)
        .setPosition(end)
        .multiply(bindFrame)
      b[finger].copy(b[id + 2])
    }
  })
  openMouth(details, face)
  finishSkin(o, details.shapes)

  const feet = body.legs.map(({ d, hip, knee, ankle, thigh }) => {
    const x = d < 0 ? 2.674 : 2.906
    const z = d < 0 ? -1.747 : -1.781
    const floor = terrain(x, z)
    const root = point(hip)
    const joint = local([x + d * 0.013, floor + 0.747, z + 0.043])
    const end = local([x, floor + 0.136, z])
    const foot = new Matrix4().makeRotationY(d < 0 ? -0.32 : 0.21)
    const shift = point(ankle).applyMatrix4(foot).negate().add(end)
    foot.setPosition(shift)
    const { position, joints } = o.geometry.attributes
    const probe = new Vector3()
    let gap = Infinity
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) !== thigh + 2 || joints.getY(i) !== thigh + 2) continue
      probe.fromBufferAttribute(position, i).applyMatrix4(foot).applyMatrix4(world)
      gap = Math.min(
        gap,
        probe.y - (w.ground ? terrainY(w.ground, probe.x, probe.z) : parent.matrixWorld.elements[13])
      )
    }
    const lift = new Vector3(0, 0.002 - gap, 0).applyMatrix3(worldInverse)
    foot.setPosition(shift.add(lift))
    end.add(lift)
    const top = new Matrix4()
    const calf = new Matrix4()
    bone(root, point(knee))(top, root, joint, front)
    bone(point(knee), point(ankle))(calf, joint, end, front)
    return () => {
      b[thigh].copy(top)
      b[thigh + 1].copy(calf)
      b[thigh + 2].copy(foot)
    }
  })

  b[27].elements.splice(0, 4, 0.19, -0.38, 0.17, -0.12)
  b[27].elements.splice(11, 5, -2, 0.5, 0.02, -0.11, 3.1)
  b[30].elements.splice(0, 8, -0.09, -0.2, 0.27, 0.06, 0.11, 0.36, -0.23, 0.09)
  const chest = [body.hips, body.pelvis + 0.329, 0]
  const neck = [face.origin[0], body.pelvis + 0.585, face.origin[2] - 0.022]
  const skull = face.frame
    .clone()
    .scale(new Vector3(1.032, 0.811, 1.012))
    .multiply(face.inverse)
  const lips = point([0, -0.52 * face.h, 0.78 * face.h]).applyMatrix4(face.frame)
  const source = resonator(w, 'foldsCry', o, lips.toArray())

  function pose(t) {
    const at = MathUtils.euclideanModulo(t, period)
    const early = pulse(at, 0.47, 1.94, 2.34, 4.28)
    const cry = pulse(at, 5.65, 6.56, 6.61, 7.16)
    const startle = pulse(at, 5.88, 6.48, 6.67, 7.18)
    const closed = pulse(at, 3.91, 3.99, 4.025, 4.17)
    b[31].elements[7] = 0.22 * early + 0.52 * cry
    b[27].elements[10] = 0.14 + 0.41 * cry
    pivot(b[2], b[0], chest, 0.035 - 0.057 * startle, -0.065 + 0.057 * startle, 0.019, 0, 0.041)
    pivot(
      b[3],
      b[2],
      neck,
      0.041 - 0.156 * startle,
      -0.54 + 0.23 * startle,
      -0.073 + 0.086 * startle,
      0,
      -0.041
    )
    b[3].multiply(skull)
    expression(
      b,
      face,
      closed,
      -0.28 + 0.59 * startle,
      -0.19 + 0.44 * startle,
      0.18 + 0.67 * cry,
      -0.61 + 0.24 * early,
      0.43 + 0.57 * cry,
      0.105 - 0.09 * cry,
      0.27
    )
    b[11].makeTranslation(0, -face.h * (0.016 + 0.04 * early + 0.11 * cry), 0.001 * cry)
    b[11].premultiply(face.frame).premultiply(b[3]).multiply(face.inverse)
    for (const fold of arms) fold(startle)
    for (const plant of feet) plant()
    source.position.copy(lips).applyMatrix4(b[11])
    source.vibration = 0.13 * early + 0.87 * cry
  }
  actor.update = (_, t) => pose(t)
  ;(w.afterHands ??= []).push(pose)
  pose(0)
  fairShoulders(o, body, b)
  return o
}
