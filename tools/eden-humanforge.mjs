import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { Study } from '../src/world/art.js'
import { sitter } from '../src/world/sitters.js'
import { adam } from '../src/world/adam.js'
import { eve } from '../src/world/eve.js'
import { seat } from '../src/world/seat.js'
import { palette } from '../src/world/rig.js'
import { portrait } from '../src/world/portrait.js'
import { meetingScale, meetingU } from '../src/world/map.js'
import { terrain } from './lib/terrain.mjs'
import { foldCheck } from './lib/folds.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  for (const kneel of [false, true]) {
    const f = new Study({ cpu, ground }, meetingU, 830, 'Сотворение', 232, 835)
    sitter(f, kneel, 0xe3c996)
    const body = f.shapes[0]
    assert.equal(body.userData.humanforge, true)
    const count = body.attributes.position.count
    portrait(
      f,
      kneel ? f.p(315, 689, 4.4053) : f.p(133, 723, 3.3442),
      kneel ? 2 : 1,
      kneel ? [0.202, -0.493, 0.047] : [-0.228, 1.393, 0.083],
      {
        size: kneel ? 13.38 : 12.1,
        skin: 0xeee1c6,
        wig: 0x866623,
        length: kneel ? 5.37 : 1.33,
        hero: true,
        eden: true,
        sitter: true,
      }
    )
    const animate = (kneel ? eve : adam)(f, 0, f.faces[0])
    seat(f, 0, meetingScale, kneel)
    const check = foldCheck(body, (i) => i < count)
    const b = palette(35)
    for (const t of [0, 2.21, 4.12, 5.84, 7.29, 10.26, 12.99]) {
      animate({ b }, t)
      check(b, (kneel ? 'Eve' : 'Adam') + ' at ' + t)
    }
    console.log(cpu ? 'lite' : 'full', kneel ? 'Eve' : 'Adam', count, 'vertices, seven poses')
  }
}
