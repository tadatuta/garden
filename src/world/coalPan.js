import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { smoke } from './luteCinder.js'
import { smallFlame } from './firelight.js'
import { pulse } from './rig.js'

// At the upper right of the white turban Bosch paints a black vessel
// and a light in it. Suspend the rim from the visible diagonal pole.
export function coalPan(w, parent) {
  const iron = (x, y, z) =>
    color(0x282120).lerp(
      color(0x806251),
      0.09 + 0.072 * Math.cos(19 * x + 8 * z) + 0.043 * Math.sin(61 * y + 17 * z)
    )
  const part = (name) => new Model(w, 1594, 759, name)
  const p = part('Шест с чёрным навершием')
  p.rod([1.04, 4.22, -1.64], [3.37, 8, -1.81], 0.039, 0.023, iron, 18)
  p.oval([3.34, 7.96, -1.81], [0.251, 0.091, 0.211], iron, [0, 0.09, -0.47], 28)
  p.ring([2.78, 7.044, -1.77], 0.065, 0.017, 0x45342b, [0, 0.1, -0.46], 20)
  const pole = mount(p, parent, [0, 0, 0])
  const pan = part('Подвешенная чаша с углями')
  pan.lathe(
    [0, -0.92, 0],
    [
      [0, -0.236],
      [0.148, -0.213],
      [0.268, -0.16],
      [0.342, -0.062],
      [0.379, 0.072],
      [0.381, 0.109],
      [0.345, 0.12],
      [0.334, 0.067],
      [0.29, -0.038],
      [0.19, -0.131],
      [0, -0.155],
    ],
    iron,
    48
  )
  pan.ring([0, -0.814, 0], 0.367, 0.016, 0x534139, undefined, 48)
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3 + 0.42
    const pos = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]
    pan.curl(
      [pos(0.016, 0), pos(0.105, -0.243), pos(0.24, -0.591), pos(0.387, -0.856)],
      [0.014, 0.011, 0.013, 0.019],
      iron,
      11,
      10
    )
    pan.oval(pos(0.387, -0.856), [0.029, 0.038, 0.029], 0x514138, [], 10)
  }
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      r = 0.29 * Math.sqrt(i / 21)
    const g = pan.oval(
      [r * Math.cos(a), -0.879 - 0.043 * Math.sin(i), r * Math.sin(a)],
      [0.078, 0.065, 0.071],
      i % 3 === 0 ? 0xc95920 : iron,
      [0.6, i, 0],
      10
    )
    if (i % 3 === 0) pan.luminous(g)
  }
  const bowl = mount(pan, pole, [2.78, 7.044, -1.77])
  const fire = part('Огонь в чаше')
  for (let i = -1; i <= 1; i++)
    fire.luminous(
      fire.curl(
        [
          [i * 0.062, 0, 0],
          [i * 0.074, 0.087, 0.017],
          [0.014 + i * 0.091, 0.149 - i * i * 0.043, -0.01],
          [i * 0.048 - 0.032, 0.254 - i * i * 0.098, 0.037],
        ],
        [0.043, 0.033, 0.021, 0.001],
        (x, y) => color(0xffca69).lerp(color(0xc04511), Math.min(1, 3.98 * y)),
        19,
        12
      )
    )
  const flame = mount(fire, bowl, [0, -0.844, 0])
  flame.material = smallFlame(w, 0.254)
  const soot = smoke(w, bowl, [0, -0.769, 0])
  resonator(w, 'coals', bowl, [0, -0.81, 0])
  w.animate.push((t) => {
    const phase = t % 9.6
    const kick = pulse(phase, 2.43, 2.7, 2.81, 3.52)
    const spark = pulse(phase, 5.71, 5.81, 5.89, 6.24)
    bowl.rotation.z = 0.059 * Math.sin(3.971 * t) + 0.064 * kick
    bowl.rotation.x = 0.027 * Math.sin(3.14 * t)
    flame.scale.y = 0.85 + 0.27 * Math.sin(20 * t) + 0.16 * Math.cos(32 * t) + spark
    flame.rotation.z = -bowl.rotation.z + 0.17 * Math.sin(18 * t)
    soot.value = t
  })
}
