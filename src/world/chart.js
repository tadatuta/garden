import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import '../style.css'
import './chart.css'
import { views, closeUps } from './map.js'
// Marks refer to the subject in the painting. Player positions are on
// nearby walkable ground, facing the subject from a useful distance.
const panels = [
  [
    'Рай',
    [
      ['horizon', 302, 125],
      ['animals', 121, 351],
      ['source', 214, 491],
      ['creation', 227, 746],
    ],
  ],
  [
    'Сад земных наслаждений',
    [
      ['crystal', 609, 211],
      ['rivers', 906, 211],
      ['circle', 913, 453],
      ['spiral', 1222, 433],
      ['rookery', 546, 601],
      ['fruit', 796, 633],
      ['egg', 912, 688],
      ['mussel', 719, 727],
      ['dew', 549, 720],
      ['amber', 1083, 686],
      ['nightbird', 1274, 657],
      ['blue', 853, 884],
      ['strawberry', 1022, 930],
      ['cave', 1307, 915],
    ],
  ],
  [
    'Ад',
    [
      ['fire', 1548, 155],
      ['treeman', 1563, 412],
      ['music', 1489, 644],
      ['throne', 1718, 682],
      ['dice', 1511, 881],
    ],
  ],
]
const frame = document.querySelector('#painting')
let id = 0
for (const [label, entries] of panels) {
  const section = document.createElement('section')
  const heading = document.createElement('h2')
  heading.textContent = label
  section.append(heading)
  document.querySelector('#scenes').append(section)
  const list = document.createElement('div')
  section.append(list)
  for (const [key, u, v] of entries) {
    const { name } = views[key]
    const number = String(++id).padStart(2, '0')
    const link = document.createElement('a')
    link.href = './?start=' + key
    const button = link.cloneNode()
    link.innerHTML = '<small>' + number + '</small>' + name
    button.setAttribute('aria-label', name)
    button.setAttribute('data-name', name)
    button.textContent = number
    button.className = u > 1470 ? 'west' : ''
    button.style.left = u / 18 + '%'
    button.style.top = v / 10.24 + '%'
    for (const [a, b] of [
      [button, link],
      [link, button],
    ]) {
      for (const event of ['pointerenter', 'focus'])
        a.addEventListener(event, () => b.classList.add('lit'))
      for (const event of ['pointerleave', 'blur'])
        a.addEventListener(event, () => b.classList.remove('lit'))
    }
    list.append(link)
    frame.append(button)
  }
}

// Entrances are separate from the numbered motifs so several views of
// one subject stay accessible without stacking pins on narrow screens.
const close = document.querySelector('#close nav')
for (const [start, variants] of Object.entries(closeUps)) {
  for (const [angle, view] of Object.entries(variants)) {
    const link = document.createElement('a')
    const label = document.createElement('span')
    const shot = document.createElement('img')
    link.href = './?' + new URLSearchParams({ start, view: angle })
    label.textContent = view.name
    shot.src = './details/' + start + '-' + angle + '.webp'
    shot.alt = ''
    shot.width = 480
    shot.height = 330
    link.append(shot, label)
    close.append(link)
  }
}
