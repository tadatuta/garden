import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { exchange, radius, releaseAt, takeAt, end, pose } from './exchange.mjs'

// Sample the drawn hands independently of the analytic palm sockets.
function probe(actor) {
  const { position: p, joints: j } = actor.o.geometry.attributes
  const bones = [actor.socket.arm.id + 2, actor.socket.arm.finger]
  const pts = [],
    v = new Vector3(),
    tmp = new Vector3()
  for (let i = 0; i < p.count; i++)
    if (bones.includes(j.getX(i)))
      pts.push([new Vector3().fromBufferAttribute(p, i), j.getX(i), j.getY(i), j.getZ(i) / 255])
  assert(pts.length > 0)
  return (fruit) => {
    let ds = Infinity
    for (const [pt, k, l, w] of pts) {
      v.copy(pt)
        .applyMatrix4(actor.b[k])
        .lerp(tmp.copy(pt).applyMatrix4(actor.b[l]), w)
        .applyMatrix4(actor.o.matrixWorld)
      ds = Math.min(ds, v.distanceToSquared(fruit))
    }
    return Math.sqrt(ds) - radius
  }
}

let cycles = 0
for (const lite of [true, false]) {
  let baseline
  for (let session = 0; session < 5; session++) {
    const game = exchange(lite),
      probes = game.pair.map(probe)
    try {
      game.reset(true)
      for (let i = 0; i < end * 60; i++) {
        game.advance()
        assert.equal(game.state().context.owner, 'carrier')
        if (!session) assert(Math.abs(probes[0](game.fruit)) < 0.0001)
      }
      assert(game.missed && game.gap > 0.03 && !game.impact)
      for (let pass = 0; pass < 10; pass++) {
        // Abandon an approach, an exchange, a falling fruit or a finished take.
        const cut = [75, 218, 222, 429, 570][pass % 5]
        for (let j = 0; j < cut; j++) game.advance()
        game.reset()
        assert.equal(game.state().context.owner, 'carrier')
        assert.equal(game.impact, 0)
        assert.equal(game.rotation.w, 1)
        let events = 0
        for (let i = 1; i <= end * 60; i++) {
          const who = i < takeAt * 60 ? 'carrier' : i < releaseAt * 60 ? 'visitor' : null
          const clue = ' at frame ' + i + ' in cycle ' + cycles
          if (i === 91 && pass % 2) {
            const before = game.fruit.clone()
            for (let j = 0; j < 60; j++) pose(game.pair, game.time, 1, undefined, game.time + j / 60)
            assert(game.fruit.equals(before))
            assert.equal(game.time, 1.5)
          }
          const previous = game.impact
          game.advance(i > pass * 35 && i < pass * 35 + 60 ? 1 : 0)
          if (game.impact !== previous) events++
          assert.equal(game.state().context.owner, who, clue)
          if (!session && !pass)
            for (const [k, hand] of probes.entries()) {
              const gap = hand(game.fruit)
              assert(gap > -0.0001, 'finger penetration ' + gap + clue)
              if (i === takeAt * 60 || who === ['carrier', 'visitor'][k])
                assert(gap < 0.003, 'lost contact ' + gap + clue)
              assert(game.pair[k].reach < 0, 'overextended arm' + clue)
            }
        }
        assert.equal(events, 1)
        assert.equal(game.state().value, 'landed')
        assert(game.gap < 0.0001)
        const stamp = [game.impact, ...game.fruit.toArray()]
        baseline ??= stamp
        assert.deepEqual(stamp, baseline)
        cycles++
      }
    } finally {
      game.dispose()
    }
  }
  console.log(lite ? 'lite' : 'full', baseline)
}
console.log(cycles, 'completed transfers after interrupted runs')
