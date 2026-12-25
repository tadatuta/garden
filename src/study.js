import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import './style.css'
import './study.css'
import { sheet, cx, cy, focal, viewAngle } from './cove/register.js'

const box = document.querySelector('#plate')
const slider = document.querySelector('#split')
// Register both pictures in the same coordinates. The 3:2 browser capture
// contains a little extra space beyond the painted left border.
const w = 1910,
  h = 1320
const captureHeight = 2 * focal * Math.tan((viewAngle(1.5) * Math.PI) / 360)
const captureWidth = captureHeight * 1.5
function place(el, left, top, width) {
  el.style.width = (width / w) * 100 + '%'
  el.style.left = (left / w) * 100 + '%'
  el.style.top = (top / h) * 100 + '%'
}
place(box.querySelector('.paint img'), 0, h / 2 - cy, sheet[0])
place(box.querySelector('.render'), cx - captureWidth / 2, (h - captureHeight) / 2, captureWidth)
function move() {
  box.style.setProperty('--split', slider.value + '%')
  slider.setAttribute('aria-valuetext', Math.round(slider.valueAsNumber) + '% оригинала')
}
slider.addEventListener('input', move)
move()
