import { assemble } from '../world/index.js'
import { startPanels } from '../world/paint.js'
import { readLevels } from '../world/reductions.js'
import { loadBaked } from '../world/landscape/load.js'
import { views } from '../world/map.js'

async function indices(lite) {
  if (!globalThis.DecompressionStream) return
  const r = await fetch('./world/' + (lite ? 'lite' : 'full') + '.idx')
  if (!r.ok) return
  const raw = new Response(r.body.pipeThrough(new DecompressionStream('gzip')))
  return readLevels(new Uint8Array(await raw.arrayBuffer()))
}

export async function landscape(renderer, lite, notify) {
  const phone = matchMedia('(pointer:coarse)').matches
  const { panels, ready } = startPanels(phone)
  const [cache, baked] = await Promise.all([
    indices(lite),
    __GARDEN_BAKED__ ? loadBaked(lite) : undefined,
    ready,
  ])
  const phases = assemble(renderer, lite, panels, cache, 'near', { handheld: phone, baked })
  for (let step = phases.next(); ; step = phases.next()) {
    if (step.done) return { w: step.value, views }
    notify(step.value)
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
}
