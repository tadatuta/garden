import { controls } from './input.js'
const canvas = document.querySelector('canvas')
const input = controls(canvas)
try {
  const { game } = await import('./game.js')
  const panel = new URLSearchParams(location.search).get('start')
  await game(canvas, panel === 'eden' ? 0 : panel === 'hell' ? 2 : 1, input, panel === 'birds')
} catch (error) {
  console.error(error)
  const failure = document.getElementById('failure')
  failure.hidden = false
  failure.textContent = error.message.includes('WebGL')
    ? error.message
    : 'Не удалось открыть сад. Обновите страницу, чтобы повторить загрузку.'
}
