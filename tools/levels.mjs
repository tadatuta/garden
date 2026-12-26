import { triptych } from '../src/world/index.js'
import { levelCache } from './level-cache.mjs'
const cpu = process.argv[2] === 'lite'
const { cache, save } = await levelCache(cpu, process.argv.includes('--reuse'))
const world = triptych({ render() {}, setRenderTarget() {} }, cpu, undefined, cache)
await save()
world.dispose()
