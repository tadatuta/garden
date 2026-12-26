import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { recline } from './recline.js'

// The pelvic floor still rests on the animal. Carry the spine round a
// lumbar arc, then turn the rib cage and head as a unit above the waist.
// A single rotation around the seat would collapse the small of the back.
function archBack(a) {
  const { pelvis, theta, face, arms } = a.body
  const g = (a.o.geometry = a.o.geometry.clone())
  const { position: p, joints: j, normal: n } = g.attributes
  const up = new Vector3(0, Math.cos(theta), Math.sin(theta))
  const base = new Vector3(0, pelvis, 0)
  const spine = new Vector3(),
    centre = new Vector3(),
    offset = new Vector3()
  const rotate = new Matrix4(),
    twist = new Matrix4(),
    undo = new Matrix4().makeRotationX(-theta)
  const arc = 0.392,
    bend = 2.088,
    r = arc / bend
  function frame(h) {
    const u = MathUtils.clamp(h, 0, arc)
    const angle = theta - u / r
    centre.set(
      0,
      pelvis + r * (Math.sin(theta) - Math.sin(angle)),
      r * (Math.cos(angle) - Math.cos(theta))
    )
    spine.copy(base).addScaledVector(up, u)
    const turn = -1.245 * MathUtils.smoothstep(h, 0.024, 0.452)
    rotate.makeRotationX(angle).multiply(twist.makeRotationY(turn)).multiply(undo)
    offset.copy(spine).applyMatrix4(rotate)
    return rotate.setPosition(offset.subVectors(centre, offset))
  }
  const top = frame(1).clone()
  // Rebind the raised arms at their natural angle. Rotating them all
  // the way from the ordinary riding pose would fold the deltoid in two.
  const bind = arms.map(({ shoulder, elbow, d }) => {
    const s = new Vector3(...shoulder).applyMatrix4(top)
    const from = new Vector3(...elbow).applyMatrix4(top).sub(s).normalize()
    const to = (
      d < 0 ? new Vector3(-0.067, -0.171, -0.353) : new Vector3(0.055, 0.246, -0.311)
    ).normalize()
    const turn = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(from, to))
    return turn.setPosition(s.clone().sub(s.clone().applyMatrix4(turn))).multiply(top)
  })
  function bone(id, h) {
    if (id === 25 || (id >= 13 && id <= 15)) return bind[0]
    if (id === 26 || (id >= 16 && id <= 18)) return bind[1]
    return id <= 2 ? frame(h) : top
  }
  const v = new Vector3(),
    other = new Vector3()
  const smooth = new Map()

  const height = (q) => (q.y - pelvis) * up.y + q.z * up.z
  const point = (xyz) => new Vector3(...xyz).applyMatrix4(top).toArray()
  const socket = [0.032, 0.196, 0.349, 0.45].map((h) => frame(h).clone())
  const chest = frame(0.389).clone()
  for (let k = 0; k < p.count; k++) {
    const id = j.getX(k)
    if (id === 0 || (id >= 19 && id < 25)) continue
    v.fromBufferAttribute(p, k)
    const h = height(v)
    if (id === 1 && h < 0) continue
    const mat = bone(id, h)
    other.copy(v)
    v.applyMatrix4(mat)
    const second = j.getY(k)
    if (id !== second && j.getZ(k) > 0 && (id === 13 || id === 16 || second === 13 || second === 16))
      v.lerp(other.applyMatrix4(bone(second, h)), j.getZ(k) / 255)
    if (id <= 2 || id === 13 || id === 16) {
      let strength = id <= 2 ? 0.58 * Math.exp(-(((h - 0.085) / 0.112) ** 2)) : 0
      for (const arm of arms) {
        const dist = other.fromArray(point(arm.shoulder)).distanceTo(v)
        strength = Math.max(strength, 0.79 * (1 - MathUtils.smoothstep(dist, 0.065, 0.165)))
      }
      if (strength > 0.015) smooth.set(k, { weight: strength, near: new Set() })
    }
    p.setXYZ(k, v.x, v.y, v.z)
    v.fromBufferAttribute(n, k).transformDirection(mat)
    n.setXYZ(k, v.x, v.y, v.z)
  }
  // Relax only the two transition zones, preserving the finger and
  // face meshes as well as the pressure points on the animal's back.
  const index = g.index.array
  for (let i = 0; i < index.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const entry = smooth.get(index[i + j])
      if (entry) entry.near.add(index[i + ((j + 1) % 3)]).add(index[i + ((j + 2) % 3)])
    }
  for (let pass = 0; pass < 7; pass++) {
    const src = p.clone()
    for (const [i, { weight, near }] of smooth) {
      if (!near.size) continue
      v.set(0, 0, 0)
      for (const j of near) v.add(other.fromBufferAttribute(src, j))
      v.multiplyScalar(1 / near.size).lerp(other.fromBufferAttribute(src, i), 1 - weight)
      p.setXYZ(i, v.x, v.y, v.z)
    }
  }
  // Rebuild only the continuous skin normals. Preserve the fine painted
  // strokes and the eyelids' orientation in the original portrait frame.
  const normals = n.array.slice()
  g.computeVertexNormals()
  for (let k = 0; k < p.count; k++) {
    const id = j.getX(k)
    if (id >= 3 && id <= 12) n.setXYZ(k, normals[3 * k], normals[3 * k + 1], normals[3 * k + 2])
  }
  g.computeBoundingSphere()
  g.computeBoundingBox()
  const head = top.clone().multiply(face.frame)
  const mappedArms = arms.map((arm, i) => {
    const point = (xyz) => new Vector3(...xyz).applyMatrix4(bind[i]).toArray()
    return {
      ...arm,
      shoulder: point(arm.shoulder),
      elbow: point(arm.elbow),
      wrist: point(arm.wrist),
      knuckle: point(arm.knuckle),
    }
  })
  const origin = point(face.origin)
  a.body = g.sitter = {
    ...a.body,
    arms: mappedArms,
    face: { ...face, origin, frame: head, inverse: head.clone().invert() },
    spineFrames: [...socket, null, chest, chest],
    neck: point([face.origin[0], face.origin[1] - 0.108, face.origin[2] - 0.018]),
  }
  a.b[28].premultiply(top)
  a.b[29].copy(a.b[28]).invert()
  return bind
}

export function arch(w, a) {
  const old = a.body.arms
  const bind = archBack(a)
  recline(w, a)
  a.trackMount = true
  const hands = old.map(({ d, elbow, wrist }) => {
    const along = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
    const palm = new Vector3(-d, 0, 0.18)
    palm
      .addScaledVector(along, -palm.dot(along))
      .normalize()
      .applyAxisAngle(along, -0.07 * d)
    const edge = new Vector3().crossVectors(palm, along)
    const rest = new Matrix4()
      .makeBasis(palm, along, edge)
      .setPosition(...wrist)
      .premultiply(bind[d < 0 ? 0 : 1])
    return { grip: new Vector3(0.028, 0.096, 0).applyMatrix4(rest), rest: rest.invert() }
  })
  a.tailHands = hands.map((h) => h.grip)
  const grip = new Vector3(),
    aim = new Vector3(),
    normal = new Vector3(),
    side = new Vector3()
  a.elbowDirection = { '-1': [-0.51, -0.94, 0.15], 1: [0.21, 1, 0.047] }
  a.carry = (d, wrist, target) => {
    const near = d < 0
    const pulse = a.character.braced
    const shift = 0.013 * Math.sin(0.911 * (a.mount.rideTime ?? 0) + 0.17)
    // The upper arm frames the forehead. Leave room for the ear and
    // close the lower palm farther down the rising tail.
    grip.set(-0.014 + shift - 0.004 * d, near ? 0.247 : 0.391, near ? -0.834 : -0.878)
    grip.y += pulse * 0.046
    aim.set(near ? 0.159 : -0.18, near ? 0.49 : -0.73, -1).normalize()
    normal.set(-d, 0.22, 0)
    side.crossVectors(normal, aim).normalize()
    normal.crossVectors(aim, side)
    grip.addScaledVector(aim, -0.096).addScaledVector(normal, -0.028)
    target
      .makeBasis(normal, aim, side)
      .setPosition(grip)
      .multiply(hands[near ? 0 : 1].rest)
  }
}
