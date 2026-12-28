import { panels } from './marks.js'
import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import '../style.css'
import './chart.css'
import { views, closeUps } from './map.js'
// Marks refer to the subject in the painting. Player positions are on
// nearby walkable ground, facing the subject from a useful distance.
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
// Many newer entrances have no thumbnail yet. Keep them as text links
// without requesting a missing image for every stop on the map.
const thumbnails = new Set(Object.keys(import.meta.glob('/public/details/*.webp')))
for (const [start, variants] of Object.entries(closeUps)) {
  for (const [angle, view] of Object.entries(variants)) {
    const link = document.createElement('a')
    const label = document.createElement('span')
    const file = start + '-' + angle + '.webp'
    link.href = './?' + new URLSearchParams({ start, view: angle })
    label.textContent = view.name
    if (thumbnails.has('/public/details/' + file)) {
      const shot = document.createElement('img')
      shot.src = './details/' + file
      shot.alt = ''
      shot.width = 480
      shot.height = 330
      shot.loading = 'lazy'
      link.append(shot)
    } else link.className = 'text-view'
    link.append(label)
    close.append(link)
  }
}

import { movement, remember } from './mode.js'
const explanation = {
  near: 'Люди и звери меняют позы и отходят на несколько шагов.',
  posed: 'Жесты, мимика и взгляды в исходной композиции. Кавалькада продолжает путь.',
  still: 'Мир застыл. Можно ходить, летать и менять ракурс. Клавиша P возвращает движение.',
  roam: 'Часть обитателей навещает соседние группы и возвращается обратно.',
}
const choices = document.querySelector('#motion')
function select(mode, save) {
  choices.querySelector('[value="' + mode + '"]').checked = true
  document.querySelector('#pace-note').textContent = explanation[mode]
  if (save) {
    if (window.frameElement?.id === 'walk-chart')
      window.parent.postMessage({ type: 'pace', mode }, location.origin)
    else remember(mode)
  }
  // Keep explicit choices in the link, including on browsers without storage.
  for (const a of document.querySelectorAll('#painting a,#scenes a,#close a,header .enter')) {
    const params = new URL(a.href).searchParams
    if (save || mode !== 'near' || location.search.includes('motion=')) params.set('motion', mode)
    a.href = './?' + params
  }
  if (save) {
    const page = new URL(location.href)
    page.searchParams.set('motion', mode)
    history.replaceState(null, '', page)
  }
}
select(movement(), false)
choices.addEventListener('change', (e) => select(e.target.value, true))

// An ordinary click inside the game reuses the loaded scene. Outside
// that dialog these are plain deep links, also usable in a new tab.
if (window.frameElement?.id === 'walk-chart') {
  document.querySelectorAll('a:not([href^="#"])').forEach((link) => (link.target = '_parent'))
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a')
    if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey)
      return
    const params = new URL(link.href).searchParams
    if (!params.has('start')) return
    e.preventDefault()
    window.parent.postMessage(
      {
        type: 'visit',
        start: params.get('start'),
        view: params.get('view'),
        mode: choices.querySelector(':checked').value,
      },
      location.origin
    )
  })
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Escape') {
      e.preventDefault()
      window.parent.postMessage('close-chart', location.origin)
    }
  })
}
