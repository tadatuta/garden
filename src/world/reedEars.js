import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { color } from '../paint.js'
import { expression } from './acting.js'
import { resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { base } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'

const period = 9.6
const sigh = 4.85
const point = (p) => new Vector3(...p)
const front = new Vector3(0, 0, 1)
const up = new Vector3(0, 1, 0)

function basis(matrix, direction, normal) {
  const across = new Vector3().crossVectors(direction, normal).normalize()
  return matrix.makeBasis(across, direction, new Vector3().crossVectors(across, direction))
}

function bone(from, direction, normal) {
  const rest = basis(new Matrix4(), direction, normal).transpose()
  const axis = new Vector3(),
    stretch = new Vector3(1, 1, 1),
    offset = new Vector3()
  return (out, start, end, facing, restLength = 0) => {
    axis.subVectors(end, start)
    stretch.y = restLength ? axis.length() / restLength : 1
    basis(out, axis.normalize(), facing).scale(stretch).multiply(rest)
    out.setPosition(offset.copy(from).applyMatrix4(out).negate().add(start))
  }
}

function segment(from, to, normal) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const place = bone(from, axis.normalize(), normal)
  return (out, start, end, facing) => place(out, start, end, facing, length)
}

// The bind mesh has the continuous hip and shoulder seams. Fair the bends
// after folding, then carry those same sections with the moving bones.
function fairFolds(o, b, hinges) {
  const g = o.geometry.clone()
  g.sitter = o.geometry.sitter
  const { position, normal, joints, color: pigment } = g.attributes
  const bent = position.clone()
  const skin = new Matrix4(),
    v = new Vector3(),
    p = new Vector3(),
    average = new Vector3()
  const dark = color(0x8b5b48),
    light = color(0xdab598),
    tint = color(0xffffff)
  const nodes = new Map()
  for (let i = 0; i < position.count; i++) {
    const a = joints.getX(i),
      c = joints.getY(i),
      f = joints.getZ(i) / 255
    p.fromBufferAttribute(position, i)
    for (let j = 0; j < 16; j++) skin.elements[j] = MathUtils.lerp(b[a].elements[j], b[c].elements[j], f)
    bent.setXYZ(i, ...v.copy(p).applyMatrix4(skin))
    const gain = hinges.reduce((n, { at, radius, end }) => {
      if (a > 3 && c > 3 && a !== end && c !== end && a !== end - 1 && c !== end - 1) return n
      if ((a >= 3 && a <= 12) || (c >= 3 && c <= 12)) return n
      return Math.max(n, 1 - MathUtils.smoothstep(p.distanceTo(at), radius * 0.35, radius))
    }, 0)
    if (gain > 0)
      nodes.set(i, { gain, inverse: skin.clone().invert(), adjacent: new Set(), next: new Vector3() })
    // Umber underpaint in the tucked abdomen and the unlit sides of the calves.
    const shadow = MathUtils.smoothstep(-v.x, -0.21, 0.25)
    const flecks = Math.sin(84 * p.y - 17 * p.x + 54 * p.z) * Math.cos(96 * p.z + 31 * p.y)
    const stroke = Math.sin(36 * p.z + 7 * p.y + 2 * Math.sin(p.x * 29))
    tint.fromBufferAttribute(pigment, i)
    const skinTone = MathUtils.smoothstep(tint.r, 0.4, 0.62)
    const hair = a === 3 && c === 2
    tint
      .lerp(dark, skinTone * (0.11 * shadow + Math.max(0, -stroke) * 0.065))
      .lerp(light, skinTone * Math.max(0, stroke) * 0.075)
      .multiplyScalar((hair ? 0.79 : 0.97) + 0.044 * flecks)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  const index = g.index.array
  for (let i = 0; i < index.length; i += 3)
    for (let corner = 0; corner < 3; corner++)
      nodes
        .get(index[i + corner])
        ?.adjacent.add(index[i + ((corner + 1) % 3)])
        .add(index[i + ((corner + 2) % 3)])
  for (const step of [0.65, -0.28, 0.65, -0.28, 0.56, -0.24, 0.51]) {
    for (const [i, { gain, adjacent, next }] of nodes) {
      average.set(0, 0, 0)
      for (const j of adjacent) average.add(v.fromBufferAttribute(bent, j))
      next.fromBufferAttribute(bent, i)
      if (adjacent.size) next.lerp(average.divideScalar(adjacent.size), gain * step)
    }
    for (const [i, { next }] of nodes) bent.setXYZ(i, ...next)
  }
  const surface = new BufferGeometry().setIndex(g.index).setAttribute('position', bent)
  surface.computeVertexNormals()
  for (const [i, { gain, inverse }] of nodes) {
    position.setXYZ(i, ...p.fromBufferAttribute(bent, i).applyMatrix4(inverse))
    v.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    p.fromBufferAttribute(normal, i)
      .lerp(v, MathUtils.smoothstep(gain, 0, 0.55))
      .normalize()
    normal.setXYZ(i, ...p)
  }
  o.geometry = g
}

export function reedEars(w, parent) {
  const u = 1643,
    v = 697,
    scale = 2.14
  const o = person(w, u, v, scale, Math.PI / 2, 'bend', 5, base(u, v) + 1, 0, 0, false, true)
  const { b, body, id } = o.actor
  const { face, pelvis, hips } = body
  const support = [hips, pelvis, 0]
  o.name = 'Скорчившийся у шалмея'
  o.actor.trackMount = true
  o.scale.setScalar(scale)
  parent.add(o)
  parent.updateWorldMatrix(true, false)
  const worldToParent = parent.matrixWorld.clone().invert()
  const ground = (x, z) => {
    const p = new Vector3(x, 0, z).applyMatrix4(parent.matrixWorld)
    p.y = terrainY(w.ground, p.x, p.z)
    return p.applyMatrix4(worldToParent).y
  }
  o.position.set(2.83, ground(3.24, -1.39) + 1.14, -1.39)
  o.position.sub(point(support).applyQuaternion(o.quaternion).multiplyScalar(scale))
  o.updateMatrix()
  const inverse = o.matrix.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const head = new Matrix4()
  const neck = [face.origin[0], face.origin[1] - 0.074, face.origin[2] - 0.065]
  const lips = new Vector3(0, -0.499 * face.h, 0.74 * face.h)
  const source = resonator(w, 'earsBreath', o, lips.toArray())
  const reed = w.resonators.reed
  const hinges = []

  const arms = body.arms.map(({ shoulder, elbow, wrist, knuckle, id, finger, d }) => {
    const near = d < 0
    const start = point(shoulder)
    const elbowSide = near ? -0.862 : -1.923
    const elbowX = near ? 3.52 : 3.77
    const joint = local([elbowX, ground(elbowX, elbowSide) + (near ? 1.26 : 1.13), elbowSide])
    const handAxis = point(wrist).sub(point(elbow)).normalize()
    const palm = new Vector3(-d, 0, 0.18)
    palm
      .addScaledVector(handAxis, -handAxis.dot(palm))
      .normalize()
      .applyAxisAngle(handAxis, -0.07 * d)
    const upper = segment(start, point(elbow), front)
    const lower = segment(point(elbow), point(wrist), front)
    const hand = bone(point(wrist), handAxis, palm)
    const bend = new Vector3(),
      axis = new Vector3(),
      inward = new Vector3()
    const root = new Vector3(),
      e = new Vector3(),
      end = new Vector3(),
      tip = new Vector3()
    const raised = new Vector3(0.04, 1, -0.57).normalize()
    const normal = new Vector3(-d, 0, 0)
    const ear = new Vector3(d * 0.745, 0.004, -0.055).multiplyScalar(face.h)
    const a = new Vector3(),
      c = new Vector3(),
      pole = new Vector3(),
      flexor = new Vector3()
    hinges.push({ at: start, radius: 0.172, end: id }, { at: point(elbow), radius: 0.149, end: id + 1 })

    return (press, tremor) => {
      root.copy(start).applyMatrix4(b[2])
      e.copy(joint)
      e.x += d * (0.015 * (1 - press) + 0.003 * tremor)
      e.y += 0.018 * press
      axis.copy(raised).transformDirection(head)
      inward.copy(normal).transformDirection(head)
      end
        .copy(ear)
        .applyMatrix4(head)
        .addScaledVector(inward, -0.04 - 0.013 * (1 - press))
      end.addScaledVector(axis, -0.054)
      tip.copy(end).add(axis)
      a.subVectors(e, root).normalize()
      c.subVectors(end, e).normalize()
      pole.crossVectors(a, c).normalize()
      upper(b[id], root, e, flexor.crossVectors(pole, a))
      lower(b[id + 1], e, end, flexor.crossVectors(pole, c))
      hand(b[id + 2], end, tip, inward)
      bend.fromArray(knuckle).applyMatrix4(b[id + 2])
      pivot(b[finger], b[0], bend.toArray(), 0, 0, d * (0.035 + 0.116 * press)).multiply(b[id + 2])
    }
  })

  const legs = body.legs.map(({ hip, knee, ankle, thigh, d }) => {
    const near = d < 0
    const x = near ? 2.94 : 3.31
    const z = near ? -1.11 : -1.68
    const toeX = near ? 3.26 : 3.66
    const toeZ = z + (near ? 0.054 : -0.039)
    const y = ground(x, z)
    const toeY = ground(toeX, toeZ)
    const kneeX = near ? 3.62 : 3.98
    const kneeZ = z + (near ? 0.038 : -0.036)
    const joint = local([kneeX, ground(kneeX, kneeZ) + (near ? 0.77 : 0.73), kneeZ])
    // Match each sole to the cross-slope at the metatarsal pads.
    const heel = scale * 0.079 + (near ? 0.014 : 0.018)
    const end = local([x, y + heel, z])
    const start = point(hip)
    const upper = segment(start, point(knee), front)
    const lower = segment(point(knee), point(ankle), front)
    const foot = bone(point(ankle), front, up)
    const ahead = local([toeX, toeY + heel, toeZ])
    const root = new Vector3(),
      a = new Vector3(),
      c = new Vector3(),
      pole = new Vector3(),
      facing = new Vector3()
    foot(b[thigh + 2], end, ahead, up)
    hinges.push({ at: point(knee), radius: 0.149, end: thigh + 1 })
    return () => {
      root.copy(start).applyMatrix4(b[1])
      a.subVectors(joint, root).normalize()
      c.subVectors(end, joint).normalize()
      pole.crossVectors(a, c).normalize()
      upper(b[thigh], root, joint, facing.crossVectors(a, pole))
      lower(b[thigh + 1], joint, end, facing.crossVectors(c, pole))
    }
  })

  // Drawn cheeks, a sloped brow and short ash-brown hair at the temples.
  b[27].elements.splice(0, 4, 0.91, -0.25, -0.34, -0.1)
  b[27].elements[11] = -2
  b[30].elements.splice(0, 8, -0.21, -0.37, -0.48, 0.19, 0.33, 0.47, -0.41, -0.22)
  b[30].elements[9] = -0.67

  function pose(t) {
    const at = MathUtils.euclideanModulo(t, period)
    const press = pulse(at, 1.74, 2.4, 4.5, 5.13)
    const out = pulse(at, sigh - 0.05, sigh + 0.22, sigh + 0.49, sigh + 1.18)
    const ring = MathUtils.smoothstep(reed.vibration ?? 0, 0.05, 0.75)
    const air = 0.15 * Math.sin(t * 2.11) + 0.45 * press - 0.41 * out
    const tremor = ring * Math.sin(21.8 * t) + 0.22 * Math.sin(14.3 * t)
    b[31].elements[7] = air
    b[27].elements[10] = 0.23 + 0.64 * press + 0.14 * ring
    pivot(b[1], b[0], support, 0.047, 0.096, 0, 0, -0.013 * press)
    pivot(b[2], b[1], support, 0.138 + 0.021 * press + 0.013 * air, -0.086, -0.04, 0, 0.011 * air)
    pivot(b[3], b[2], neck, -0.06 + 0.07 * press - 0.062 * out + 0.006 * tremor, -0.55, 0.025)
    head.multiplyMatrices(b[3], face.frame)
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.16 + 0.69 * press),
      0.07,
      -0.48,
      -0.25 - 0.48 * press,
      -0.5 - 0.21 * press,
      0.075 + 0.51 * out,
      0.4 + 0.48 * ring,
      -0.21
    )
    for (const arm of arms) arm(press, tremor)
    for (const leg of legs) leg()
    source.position.copy(lips).applyMatrix4(head)
  }

  pose(0)
  fairFolds(o, b, hinges)
  o.actor.update = (_, t) => pose(t)
  // Replant the palms after the shared clearance pass measures the crowd.
  w.afterHands ??= []
  w.afterHands.push(pose)
  return o
}
