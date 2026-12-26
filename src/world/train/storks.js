import { MathUtils, Matrix4, Vector3 } from 'three'
import { preen } from './preen.js'
import { clatter, clacks } from './clatter.js'

function stand(group, mount, o, x, z) {
  const { ridge } = mount.beast
  const base = new Matrix4().makeTranslation(x, ridge(x, z), z)
  const frame = new Matrix4(),
    v = new Vector3()
  const { position: p } = o.geometry.attributes
  // Bend each splayed toe to the rounded back. The ankle follows the
  // same correction while the long shank returns to vertical.
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    if (v.y > 0.12) continue
    const dy = ridge(x + v.x, z + v.z) - base.elements[13]
    p.setY(i, v.y + (1 - MathUtils.smoothstep(v.y, 0.014, 0.12)) * (dy + 0.001))
  }
  o.geometry.computeVertexNormals()
  o.actor.trackMount = true
  group.add(o)
  return () => {
    frame.multiplyMatrices(mount.b[1], base)
    frame.decompose(o.position, o.quaternion, o.scale)
    o.updateWorldMatrix(false, false)
  }
}

export function storks(w, mount, group) {
  const back = stand(group, mount.actor, preen(w), -0.31, -0.045)
  const front = clatter(w)
  front.actor.beast.clacks = clacks
  const lead = stand(group, mount.actor, front, 0.285, 0.055)
  delete mount.actor.beast.ridge
  const move = () => {
    back()
    lead()
  }
  move()
  return move
}
