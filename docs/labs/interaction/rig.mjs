import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'

const dir = mkdtempSync(join(tmpdir(), 'garden-rig-'))
try {
  const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url))
  const asset = join(dir, 'test.glb')
  execFileSync(
    process.env.BLENDER || 'blender',
    ['-b', '--factory-startup', '-t', '2', '--python-exit-code', '1', '--python', fixture, '--', asset],
    { env: { ...process.env, BLENDER_USER_RESOURCES: dir } }
  )
  const bytes = readFileSync(asset)
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    ''
  )
  const anchor = scene.getObjectByName('Grip')
  const mesh = scene.getObjectByName('TestSkin')
  const pos = () => anchor.getWorldPosition(new Vector3())
  const origin = pos()
  assert.equal(anchor.userData.slot, 'fruit')
  assert.equal(anchor.parent.name, 'Wrist')
  assert(origin.distanceTo(new Vector3(0.12, 1.3, 0)) < 1e-5)
  assert.equal(mesh.isSkinnedMesh, true)
  assert.equal(mesh.morphTargetDictionary.Flex, 0)
  const weights = new Vector3().fromBufferAttribute(mesh.geometry.attributes.skinWeight, 0)
  assert(weights.distanceTo(new Vector3(0.5, 0.3, 0.2)) < 1e-5)
  anchor.parent.rotateZ(Math.PI / 4)
  assert(pos().distanceTo(origin) > 0.08)
  console.log('Blender → GLB → Three.js • shape key, skin weights, moving grip OK')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
