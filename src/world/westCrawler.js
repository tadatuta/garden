import { BufferAttribute, MathUtils, Matrix4, Ray, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { casting } from './cast.js'
import { foot } from './extremities.js'
import { terrainY } from './grove.js'
import { individuality } from './individuality.js'
import { height } from './map.js'
import { nativeDigit } from './nativeHand.js'
import { nativeSpan } from './nativeSpan.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { assign, bind, pivot, pulse } from './rig.js'
import { blend, placeParts, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'
import { domeAnchor, domePoint } from './westDome.js'

const period = 18.64,
  sighAt = 12.17,
  heading = 0.91,
  skin = 0xb49a78,
  umber = color(0x755b42),
  ochre = color(0xd3b290),
  hide = color(0xa66b50),
  rust = color(0x713529),
  nail = color(0x60392a)
const rest = new Matrix4()
const bindSpace = new Matrix4().makeRotationY(-heading)
const into = (p) => new Vector3(...p).applyMatrix4(bindSpace).toArray()
const point = (a, b, t, r, h) => [...blend(a, b, t), r, h]

// Each shape uses the shell's coordinates during sculpting. Solve the supports
// on the same triangulated ground that the player's capsule walks over.
function groundAt(w, shell) {
  const p = new Vector3()
  return (x, z) => {
    p.set(x, 0, z).applyMatrix4(shell.matrixWorld)
    return (w.ground ? terrainY(w.ground, p.x, p.z) : height(p.x, p.z)) - shell.position.y
  }
}

function clearance(position, start, stop, terrain) {
  let low = Infinity
  for (let i = start; i < stop; i++)
    low = Math.min(low, position.getY(i) - terrain(position.getX(i), position.getZ(i)))
  return low
}

function hindLeg(m, d, hip, knee, ankle, terrain) {
  const near = d < 0
  const id = near ? 19 : 22
  const n = m.world.cpu ? 20 : 32
  const rows = [
    point(hip, knee, -0.14, 0.002, 0.002),
    point(hip, knee, -0.04, 0.087, 0.091),
    point(hip, knee, 0.16, 0.111, 0.106),
    point(hip, knee, 0.36, 0.103, 0.106),
    point(hip, knee, 0.59, 0.084, 0.087),
    point(hip, knee, 0.77, 0.072, 0.076),
    point(hip, knee, 0.9, 0.068, 0.072),
    [...knee, 0.069, 0.073],
    point(knee, ankle, 0.075, 0.064, 0.067),
    point(knee, ankle, 0.19, 0.065, 0.067),
    point(knee, ankle, 0.32, 0.069, 0.07),
    point(knee, ankle, 0.47, 0.066, 0.064),
    point(knee, ankle, 0.65, 0.056, 0.055),
    point(knee, ankle, 0.79, 0.044, 0.043),
    point(knee, ankle, 0.94, 0.037, 0.037),
    [...ankle, 0.041, 0.035],
    point(knee, ankle, 1.086, 0.029, 0.021),
    point(knee, ankle, 1.15, 0.002, 0.002),
  ]
  const base = color(skin)
  const leg = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const t = ((i % n) * TAU) / n
      const j = Math.floor(i / n)
      const tibia = (0.5 + 0.5 * Math.cos(t - 0.29)) ** 8
      const glaze = 0.24 * Math.sin(t) + 0.13 * Math.cos(t) - 0.09 * Math.sin(3 * t + j * 0.49)
      return base
        .clone()
        .lerp(umber, clamp(0.16 - glaze))
        .lerp(ochre, clamp(glaze + 0.2 * tibia))
    },
    n,
    [0, 0, 1]
  )
  bind(leg, id, id + 1, (_, y, z, i) => MathUtils.smoothstep(i / n, 6.3, 8.8))
  nativeSpan(leg, casting(m), 2, n, 0, 15, 7)

  // Find the load-bearing point on the resampled knee. Its lowest
  // vertex need not be on the lowest ring of the control surface.
  const p = leg.attributes.position
  const centre = new Vector3(...knee)
  const vertex = new Vector3()
  const radius = (i) => vertex.fromBufferAttribute(p, i).distanceTo(centre)
  let gap = Infinity
  for (let i = 0; i < p.count; i++) {
    if (radius(i) > 0.123) continue
    gap = Math.min(gap, vertex.y - terrain(vertex.x, vertex.z))
  }
  const move = 0.0032 - gap
  for (let i = 0; i < p.count; i++)
    p.setY(i, p.getY(i) + move * (1 - MathUtils.smoothstep(radius(i), 0.123, 0.248)))
  knee[1] += move
  leg.computeVertexNormals()

  const start = m.shapes.length
  foot(m, [0, 0, 0], true, d, skin, false)
  placeParts(
    m,
    start,
    ankle,
    [near ? -0.54 : -0.052, near ? 1.47 : 1.91, near ? -0.08 : 0.038],
    [1.04, 1.04, 1.11]
  )
  const sole = m.shapes.slice(start)
  let low = Infinity
  for (const shape of sole) {
    const p = shape.attributes.position
    low = Math.min(low, clearance(p, 0, p.count, terrain))
  }
  // The toes settle on the terrain. Preserve the skinned ankle at the top
  // of the instep while bringing the contact surface to the same triangle.
  for (const shape of sole) {
    const p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const weight = MathUtils.smoothstep(ankle[1] + 0.025 - p.getY(i), 0, 0.054)
      p.setY(i, p.getY(i) + (0.0035 - low) * weight)
    }
    shape.computeVertexNormals()
  }
  assign(m, start, id + 2)
  return { d, thigh: id, hip: into(hip), knee: into(knee), ankle: into(ankle) }
}

function digit(m, palm, dx, dz, length, size, ground, id, index) {
  const n = m.world.cpu ? 12 : 17
  const start = [palm[0] + dx * 0.019, palm[1], palm[2] + dz * 0.019]
  const rows = [
    [0, 0.71],
    [0.13, 1],
    [0.22, 0.97],
    [0.34, 0.84],
    [0.41, 0.91],
    [0.51, 0.75],
    [0.63, 0.7],
    [0.68, 0.75],
    [0.76, 0.59],
    [0.86, 0.47],
    [0.95, 0.3],
    [1, 0.04],
  ]
  const claw = sweep(
    m,
    rows.map(([t, width]) => {
      const bend = 0.018 * Math.sin(Math.PI * t) * t
      const x = start[0] + dx * length * t - dz * bend
      const z = start[2] + dz * length * t + dx * bend
      const h = width * size * 0.82
      const y = MathUtils.lerp(palm[1], ground(x, z) + h + 0.004, MathUtils.smoothstep(t, 0, 0.57))
      return [x, y + 0.014 * Math.sin(Math.PI * t), z, width * size, h]
    }),
    (x, y, z, i) => {
      const t = Math.floor(i / n) / (rows.length - 1)
      const ridge = (Math.cos((TAU * (i % n)) / n) + 1) / 2
      return hide
        .clone()
        .lerp(rust, 0.23 + 0.31 * (1 - ridge))
        .lerp(nail, MathUtils.smoothstep(t, 0.77, 1) * 0.9)
    },
    n,
    [0, 1, 0]
  )
  nativeDigit(
    claw,
    casting(m),
    n,
    index,
    rows.map(([t]) => t)
  )
  bind(claw, id)
}

function foreleg(m, d, shoulder, elbow, wrist, spread, ground) {
  const id = d < 0 ? 13 : 16
  const n = m.world.cpu ? 20 : 30
  const palm = [
    wrist[0] + spread[0] * 0.023,
    ground(wrist[0], wrist[2]) + 0.044,
    wrist[2] + spread[1] * 0.023,
  ]
  const rows = [
    point(shoulder, elbow, -0.26, 0.003, 0.003),
    point(shoulder, elbow, -0.11, 0.046, 0.055),
    [...shoulder, 0.075, 0.071],
    point(shoulder, elbow, 0.23, 0.066, 0.072),
    point(shoulder, elbow, 0.49, 0.057, 0.062),
    point(shoulder, elbow, 0.72, 0.051, 0.055),
    point(shoulder, elbow, 0.91, 0.046, 0.05),
    [...elbow, 0.045, 0.048],
    point(elbow, wrist, 0.14, 0.043, 0.043),
    point(elbow, wrist, 0.34, 0.04, 0.042),
    point(elbow, wrist, 0.56, 0.035, 0.038),
    point(elbow, wrist, 0.73, 0.031, 0.033),
    point(elbow, wrist, 0.91, 0.033, 0.038),
    [...wrist, 0.04, 0.038],
    [...palm, 0.045, 0.028],
    [palm[0] + spread[0] * 0.049, palm[1] - 0.006, palm[2] + spread[1] * 0.049, 0.002, 0.002],
  ]
  const arm = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const t = ((i % n) * TAU) / n
      const j = Math.floor(i / n)
      const scutes = Math.cos((j - 8) * 2.72 + Math.cos(t) * 2.1)
      return hide
        .clone()
        .lerp(rust, 0.25 + 0.195 * Math.sin(t) + (j > 7 ? 0.13 * scutes : 0))
        .lerp(ochre, 0.12 * (1 + Math.cos(t)))
        .multiplyScalar(0.54 + 0.43 * MathUtils.smoothstep(j, 6, 11))
    },
    n,
    [0, 0, 1]
  )
  bind(arm, id, id + 1, (_, y, z, i) => MathUtils.smoothstep(i / n, 6.3, 8.4))
  // Cut at the wrist so nativeSpan joins the SOMA palm directly to the
  // arm. The three long claws and the opposing one retain their spread.
  nativeSpan(arm, casting(m), 0, n, 0, 13, 7)
  const angle = Math.atan2(spread[1], spread[0])
  for (const [i, delta] of [-0.54, 0.06, 0.59, 2.12].entries()) {
    const a = angle + delta * d
    const l = [0.153, 0.208, 0.177, 0.098][i]
    digit(
      m,
      palm,
      Math.cos(a),
      Math.sin(a),
      l,
      [0.019, 0.0208, 0.018, 0.0135][i],
      ground,
      id + 2,
      [1, 2, 3, 0][i]
    )
  }
  return {
    id,
    d,
    finger: d < 0 ? 25 : 26,
    shoulder: into(shoulder),
    elbow: into(elbow),
    wrist: into(wrist),
    knuckle: into(palm),
  }
}

function shoulders(m, hip, chest, neck) {
  const n = m.world.cpu ? 36 : 52
  const base = color(skin)
  const rows = [
    point(hip, chest, -0.31, 0.002, 0.002),
    point(hip, chest, -0.23, 0.102, 0.078),
    point(hip, chest, -0.11, 0.174, 0.134),
    [...hip, 0.195, 0.141],
    point(hip, chest, 0.19, 0.18, 0.137),
    point(hip, chest, 0.36, 0.161, 0.145),
    point(hip, chest, 0.52, 0.163, 0.158),
    point(hip, chest, 0.66, 0.187, 0.172),
    point(hip, chest, 0.81, 0.215, 0.179),
    point(hip, chest, 0.94, 0.227, 0.173),
    [...chest, 0.226, 0.155],
    point(chest, neck, 0.26, 0.168, 0.114),
    point(chest, neck, 0.52, 0.102, 0.084),
    point(chest, neck, 0.72, 0.069, 0.069),
    [...neck, 0.058, 0.061],
    point(chest, neck, 1.13, 0.025, 0.034),
    point(chest, neck, 1.19, 0.002, 0.002),
  ]
  const g = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const t = (TAU * (i % n)) / n
      const j = Math.floor(i / n)
      const furrow = Math.exp(-((Math.sin(t) / 0.14) ** 2)) * Math.max(0, Math.cos(t))
      const light = clamp(0.28 + 0.28 * Math.cos(t) - 0.19 * furrow + 0.05 * Math.sin(j * 2.2 + t * 9))
      return base
        .clone()
        .lerp(ochre, light)
        .lerp(umber, 0.23 - 0.26 * light)
    },
    n,
    [0, 1, 0]
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = (TAU * (i % n)) / n
    const j = Math.floor(i / n)
    const back = Math.max(0, Math.cos(t))
    const ridge = Math.exp(-(((Math.abs(Math.sin(t)) - 0.44) / 0.28) ** 2))
    const blades = 0.018 * Math.exp(-(((j - 8.5) / 2.2) ** 2)) * back * ridge
    const spine = 0.01 * Math.exp(-(((j - 7.2) / 3.5) ** 2)) * back ** 29
    p.setY(i, p.getY(i) + blades - spine)
  }
  g.computeVertexNormals()
  // The two pad centres sit over the loaded shoulder blades.
  const pad = [-1, 1].map((d) => new Vector3().fromBufferAttribute(p, 9 * n + (d < 0 ? n - 3 : 3)))
  nativeSpan(g, casting(m), 4, n, 0, rows.length - 1, null, Math.PI)
  // The moving rib cage carries both supports. Bind the final skin by
  // distance along the spine, keeping the pelvis and nape stationary.
  const axis = new Vector3(...chest).sub(new Vector3(...hip)).normalize()
  const centre = new Vector3(...blend(hip, chest, 0.85))
  const v = new Vector3()
  bind(g, 0, 26, (x, y, z) => {
    const along = v.set(x, y, z).sub(centre).dot(axis)
    return 1 - MathUtils.smoothstep(Math.abs(along), 0.015, 0.305)
  })
  // Fit the lining to the actual dorsal surface between the ridges.
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  const vertices = g.attributes.position
  const index = g.index.array
  for (const seat of pad) {
    ray.origin.copy(seat).setY(1)
    let top = -Infinity
    for (let i = 0; i < index.length; i += 3) {
      a.fromBufferAttribute(vertices, index[i])
      b.fromBufferAttribute(vertices, index[i + 1])
      c.fromBufferAttribute(vertices, index[i + 2])
      if (ray.intersectTriangle(a, b, c, false, v)) top = Math.max(top, v.y)
    }
    seat.y = top
  }
  return pad
}

function padding(w, shell, pad) {
  const m = new Model(w, ...domeAnchor, 'Внутренние опоры панциря')
  for (const [i, p] of pad.entries()) {
    const a = i ? 2.28 : -0.37
    const top = domePoint(0.83, a, -0.018)
    const foot = p.clone().add(new Vector3(0, 0.033, 0))
    const middle = foot.clone().lerp(top, 0.49)
    m.curl([foot.toArray(), middle.toArray(), top.toArray()], [0.031, 0.046, 0.011], 0x6f502e, 17, 12)
    m.oval(foot.toArray(), [0.083, 0.037, 0.069], 0x876c43, [0, heading, 0.1], 19)
  }
  const o = m.place(1, shell.rotation.y, 0, shell.position.y)
  return o
}

export function westCrawler(w, shell) {
  // Keep the original Garden registration between the adjacent kneeling figures.
  const o = person(w, ...domeAnchor, 1, heading, 'kneel', 1)
  const a = o.actor
  o.position.copy(shell.position)
  o.scale.setScalar(1)
  o.updateMatrixWorld()
  shell.updateMatrixWorld()
  const ground = groundAt(w, shell)
  const m = new Model(w, ...domeAnchor, 'Под пятнистым панцирем')

  const hip = [-0.34, 0.476, -0.12]
  const chest = [0.217, 0.624, 0.119]
  const neck = [0.509, 0.561, 0.419]
  const pad = shoulders(m, hip, chest, neck)
  const legs = [
    hindLeg(
      m,
      -1,
      [-0.444, 0.461, 0.023],
      [-0.401, ground(-0.401, 0.523) + 0.081, 0.523],
      [-0.994, ground(-0.994, 0.596) + 0.171, 0.596],
      ground
    ),
    hindLeg(
      m,
      1,
      [-0.236, 0.463, -0.256],
      [-0.091, ground(-0.091, -0.465) + 0.078, -0.465],
      [-0.648, ground(-0.648, -0.539) + 0.1, -0.539],
      ground
    ),
  ]
  const arms = [
    foreleg(
      m,
      -1,
      [0.129, 0.589, 0.279],
      [0.264, 0.295, 0.679],
      [0.133, ground(0.133, 0.942) + 0.079, 0.942],
      [-0.67, 0.74],
      ground
    ),
    foreleg(
      m,
      1,
      [0.324, 0.569, -0.099],
      [0.799, 0.267, -0.219],
      [1.143, ground(1.143, -0.076) + 0.071, -0.076],
      [0.97, 0.243],
      ground
    ),
  ]
  for (const shape of m.shapes) shape.applyMatrix4(bindSpace)

  // Both the face and the pupils turn toward the approaching visitor.
  // Its cranium stays behind the opening even in the close answering glance.
  const origin = into([0.607, 0.627, 0.489])
  portrait(m, origin, 1, [0.06, -0.32, 0.083], {
    skin: 0xbfa17d,
    size: 0.125,
    wig: 0x413021,
    length: 0.67,
    sitter: true,
  })
  const face = m.faces[0]
  Object.assign(face, {
    voice: ['sigh', 3.6, 0.047, period, 0.967],
    breathAt: sighAt,
    breathPeriod: period,
  })
  for (const shape of m.shapes)
    if (!shape.hasAttribute('art'))
      shape.setAttribute(
        'art',
        new BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3)
      )
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.name = m.name
  o.geometry = m.mesh(w.flesh).geometry
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.02

  // Map the common clearance probes onto the lowered, diagonal spine.
  const base = into(hip)
  const spine = new Vector3(...into(chest)).sub(new Vector3(...base)).normalize()
  const across = new Vector3(spine.z, 0, -spine.x).normalize()
  const inward = new Vector3().crossVectors(across, spine).normalize()
  const frame = new Matrix4().makeBasis(across, spine, inward).setPosition(...base)
  a.body = o.geometry.sitter = {
    pelvis: 0,
    hips: 0,
    theta: 0,
    yaw: 0,
    dip: 0,
    arms,
    legs,
    spineFrames: Array(7).fill(frame),
    face,
  }
  individuality(a)
  a.b[31].elements[12] = 0
  a.carrier = true

  a.domeSupport = padding(w, shell, pad)
  const { b } = a
  const nape = into([0.565, 0.561, 0.456])
  const rib = into(chest)
  const visitor = new Vector3()
  const eyeInActor = new Matrix4().copy(o.matrixWorld).invert()
  const blink = (phase, at) => pulse(phase, at, at + 0.081, at + 0.128, at + 0.264)
  a.study = (t) => ({ fix: 0.25 * pulse(MathUtils.euclideanModulo(t, period), 2.24, 3.56, 6.52, 8.19) })
  a.focusTarget = new Vector3(0.58, 0.83, 2.4).applyMatrix4(shell.matrixWorld)
  a.update = (actor, t, eye) => {
    const phase = MathUtils.euclideanModulo(t, period)
    const breath = 0.3 * Math.sin((3 * TAU * phase) / period)
    const inhale = pulse(phase, 10.39, 11.82, 11.87, 12.2)
    const exhale = pulse(phase, sighAt - 0.29, 12.25, 12.64, 13.79)
    const reading = a.study(phase).fix
    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.025, 0.2, 1.43, 2.42)
    const turn = pulse(elapsed, 0.16, 0.64, 1.5, 2.55)
    let yaw = 0,
      pitch = 0
    if (glance || turn) {
      visitor
        .copy(eye)
        .applyMatrix4(eyeInActor)
        .sub(new Vector3(...origin))
      yaw = clamp(Math.atan2(visitor.x, visitor.z) - face.angles[1], -0.51, 0.53)
      pitch = clamp(
        -Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)) - face.angles[0],
        -0.48,
        0.18
      )
    }
    const air = breath + 0.64 * inhale - 0.41 * exhale
    // Keep the loaded dorsal surface quiet while the breastbone expands.
    b[26].makeScale(1 + 0.022 * air, 1 + 0.025 * air, 1 + 0.022 * air)
    b[26].setPosition(-rib[0] * 0.022 * air, -0.0031 * air - rib[1] * 0.025 * air, -rib[2] * 0.022 * air)
    b[31].elements[7] = air
    pivot(
      b[3],
      rest,
      nape,
      0.015 * breath - 0.15 * inhale + 0.26 * turn * pitch,
      0.036 * reading + 0.35 * turn * yaw,
      -0.03 * reading + 0.027 * exhale
    )
    expression(
      b,
      face,
      Math.max(
        blink(phase, 0.87),
        blink(phase, 5.08),
        blink(phase, 9.31),
        blink(phase, 12.08),
        blink(phase, 15.8)
      ),
      clamp(-0.14 + 0.51 * reading + 1.81 * (glance - 0.35 * turn) * yaw, -1, 1),
      clamp(0.02 + 0.38 * inhale - 1.61 * (glance - 0.26 * turn) * pitch, -1, 1),
      0.08 + 0.22 * glance + 0.17 * inhale,
      -0.036,
      0.065 + 0.82 * exhale,
      0.14 + 0.09 * reading,
      0.08
    )
    actor.fixation = reading * (1 - glance)
  }
  a.update(a, 0)
  supportedPose(w, a, () => {})
  return o
}
