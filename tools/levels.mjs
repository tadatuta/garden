import { triptych } from '../src/world/index.js'
import { levelCache } from './level-cache.mjs'
const lite = process.argv[2] === 'lite'
const { cache, save } = await levelCache(lite, false)
triptych({ render() {}, setRenderTarget() {} }, lite, undefined, cache)
await save()
