import { BufferAttribute, BufferGeometry, Group } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color } from '../paint.js'
import { skins } from './portrait.js'
import { individuality } from './individuality.js'
import { person } from './people.js'

// Make a private rig without registering an extra visitor, voice or collider.
export function portraitRig(w, a, k, feminine, pose = 'stand') {
  return person(
    // This is the armature source, before the portrait is posed against
    // its own bank, shell, or saddle. Keep the unloaded pelvic contour.
    { ...w, portraitSource: true, scene: new Group(), cast: [], poses: new Map(), forms: [], block() {} },
    a.u,
    a.v,
    1,
    0,
    pose,
    k,
    0,
    0,
    0,
    feminine
  )
}

// Retain the joined shoulder, wrist and neck surfaces of the standing rig.
export function portraitBody(source, arm) {
  const hand = arm ? arm.id + 2 : -1
  const vertices = new Map()
  const index = []
  const { joints } = source.attributes
  const keep = (i) => {
    const first = joints.getX(i),
      second = joints.getY(i)
    return !(first >= 3 && first <= 12) && !(first === hand && (second === hand || second === arm.finger))
  }
  for (let i = 0; i < source.index.count; i += 3) {
    const face = [source.index.getX(i), source.index.getX(i + 1), source.index.getX(i + 2)]
    if (!face.some(keep)) continue
    for (const j of face) {
      if (!vertices.has(j)) vertices.set(j, vertices.size)
      index.push(vertices.get(j))
    }
  }
  const body = new BufferGeometry().setIndex(index)
  for (const [name, attr] of Object.entries(source.attributes)) {
    const array = new attr.array.constructor(vertices.size * attr.itemSize)
    for (const [j, i] of vertices)
      for (let k = 0; k < attr.itemSize; k++)
        array[i * attr.itemSize + k] = attr.array[j * attr.itemSize + k]
    body.setAttribute(name, new BufferAttribute(array, attr.itemSize, attr.normalized))
  }
  return body
}

// A sitter above walking height no longer occupies the ground under its
// original crowd slot. Keep the source mesh intact for later cache hits.
export function perchPortrait(w, o, reference, model, body, { arm, skin, margin = 0.22 } = {}) {
  replacePortrait(w, o, model, body, { reference, arm, skin, margin })
  const a = o.actor
  if (a.collider === w.blocks?.length - 1) w.blocks.pop()
  delete a.collider
}

// Figures on the bank retain their ground colliders and their original pose.
export function replacePortrait(w, o, model, body, { reference = o, arm, skin, margin = 0.22 } = {}) {
  const fitted = portraitBody(reference.geometry, arm)
  if (skin != null) {
    const tint = fitted.attributes.color
    const complexion = color(skin)
    const base = color(skins[reference.actor.k])
    for (let i = 0; i < tint.count; i++)
      tint.setXYZ(
        i,
        (tint.getX(i) * complexion.r) / base.r,
        (tint.getY(i) * complexion.g) / base.g,
        (tint.getZ(i) * complexion.b) / base.b
      )
  }
  for (const shape of model.shapes)
    if (!shape.hasAttribute('art'))
      shape.setAttribute(
        'art',
        new BufferAttribute(new Float32Array(3 * shape.attributes.position.count), 3)
      )

  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  const a = o.actor
  body.face = model.faces[0]
  o.geometry = mergeGeometries([fitted, model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += margin
  o.name = model.name
  a.body = body
  a.pose = reference.actor.pose
  individuality(a)
  a.carrier = true
}
