import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import './style.css'
import './study.css'
import './light.css'

const box = document.querySelector('#plate')
const slider = document.querySelector('#split')
function move() {
  box.style.setProperty('--split', slider.value + '%')
  slider.setAttribute('aria-valuetext', Math.round(slider.valueAsNumber) + '% прежнего кадра')
}
slider.addEventListener('input', move)
move()
const models = document.body.classList.contains('models')
const options = document.querySelectorAll('button[data-place]')
function choose(item) {
  for (const o of options) o.setAttribute('aria-pressed', o === item)
  const key = item.dataset.place
  const [start, view] = key.split('-')
  const folder = document.body.dataset.gallery ?? (models ? 'models' : 'details')
  for (const [selector, suffix, label] of [
    ['.render', 'new', 'после'],
    ['.paint img', 'old', 'до'],
  ]) {
    const img = box.querySelector(selector)
    img.src = './' + folder + '/' + key + '-' + suffix + '.webp'
    img.alt = item.textContent.trim() + ' ' + label + ' изменений'
  }
  const place = new URLSearchParams({ start })
  if (view) place.set('view', view)
  document.querySelector('.enter').href = './?' + place
  if (models) document.querySelector('#result').textContent = 'После · v' + item.dataset.step
}
for (const option of options)
  option.addEventListener('click', () => {
    choose(option)
    if (models) history.replaceState(null, '', '#' + option.dataset.place)
  })
if (models) {
  const fromHash = () =>
    choose(
      Array.from(options).find((item) => item.dataset.place === location.hash.slice(1)) ?? options[0]
    )
  fromHash()
  window.addEventListener('hashchange', fromHash)
}
