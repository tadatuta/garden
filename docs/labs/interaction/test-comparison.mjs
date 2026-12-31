import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { reference, readChaos, compare, csv, drop, give, last, hz } from './compare.mjs'
import { faceSignals } from './faces.mjs'
assert(faceSignals(0.12)[0].eyes > 0.95 && faceSignals(0.12)[0].head === 0)
assert.equal(faceSignals(0.15)[1].eyes, 0)
assert.equal(faceSignals(3)[1].head, 0)
assert(faceSignals(3, true)[1].head > 0.9)
// Artificial rows to test the importer only. Do not publish as measurements.
const ok = reference(),
  declined = reference(true)
assert.equal(ok[give].owner, 'visitor')
assert.equal(ok[drop].owner, 'falling')
assert.equal(ok[last].impact, 445)
assert(declined.every((r) => r.owner === 'carrier' && !r.impact))
assert.throws(() => readChaos(csv(ok)))
for (const rows of [ok, declined]) {
  const fixture = rows.map((r) => ({ ...r, engine: 'Chaos' }))
  assert.deepEqual(readChaos(csv(fixture).replaceAll('\n', '\r\n')), fixture)
  assert.equal(compare(rows, fixture).maximum, 0)
  assert.throws(() => readChaos(csv(fixture.slice(1))))
  for (const bad of [
    { step: 20 },
    { x: 'x' },
    { y: Infinity },
    { refused: 7 },
    { owner: 'visitor' },
    { impact: 1 },
    { seconds: 6 },
  ]) {
    const copy = [...fixture]
    copy[1] = { ...copy[1], ...bad }
    assert.throws(() => readChaos(csv(copy)))
  }
}
const delta = ok.map((r) => ({
  ...r,
  engine: 'Chaos',
  x: r.x + (r.step >= drop ? 0.1 : 0),
  owner: r.step === 445 ? 'falling' : r.owner,
  impact: r.step >= 446 ? 446 : 0,
}))
const result = compare(ok, readChaos(csv(delta)))
assert.equal(result.before, 0)
assert.equal(result.differenceMs, 1000 / hz)
assert(Math.abs(result.final - 0.1) < 1e-9)
assert.throws(() => compare(ok, declined))
console.log('Reaction timing, Rapier baselines and CSV importer OK')

if (process.argv[2]) {
  const lines = (await readFile(process.argv[2], 'utf8')).trim().split(/\r?\n/)
  assert.equal(lines.length, drop + last + 1)
  let worst = 0
  for (const [i, line] of lines.entries()) {
    const [branch, t, owner, a, b] = line.split(' ')
    assert.equal(+branch, Number(i >= drop))
    assert.equal(+t, i >= drop ? i - drop : i)
    const row = (+branch ? declined : ok)[+t]
    assert.equal(row.owner, owner)
    worst = Math.max(worst, Math.abs(row.yaw0 - Number(a)), Math.abs(row.yaw1 - Number(b)))
  }
  console.log('Max head rotation difference between C++ and JS (rad)', worst)
  assert(worst < 0.00001)
}
