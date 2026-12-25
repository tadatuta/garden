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
  procession(world)
  shallows(world)
  banks(world)
}
