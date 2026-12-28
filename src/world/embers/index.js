import { stature } from '../stature.js'
import { randomSeed } from '../../paint.js'
import { person } from '../people.js'
import { costume, penitent } from '../costume.js'
import p69, { salter } from './p69.js'
import p70, { brazier } from './p70.js'
import p71, { redGuard } from './p71.js'
import p72, { waterside } from './p72.js'
import p73, { hollow } from './p73.js'
import p74, { ford } from './p74.js'
import p75, { mailGuard } from './p75.js'
import p76, { eddy } from './p76.js'
import p77, { ringer } from './p77.js'
import p78, { hawk } from './p78.js'
import p79, { fairGuard } from './p79.js'
import p80, { candle } from './p80.js'
import p81, { carver } from './p81.js'
import p82, { wolf } from './p82.js'
import p83, { owl } from './p83.js'
import p84, { moon } from './p84.js'
import p85, { gapGuard } from './p85.js'
import p86, { potter } from './p86.js'
import p87, { scribe } from './p87.js'
import p88, { steelWatch } from './p88.js'
import p89, { ironMoon } from './p89.js'
const slope = [
  p69,
  p70,
  p71,
  p72,
  p73,
  p74,
  p75,
  p76,
  p77,
  p78,
  p79,
  p80,
  p81,
  p82,
  p83,
  p84,
  p85,
  p86,
  p87,
  p88,
  p89,
]

export function fugitives(w) {
  // Reserve the old scatter's draws for subsequent scenes. Earlier
  // landscape passes consume different amounts of noise at each LOD.
  for (let i = 0; i < 26; i++) {
    const sample = w.r(1396, 1793)
    w.r(259, 358)
    if (Math.abs(sample - 1580) < 36) continue
    w.r(0.69, 1.22)
    w.r(-2, 2)
  }
  // Both versions must place the same 21 people, with each spear
  // belonging to its own sentry on the hillside.
  const place = randomSeed(524002119)
  const rank = []
  let n = 0
  for (let i = 0; i < 26; i++) {
    let u = place(1396, 1793),
      v = place(259, 358)
    if (Math.abs(u - 1580) < 36) continue
    const s = stature(place(0.69, 1.22), 0.69, 1.22)
    let yaw = place(-2, 2)
    // Keep the ends of both pikes outside the neighbour's shoulders.
    if (n === 15) {
      u = 1728.32
      v = 322.2
      yaw = -1.21
    }
    if (n === 20) {
      u = 1728.13
      v = 333.8
      yaw = -1.97
    }
    // A glance uphill meets the second guard at the fork.
    if (n === 8) yaw = 1.64
    const pose = ['guard', 'guard', 'bend', 'kneel'][i % 4]
    const o = person(
      w,
      u,
      v,
      s,
      yaw,
      pose,
      i % 3 ? 5 : 1,
      undefined,
      0,
      0,
      n === 3 || n === 4 || n === 11 || n === 12 || n === 17
    )
    const dress = o.actor.pose === 'guard' ? costume : penitent
    dress(w, o, slope[n], 31.6, 1.423 + ((n * 8) % 21) * 1.405)
    o.actor.bank = w.ground
    rank.push(o)
    n++
  }
  // A later scene can ask for the first sitter of a pose. Keep a
  // clean template before replacing hair, hands and painted skin.
  for (const [key, template] of w.poses) {
    if (rank.includes(template)) w.poses.set(key, template.clone(false))
  }
  salter(w, rank[0])
  brazier(w, rank[1])
  redGuard(w, rank[2], rank[1].actor)
  waterside(w, rank[3])
  hollow(w, rank[4], rank[13].actor)
  ford(w, rank[5], rank[3].actor)
  mailGuard(w, rank[6], rank[0].actor)
  eddy(w, rank[7])
  ringer(w, rank[8])
  hawk(w, rank[9])
  fairGuard(w, rank[10])
  candle(w, rank[11])
  carver(w, rank[12], rank[6].actor)
  wolf(w, rank[13], rank[4].actor)
  owl(w, rank[14])
  moon(w, rank[15], rank[8].actor)
  gapGuard(w, rank[16])
  potter(w, rank[17], rank[0].actor)
  scribe(w, rank[18])
  steelWatch(w, rank[19], rank[14].actor)
  ironMoon(w, rank[20], rank[15].actor)
}
