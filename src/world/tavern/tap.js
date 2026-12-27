import { Model, gold, ink } from '../art.js'
import { X, Z } from '../map.js'
import { pulse } from '../rig.js'
import { color } from '../../paint.js'

// Coordinates in the frame of the Tree Man. The raised tap on the face
// of the cask turns down over the pale neck of the vessel.
const x = -4.222,
  y = 7.045,
  z = 3.62
const distance = y - 6.961
const travel = Math.sqrt((2 * distance * 0.95) / 9.81)
const start = 6.25,
  end = 8.5,
  period = 19.34
const late = [8.66, 8.96]
const impacts = [start, 6.53, 6.96, 7.31, 7.81, 8.2, ...late].map((t) => t + travel)

export function tap(m) {
  const w = m.world
  const patina = (u, v, d) =>
    color(0xa67c37).multiplyScalar(0.78 + 0.17 * Math.cos(57 * v + 28 * d) + 0.33 * Math.sin(106 * u))
  const bore = [-4.008, 7.179, 3.495]
  m.rod(bore, [x, 7.179, z], 0.043, 0.032, patina, 18)
  m.rod(bore, [-4.108, 7.179, 3.553], 0.072, 0.049, patina, 16)
  m.lathe(
    [x, y, z],
    [
      [0.014, 0.013],
      [0.014, 0],
      [0.027, 0],
      [0.033, 0.009],
      [0.028, 0.022],
      [0.026, 0.084],
      [0.046, 0.116],
      [0.042, 0.153],
      [0.026, 0.17],
      [0.019, 0.203],
      [0, 0.214],
    ],
    patina,
    22
  )
  m.oval([x, y + 0.007, z], [0.014, 0.002, 0.014], ink, [], 9)
  m.ring([x, y + 0.016, z], 0.029, 0.003, gold)
  m.rod([x - 0.048, y + 0.19, z + 0.037], [x + 0.048, y + 0.19, z - 0.037], 0.013, 0.012, gold)
  const part = (name) => new Model(w, 1551, 524, name)
  const stream = part('Вино из крана')
  stream.lathe(
    [0, 0, 0],
    [
      [0, -1],
      [0.0057, -0.97],
      [0.006, -0.73],
      [0.007, -0.36],
      [0.009, -0.09],
      [0.011, 0],
      [0, 0],
    ],
    (u, v, d) => color(d > 0.003 && u < 0.001 ? 0xdb8950 : 0x832816),
    12
  )
  const flow = stream.place(0.95, 0, 0, 0)
  const px = X(1551) + 0.95 * x,
    pz = Z(524) + 0.95 * z
  const beads = late.map(() => {
    const drop = part('Капля над горлом кувшина')
    drop.oval([0, 0, 0], [0.008, 0.011, 0.008], 0x8e3517, [], 9)
    drop.oval([-0.003, 0.002, 0.006], [0.002, 0.003, 0.002], 0xf2a567, [], 6)
    return drop.place(0.95, 0, 0, 0)
  })
  const fall = (dt) => distance * Math.min(1, Math.max(0, dt / travel)) ** 2
  let last
  const run = (seconds) => {
    const t = seconds % period
    const lower = fall(t - start),
      upper = fall(t - end)
    flow.visible = lower > upper
    flow.position.set(px, 0.95 * (y - upper), pz)
    const radius = 0.95 * (0.67 + 0.32 * pulse(t, 6.25, 6.54, 8, 8.5) + 0.085 * Math.sin(t * 29))
    flow.scale.set(radius, 0.95 * Math.max(0.00001, lower - upper), radius)
    for (const [i, drop] of beads.entries()) {
      const dt = t - late[i]
      drop.visible = dt > -0.115 && dt < travel
      drop.position.set(px, 0.95 * (y - fall(dt)), pz)
      const size = 0.95 * pulse(dt, -0.115, 0, travel, travel + 0.1)
      drop.scale.set(size, size * (1 + 2 * Math.max(dt, 0)), size)
    }
    // No catch-up bursts after a seek, a pause or a dropped frame.
    if (last !== undefined && seconds > last && seconds - last < 0.24) {
      for (const at of impacts)
        if (t >= at && t - at < seconds - last) w.pitSound?.(px, pz, 'jug', 0.95 * 6.97)
    }
    last = seconds
  }
  run(0)
  w.animate.push(run)
}
