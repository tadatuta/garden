import { middle } from './middle.js'
import { ember } from './ember.js'
import { ashRider } from './ashRider.js'
import { blueHorse, react as blow } from './blueHorse.js'
import { longtail, react as whinny } from './longtail.js'
import { ochre, react as flick } from './ochre.js'

import { lift as join } from './lift.js'
const formation = { count: 3, outside: 0.755, span: 1.51, scale: 0.688, tail: 2.983, join }
const together = { formation, order: 5, kind: 'horse' }
export const trio = [
  {
    ...together,
    side: -1,
    name: 'Синеватая лошадь с серебряной прядью',
    finish: blueHorse,
    react: blow,
    tint: 0x4a5961,
    riderKind: 1,
    ahead: ashRider,
  },
  {
    ...together,
    side: 0,
    name: 'Белый зверь с длинным хвостом',
    finish: longtail,
    react: whinny,
    tint: 0xeadfb9,
    riderKind: 0,
    ahead: middle,
  },
  {
    ...together,
    side: 1,
    name: 'Рыжий конь с коротким хвостом',
    finish: ochre,
    react: flick,
    tint: 0xa45737,
    riderKind: 2,
    ahead: ember,
  },
]
