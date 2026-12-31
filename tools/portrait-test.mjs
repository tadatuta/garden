// Decode the real skins without a WebGL context. Replace only image
// decoding, including the optional WebP extension, for this numeric test.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { adapt } from '../src/study/pose.js'

globalThis.self = globalThis
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
loader.register((parser) => {
  parser.loadTextureImage = async () => new T.Texture()
  return { name: 'geometry-only' }
})
const providers = JSON.parse(await readFile('public/study/models.json', 'utf8'))
for (const id of providers)
  for (const body of ['man', 'woman']) {
    const file = 'public/study/' + id + '/' + body + '.glb'
    const buffer = await readFile(file)
    const { scene } = await loader.parseAsync(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
      ''
    )
    scene.updateMatrixWorld(true)
    const pose = adapt(scene),
      joints = [],
      blinks = []
    scene.traverse((o) => {
      if (o.isBone) joints.push({ o })
      if (!o.isSkinnedMesh) return
      for (const [name, i] of Object.entries(o.morphTargetDictionary ?? {})) {
        if (!/eyeblink/i.test(name)) continue
        const delta = o.geometry.morphAttributes.position[i]
        const p = new T.Vector3()
        let peak = 0,
          index = 0
        for (let j = 0; j < delta.count; j++) {
          const length = p.fromBufferAttribute(delta, j).length()
          if (length > peak) {
            peak = length
            index = j
          }
        }
        if (peak) blinks.push({ o, i, index })
      }
    })
    assert(blinks.length >= 2, 'Missing eyelid geometry in ' + file)
    let maxTurn = 0,
      height = 0
    const reference = new T.Vector3()
    for (let j = 0; j <= 650; j++) {
      pose.play(j / 50)
      const hand = pose.hand.getWorldPosition(new T.Vector3())
      if (!j) reference.copy(hand)
      height = Math.max(height, hand.y - reference.y)
      for (const b of joints) {
        const q = b.o.quaternion.clone().normalize()
        assert(q.toArray().every(Number.isFinite))
        if (!j) b.first = q
        else maxTurn = Math.max(maxTurn, b.last.angleTo(q))
        if (j === 650) assert(q.angleTo(b.first) < 0.00001, 'pose seam ' + b.o.name)
        b.last = q
      }
    }
    assert(maxTurn < 0.08, 'abrupt turn in ' + file)
    const length = reference.distanceTo(pose.hand.parent.getWorldPosition(new T.Vector3()))
    assert(height > 1.25 * length && height < 1.85 * length, 'hand lift ' + height)
    pose.play(3.26)
    const displacement = blinks.map(({ o, i, index }) => {
      assert(o.morphTargetInfluences[i] > 0.99)
      const at = () => o.localToWorld(o.getVertexPosition(index, new T.Vector3()))
      const closed = at()
      o.morphTargetInfluences[i] = 0
      const gap = closed.distanceTo(at())
      o.morphTargetInfluences[i] = 1
      return gap
    })
    const blink = Math.max(...displacement)
    assert(blink > 0.002 && blink < 0.024, 'blink displacement ' + blink)
    console.log(file, buffer.length, 'bytes', pose.stats, { maxTurn, height, blink })
  }
