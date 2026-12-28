import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { immersed } from '../src/world/abyss/immersed.js'
import { worldClock } from '../src/world/clock.js'
import { period, plunges, waterY } from '../src/world/cycle.js'
import { X, Z } from '../src/world/map.js'

const u = 1718,
  v = 835
const centre = new T.Vector2(X(u), Z(v))
let dense = 0
for (const cpu of [false, true]) {
  detail(cpu)
  const tabletop = new T.ShaderMaterial({ uniforms: { bones: { value: null } } })
  const w = {
    scene: new T.Scene(),
    tableau: tabletop,
    cpu,
    paints: [],
    animate: [],
    cast: [],
    uniforms: { t: { value: 0 } },
    perform() {},
    r() {
      assert.fail('The face changed the shared random sequence')
    },
  }
  immersed(w, u, v)
  assert.equal(w.cast.length, 0)
  assert.equal(w.scene.children.length, 1)
  const [head] = w.scene.children
  const geometry = head.geometry
  const count = geometry.attributes.position.count
  if (cpu) assert(count < dense * 0.75, 'The close-up mesh must have a lighter CPU variant')
  else dense = count
  for (const { array } of Object.values(geometry.attributes)) assert(array.every(Number.isFinite))
  head.onBeforeRender(null, null, null, geometry, tabletop)
  const b = tabletop.uniforms.bones.value
  const mouth = () => new T.Vector3(0, -0.49, 0.72).applyMatrix4(b[11]).applyMatrix4(head.matrix)
  const nose = () => new T.Vector3(0, -0.27, 0.79).applyMatrix4(head.matrix)
  const forehead = () => new T.Vector3(0, 0.63, 0.58).applyMatrix4(head.matrix)
  const neck = () => new T.Vector3(0, -1.51, -0.43).applyMatrix4(head.matrix)
  const sounds = []
  let seconds = 0
  w.pitSound = (x, z, kind, y) => {
    const point = new T.Vector3(x, y, z)
    assert.equal(kind, 'sip')
    assert(point.distanceTo(mouth()) < 1e-9, 'Bubble sound must be at the lips')
    assert(y > waterY && y < waterY + 0.09, 'The mouth is at the surface for both breaths')
    sounds.push(seconds)
  }
  const eye = new T.Vector3()
  const clock = worldClock(w, 'still')
  const tick = (dt) => clock.tick(dt, eye, () => {})
  function sample(t) {
    seconds = t
    w.animate[0](t)
    head.updateMatrix()
    return head.matrix.clone()
  }
  tick(0)
  const rest = sample(0)
  const lid = b[4].clone()
  assert(forehead().y > nose().y && nose().y > waterY && neck().y < waterY)
  tick(20)
  assert(head.matrix.equals(rest) && lid.equals(b[4]) && !sounds.length)
  clock.setStill(false)

  const lows = [Infinity, Infinity]
  const last = new T.Vector3().copy(nose())
  for (let frame = 1; frame <= 2 * 60 * period; frame++) {
    seconds = frame / 60
    tick(1 / 60)
    head.updateMatrix()
    const t = seconds % period
    if (t > 16 && t < 17) lows[0] = Math.min(lows[0], nose().y)
    if (t > 20.5 && t < 21.4) lows[1] = Math.min(lows[1], nose().y)
    assert(neck().y < waterY - 0.13, 'The shoulder line stays hidden')
    assert(forehead().y > waterY, 'The forehead keeps contact with the surface')
    assert(nose().distanceTo(last) < 0.019, 'No jump between adjacent frames')
    assert(new T.Vector2(head.position.x, head.position.z).distanceTo(centre) < 0.89)
    last.copy(nose())
    if (frame === 997 || frame === 1251) {
      const held = head.matrix.clone()
      const eyelid = b[4].clone()
      const count = sounds.length
      clock.setStill(true)
      tick(3)
      assert(head.matrix.equals(held) && eyelid.equals(b[4]) && sounds.length === count)
      clock.setStill(false)
    }
  }
  assert(lows[0] < waterY && lows[1] < lows[0] - 0.04, 'The second wave carries the nose deeper')
  assert(
    head.matrix.elements.every((x, i) => Math.abs(x - rest.elements[i]) < 1e-9),
    'The cycle returns to the painting'
  )
  assert.equal(sounds.length, 4)
  for (let i = 0; i < sounds.length; i++) {
    const delay = (sounds[i] % period) - plunges[i % 2 ? 4 : 0].t
    assert(delay > (i % 2 ? 1.7 : 0.9) && delay < (i % 2 ? 2.2 : 1.4))
  }
  sample(0)
  sample(sounds[0] + 0.1)
  sample(sounds[1] + 0.1)
  assert.equal(sounds.length, 4, 'Seeking across an impact must stay quiet')
  console.log(
    `${cpu ? 'CPU' : 'Full'} ${count} vertices, both plunges and four local breaths across two cycles`
  )
}
