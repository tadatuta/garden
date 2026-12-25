import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import { views, entrance } from './world/map.js'
import { controls } from './input.js'
const canvas = document.querySelector('canvas')
const input = controls(canvas)
try {
  const url = new URL(location.href)
  const start = url.searchParams.get('start') ?? 'world'
  if (!Object.hasOwn(views, start)) {
    url.searchParams.delete('start')
    url.searchParams.delete('view')
    history.replaceState(null, '', url)
  }
  const entry = Object.hasOwn(views, start) ? start : 'world'
  document.querySelector('#arrival strong').textContent = entrance(
    entry,
    url.searchParams.get('view')
  ).name
  if (views[entry].u > 1376) document.body.style.backgroundImage = 'url("./hell.webp")'
  if (views[entry].u < 432) document.body.style.backgroundImage = 'url("./eden.webp")'
  const { game } = await import('./game.js')
  await game(canvas, input, entry, url.searchParams.get('view'))
} catch (error) {
  document.getElementById('arrival').hidden = true
  console.error(error)
  const failure = document.getElementById('failure')
  failure.hidden = false
  failure.textContent = error.message.includes('WebGL')
    ? error.message
    : 'Не удалось открыть сад. Обновите страницу, чтобы повторить загрузку.'
}
