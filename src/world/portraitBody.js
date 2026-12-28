import { BufferAttribute, BufferGeometry, Group } from 'three'
import { person } from './people.js'

// Make a private rig without registering an extra visitor, voice or collider.
export function portraitRig(w, a, k, feminine, pose = 'stand') {
  return person(
    { ...w, scene: new Group(), cast: [], poses: new Map(), forms: [], block() {} },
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
