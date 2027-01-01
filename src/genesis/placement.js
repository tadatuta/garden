import * as T from 'three'
import { createGroup, lights } from './group.js'
import { unpack } from './soma.js'
export async function genesis(lite) {
  const s = 8.4 / 635
  const origin = new T.Vector3(-53.6 - 512 * s, 1 + 667 * s, 28.8)
  const at = (x, y, z) => new T.Vector3(x, -y, z).multiplyScalar(s).add(origin)
  const soma = unpack(await (await fetch('./genesis/soma.bin')).arrayBuffer())
  const group = createGroup(soma, lite)
  group.scale.setScalar(s)
  group.position.copy(origin)

  return { soma, group, at, s }
}
export function install(world, at) {
  lights(world.scene)
  for (const [x, z, r] of [
    [210, 108, 0.87],
    [335, 128, 0.58],
    [456, 70, 0.55],
    [538, 0, 1.45],
    [797, 40, 0.89],
    [867, 0, 0.6],
  ]) {
    const point = at(x, 0, z)
    world.block(point.x, point.z, r)
  }
}
