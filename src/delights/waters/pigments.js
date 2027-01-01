import * as T from 'three'
import { X, Z } from '../../world/map.js'

export const pearl = 0xf1dfb7,
  straw = 0xc9994f,
  night = 0x282522,
  umber = 0x512f21,
  red = 0xb23d21,
  indigo = 0x23344a,
  rose = 0xdd8b76
export const at = (u, v, y = 0) => [X(u), y, Z(v)]
export const bone = (person, side) => person.userData.joint(side + 'HandMiddle2')
const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
export function finish(m, name, root, xyz = [0, 0, 0]) {
  const item = m.mesh(enamel)
  const a = item.geometry.attributes.color,
    c = new T.Color()
  for (let i = 0; i < a.count; i++) {
    c.fromBufferAttribute(a, i).convertSRGBToLinear()
    a.setXYZ(i, c.r, c.g, c.b)
  }
  item.position.set(...xyz)
  item.name = name
  root.add(item)
  return item
}
export function carry(fig, joint, o) {
  const socket = fig.userData.attach(joint, new T.Group())
  socket.attach(o)
}
export function drift(w, group, phase, sway = 0.028) {
  const p = group.position.clone()
  w.animate.push((t) => {
    const a = t * 1.81 + phase
    group.position.y = p.y + sway * Math.sin(a)
    group.position.x = p.x + 0.039 * Math.sin(0.48 * a)
    group.position.z = p.z + 0.047 * Math.cos(0.59 * a)
  })
}
