import { delights } from '../delights/index.js'
import { populate } from '../inferno/index.js'
import { install } from './placement.js'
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

export async function landscape(renderer, lite, soma, at, notify) {
  const phone = matchMedia('(pointer:coarse)').matches
  const { panels, ready } = startPanels(phone)
  const [cache, baked] = await Promise.all([
    indices(lite),
    __GARDEN_BAKED__ ? loadBaked(lite) : undefined,
    ready,
  ])
  const phases = assemble(renderer, lite, panels, cache, 'near', { handheld: phone, baked })
  for (let step = phases.next(); ; step = phases.next()) {
    if (step.done) {
      const w = step.value
      w.inferno = await populate(w, soma, async (f) => {
        notify(Math.round(66 + 15 * f))
        await new Promise(requestAnimationFrame)
      })
      w.delights = await delights(w, soma, async (f) => {
        notify(Math.round(81 + 18 * f))
        await new Promise(requestAnimationFrame)
      })
      install(w, at)
      notify(100)
      const creation = { name: 'Рай · Сотворение Евы', x: -55.35, z: 37.2, yaw: -0.205, pitch: 0.3 }
      return { w, views: { creation, ...views, ...w.delights.views, ...w.inferno.views } }
    }
    notify(Math.round((step.value * 66) / 18))
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
}
