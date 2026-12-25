import { banks } from './banks.js'
import { shallows } from './shallows.js'
import { procession } from './procession.js'
import { figures } from './figures.js'
import * as T from 'three'
import { varnish } from './studio.js'
import { birds } from './birds.js'
import { hedge } from './slope.js'

export function cove(world) {
  world.varnish = varnish(world)
  world.uniforms.plumage.value = world.varnish.uniforms.scan.value
  world.rookery = new T.Group()
  world.rookery.name = 'Бухта гигантских птиц'
  world.scene.add(world.rookery)
  hedge(world)
  birds(world)
  figures(world)
  if (!world.bounds) procession(world)
  shallows(world)
  banks(world)
  for (const [x, z, r] of clearances) world.block(x, z, r)
}

// Extra discs hug the curved flanks at eye level. They leave the narrow
// channel between the drake and the far birds open to the player.
const clearances = [
  // Golden bird, hoopoe and the tawny breast
  [-5.93, -33.16, 0.62],
  [-4.96, -35.46, 0.42],
  [-4.52, -35.9, 0.36],
  [-3.64, -35.82, 0.39],
  [-2.57, -35.25, 0.71],
  [-1.91, -35.12, 0.52],
  // Finch, dark wing and the group below the berry
  [-0.56, -34.86, 0.25],
  [0.89, -34.92, 0.48],
  [-0.53, -33.93, 0.22],
  [2.02, -34.37, 0.29],
  [2.59, -33.65, 0.25],
  [2.98, -33.58, 0.19],
  // Drake, riders, kingfisher
  [-1.21, -31.94, 0.24],
  [-0.78, -32.28, 0.28],
  [-1.81, -32.53, 0.34],
  [-3.24, -32.63, 0.22],
  // Owl, fan, small birds and shell
  [-1.97, -30.18, 0.24],
  [-1.58, -29.24, 0.32],
  [0.57, -29.71, 0.37],
  [1.0, -29.68, 0.08],
  [2.84, -30.51, 0.25],
  [4.49, -31.21, 0.35],
]
