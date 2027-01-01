import { U, V } from '../world/map.js'
import { shore } from './foreground/shore.js'
import { meadow } from './foreground/meadow.js'
import { east } from './foreground/east.js'

const carnations = [0xf3ddb0, 0xe8c399, 0xefd8b5, 0xffefcb, 0xeac495, 0xf2d6ae]
const hair = ['gold', 'auburn', 'dark', 'dark', 'gold', 'gray', 'dark']

// The camera and prop anchors are world metres. Keep the uneven ground
// under a standing pose, with explicit pelvis coordinates on curved seats.
export function foreground(context) {
  let n = 0
  function person(name, x, z, size, yaw, pose = 'stand', o = {}) {
    const i = n++
    const hairTone = o.female && i % 3 ? 'gold' : hair[i % hair.length]
    return context.fig({
      name,
      at: [U(x), V(z)],
      size,
      yaw,
      pose,
      skin: carnations[i % 6],
      hair: hairTone,
      motion: 0.18 + 0.27 * Math.sin(i * 1.34) ** 2,
      ...o,
    })
  }
  const stage = { ...context, person }
  shore(stage)
  meadow(stage)
  east(stage)
}
