import { createServer } from 'vite'
import fs from 'node:fs'
import { Texture, Vector3 } from 'three'
const vite = await createServer({
  root: process.cwd(),
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { loadHumanPackage, HumanAvatar } = await vite.ssrLoadModule('/hf/src/human/runtime.ts')
  const pkg = await loadHumanPackage('./hf/assets/human', {
    fetch: async (url) => {
      const b = fs.readFileSync(url)
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
    },
    loadTexture: async () => new Texture(),
  })
  for (const gender of [0, 1]) {
    const a = new HumanAvatar(pkg)
    await a.setConfig({
      gender,
      age: gender ? 0.23 : 0.2,
      muscle: gender ? 0.51 : 0.38,
      weight: gender ? 0.44 : 0.43,
      proportions: 0.58,
      asian: 0.04,
      african: 0.04,
      caucasian: 0.92,
      hair: null,
      clothes: [],
      eyebrows: null,
      eyelashes: null,
    })
    const g = a.body.geometry
    const bones = a.bones.map((b) => [b.name, ...b.getWorldPosition(new Vector3()).toArray()])
    const obj = { bones, faces: [...g.index.array], id: [...a.mh] }
    for (const k of ['position', 'skinIndex', 'skinWeight']) obj[k] = [...g.attributes[k].array]
    fs.writeFileSync((gender ? 'adam' : 'eve') + '.json', JSON.stringify(obj))
  }
} finally {
  await vite.close()
}
