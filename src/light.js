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
const options = document.querySelectorAll('button[data-place]')
for (const item of options)
  item.addEventListener('click', () => {
    for (const o of options) o.setAttribute('aria-pressed', o === item)
    const key = item.dataset.place
    for (const [selector, suffix, label] of [
      ['.render', 'new', 'после'],
      ['.paint img', 'old', 'до'],
    ]) {
      const img = box.querySelector(selector)
      img.src = './details/' + key + '-' + suffix + '.webp'
      img.alt = item.textContent + ' ' + label + ' изменений'
    }
    document.querySelector('.enter').href = './?start=' + key
  })
