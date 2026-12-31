import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'
import fs from 'node:fs'
globalThis.self = globalThis
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
loader.register((p) => ({ name: 'dummy', loadTexture: async () => new T.Texture() }))
for (const file of process.argv.slice(2)) {
  const raw = fs.readFileSync(file)
  const { scene: s } = await loader.parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    ''
  )
  s.updateMatrixWorld(true)
  const bones = {},
    parts = {}
  s.traverse((o) => {
    if (o.isBone) bones[o.name.replace(/^Bip01_/, '')] = o.getWorldPosition(new T.Vector3()).toArray()
    if (!o.isSkinnedMesh || !/_(head|body)$/.test(o.material.name)) return
    const p = Array.from({ length: o.geometry.attributes.position.count }, (_, i) =>
      o.getVertexPosition(i, new T.Vector3()).applyMatrix4(o.matrixWorld).toArray()
    )
    parts[o.material.name.split('_').at(-1)] = { p, t: Array.from(o.geometry.index.array) }
  })
  fs.writeFileSync(file + '.json', JSON.stringify({ bones, ...parts }))
}
