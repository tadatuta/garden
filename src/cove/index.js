import { figures } from './figures.js'
import * as T from 'three'
import { varnish } from './studio.js'
import { birds } from './birds.js'
import { hedge } from './slope.js'

export function cove(world) {
  world.varnish = varnish(world)
  world.rookery = new T.Group()
  world.rookery.name = 'Бухта гигантских птиц'
  world.scene.add(world.rookery)
  hedge(world)
  birds(world)
  figures(world)
}
