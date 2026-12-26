import { Vector3 } from 'three'
import { Model } from '../art.js'
import { accents, resonator } from '../chorus.js'
import { herring } from './herring.js'

// The two hands turn in opposite directions around the fish. Their
// targets and the belly follow the same lift measured from the lion's back.
export function catchFish(w, rider, group) {
  const m = new Model(w, 913, 450, 'Большая синяя рыба в руках')
  const { b, update } = herring(m)
  const fish = m.place(1, 0, 0, 0)
  group.add(fish)
  fish.material = w.coat
  fish.onBeforeRender = (_renderer, _scene, _camera, _geometry, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const a = rider.actor
  a.trackMount = true
  const tail = resonator(w, 'herring', fish, [-0.862, -0.054, 0])
  const [cycle, at] = a.character.cue
  const snap = accents(w, 'herring', tail, cycle, [at + 0.073])
  const anchor = new Vector3(-0.862, -0.054, 0)
  function follow(t) {
    const beat = a.fishBeat(t)
    const frame = a.mount.b[1]
    fish.position.set(0, a.seat.y + 0.652 + 0.047 * beat, 0.48).applyMatrix4(frame)
    fish.quaternion.setFromRotationMatrix(frame)
    update(t, beat)
    tail.position.copy(anchor).applyMatrix4(b[2])
    snap(t)
  }
  ;(w.afterHands ??= []).push(follow)
  follow(0)
}
