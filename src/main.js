import { views } from './world/map.js'
import { controls } from './input.js'
const canvas = document.querySelector('canvas')
const input = controls(canvas)
try {
  const panel = new URLSearchParams(location.search).get('start')
  const world = Object.hasOwn(views, panel)
  if (world && views[panel].u > 1376) document.body.style.backgroundImage = 'url("./hell.webp")'
  if (world && views[panel].u < 432) document.body.style.backgroundImage = 'url("./eden.webp")'
  if (panel === 'birds') {
    document.body.style.backgroundImage = 'url("./plumage.webp")'
    document.body.style.backgroundPosition = 'center'
  }
  const { game } = await import('./game.js')
  await game(
    canvas,
    world ? 3 : panel === 'eden' ? 0 : panel === 'hell' ? 2 : 1,
    input,
    panel === 'birds'
  )
} catch (error) {
  console.error(error)
  const failure = document.getElementById('failure')
  failure.hidden = false
  failure.textContent = error.message.includes('WebGL')
    ? error.message
    : 'Не удалось открыть сад. Обновите страницу, чтобы повторить загрузку.'
}
