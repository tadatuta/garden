import { BufferAttribute } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// In the original sitter both the nape and the hair use joints 3 and 2.
// Only the locks *after* the eyes are replaced. Preserve all attributes
// and drop complete triangles, even at a boundary between joint groups.
export function setHair(actor, skin, hair) {
  const { joints } = skin.attributes
  const remap = new Int32Array(joints.count)
  let count = 0,
    eyes = false
  for (let i = 0; i < joints.count; i++) {
    const joint = joints.getX(i)
    eyes ||= joint === 4
    remap[i] = eyes && joint === 3 && joints.getY(i) === 2 ? -1 : count++
  }
  const indices = []
  const src = skin.index.array
  for (let i = 0; i < src.length; i += 3) {
    const a = remap[src[i]],
      b = remap[src[i + 1]],
      c = remap[src[i + 2]]
    if (Math.min(a, b, c) >= 0) indices.push(a, b, c)
  }
  for (const [name, attr] of Object.entries(skin.attributes)) {
    const data = new attr.array.constructor(count * attr.itemSize)
    const out = new BufferAttribute(data, attr.itemSize, attr.normalized)
    for (let i = 0; i < remap.length; i++) if (remap[i] >= 0) out.copyAt(remap[i], attr, i)
    skin.setAttribute(name, out)
  }
  skin.setIndex(indices)
  skin.computeVertexNormals()
  // A close crop can be sculpted into the skull itself.
  const g = hair ? mergeGeometries([skin, hair]) : skin
  g.sitter = actor.body
  g.computeBoundingSphere()
  actor.o.geometry = g
  if (hair) {
    skin.dispose()
    hair.dispose()
  }
}
