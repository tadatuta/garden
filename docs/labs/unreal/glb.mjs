// Round-trip the Blender scene into a single playable glTF animation.
// From the repo root: node docs/labs/unreal/glb.mjs path/to/pair.blend
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import assert from 'node:assert/strict'

const source = process.argv[2]
if (!source) throw Error('Pass the .blend produced by blender.py')
await mkdir('dist', { recursive: true })
const target = resolve('dist/garden-pair.glb')
const script = `
import bpy,sys
bpy.context.scene.frame_set(0)
bpy.ops.export_scene.gltf(
    filepath=sys.argv[-1], export_format='GLB',
    export_cameras=True, export_lights=True,export_frame_range=True,
    export_animation_mode='SCENE', export_frame_step=1,
    export_force_sampling=True, export_animations=True,export_skins=True,export_morph=False)
`
execFileSync(
  process.env.BLENDER || 'blender',
  ['-b', resolve(source), '-t', '2', '--python-exit-code', '1', '--python-expr', script, '--', target],
  { stdio: 'inherit' }
)

// Blender emits independent clips for the two armatures and the fruit.
// Their timelines coincide. Reindex samplers without altering any keyframes.
const data = await readFile(target)
assert.equal(data.toString('ascii', 0, 4), 'glTF')
const size = data.readUInt32LE(12)
const doc = JSON.parse(data.toString('utf8', 20, 20 + size))
const merged = { name: 'Встреча в саду', channels: [], samplers: [] }
const pairs = new Set()
for (const item of doc.animations) {
  for (const c of item.channels) {
    const key = c.target.node + '/' + c.target.path
    assert(!pairs.has(key))
    pairs.add(key)
    merged.channels.push({ ...c, sampler: c.sampler + merged.samplers.length })
  }
  merged.samplers.push(...item.samplers)
}
doc.animations = [merged]
const strings = Buffer.from(JSON.stringify(doc))
const payload = Buffer.alloc(Math.ceil(strings.length / 4) * 4, 32)
strings.copy(payload)
const header = data.subarray(0, 20)
header.writeUInt32LE(data.length + payload.length - size, 8)
header.writeUInt32LE(payload.length, 12)
const file = Buffer.concat([header, payload, data.subarray(20 + size)])
const { scene, animations } = await new GLTFLoader().parseAsync(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  ''
)
const meshes = [],
  v = new Vector3(),
  p = v.clone()
scene.traverse((o) => {
  if (o.isSkinnedMesh) meshes.push(o)
})
assert.equal(meshes.length, 2)
assert.equal(animations.length, 1)
assert.equal(animations[0].duration, 9.5)
const apple = scene.getObjectByName('Fruit')
const mixer = new AnimationMixer(scene)
const action = mixer.clipAction(animations[0])
action.setLoop(LoopOnce, 1)
action.clampWhenFinished = true
action.play()
for (const t of [0, 3.65, 6, 7.5, 9.5]) {
  mixer.setTime(t)
  scene.updateMatrixWorld(true)
  apple.getWorldPosition(p)
  const gaps = meshes.map((m) => {
    let d = Infinity
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      v.fromBufferAttribute(m.geometry.attributes.position, i)
      m.applyBoneTransform(i, v)
      d = Math.min(d, v.applyMatrix4(m.matrixWorld).distanceTo(p))
    }
    return (d - 0.103) * 1000
  })
  console.log(t, 's, surface gaps in mm', gaps)
  if (t === 3.65) {
    assert(p.distanceTo(new Vector3(0, 2.394, 0.347)) < 0.0001)
    assert(gaps.every((x) => Math.abs(x) < 0.1))
  }
  if (t === 0 || t === 6) assert.equal(gaps.filter((x) => Math.abs(x) < 0.1).length, 1)
  if (t > 7) assert(gaps.every((x) => x > 0))
  if (t === 9.5) assert(p.distanceTo(new Vector3(0.63961, 1.15883, 0.5491)) < 0.0001)
}
await writeFile(target, file)
