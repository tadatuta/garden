import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import './compare.css'

const el = (id) => document.getElementById(id)
const places = {
  group: ['Группа', 226, 740, 204],
  adam: ['Адам', 140, 756, 108],
  eve: ['Ева', 304, 732, 132],
  head: ['Лицо Адама', 135, 728, 51, 0.59, 0.02, 4.12],
  face: ['Лицо Евы', 314, 695, 53, -0.25, 0, 5.84],
  legs: ['Опоры', 166, 807, 84, 0.3, 0.08],
  profile: ['Поворот Евы', 306, 735, 137, -0.91, 0, 5.84],
  back: ['Со спины', 225, 740, 202, Math.PI, 0, 4.12],
  panel: ['В пейзаже', 226, 740, 204],
}
const image = (model, id) => './forge/' + model + '-' + id + '.webp'
let view = 'group',
  mode = 'both',
  viewer,
  rotating = false
function select(id, on) {
  el(id).setAttribute('aria-pressed', String(on))
}
function split() {
  el('stage').style.setProperty(
    '--split',
    (mode === 'both' ? el('slider').value : mode === 'main' ? 100 : 0) + '%'
  )
}
function show(which) {
  mode = which
  for (const id of ['hf', 'both', 'main']) select(id, id === mode)
  el('slider').hidden = el('rule').hidden = mode !== 'both'
  split()
  if (rotating) viewer.show(mode)
  el('hint').textContent = rotating
    ? 'Потяните, чтобы повернуть группу. Колесо меняет масштаб.'
    : mode === 'both'
      ? 'Сдвиньте границу. Слева — main, справа — HumanForge.'
      : 'Выберите другую версию для того же ракурса.'
}
let animation = 0
function pause() {
  cancelAnimationFrame(animation)
  animation = 0
  el('play').textContent = 'Пуск'
}
function stamp(t) {
  el('scrub').value = t
  el('stamp').textContent = t.toFixed(2).replace('.', ',') + ' с'
}
function pose(t) {
  stamp(t)
  viewer.seek(t)
}
el('scrub').oninput = () => {
  pause()
  pose(el('scrub').valueAsNumber)
}
el('play').onclick = () => {
  if (animation) return pause()
  const start = performance.now() - 1000 * el('scrub').valueAsNumber
  el('play').textContent = 'Пауза'
  function frame(now) {
    pose(Math.max(0, (now - start) / 1000) % 13)
    animation = requestAnimationFrame(frame)
  }
  animation = requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
function change(id) {
  pause()
  stamp(places[id][6] || 0)
  view = id
  for (const key in places) select('angle-' + key, id === key)
  const reference = { panel: 'group', back: 'group', profile: 'eve' }[id] || id
  el('after').src = image('hf', id)
  el('before').src = image('main', id)
  el('source').href = el('bosch').src = image('bosch', reference)
  const preset = { head: 'adam', face: 'eve', adam: 'adam', eve: 'eve', profile: 'eve' }[id] || 'panel'
  el('new').href = './?start=creation&view=' + preset
  el('old').href = el('new').href + '&figures=main'
  el('time').textContent = (places[id][6] || 0).toFixed(2).replace('.', ',') + ' с'
  if (rotating && id === 'panel') stop()
  if (rotating) viewer.frame(places[id])
  el('live').hidden = id === 'panel'
  history.replaceState(null, '', '#' + id)
}
function stop() {
  pause()
  rotating = false
  el('transport').hidden = true
  el('time').hidden = false
  select('live', false)
  el('live').textContent = 'Вращать в 3D'
  viewer.canvas.hidden = true
  show('both')
}
el('live').onclick = async () => {
  if (rotating) return stop()
  const wait = el('wait')
  try {
    el('live').disabled = true
    wait.hidden = false
    wait.textContent = 'Загружаем 3D-модели…'
    viewer ??= await (await import('./viewer.js')).viewer(el('stage'))
    if (view === 'panel') {
      viewer.canvas.hidden = true
      return
    }
    rotating = true
    el('transport').hidden = false
    el('time').hidden = true
    stamp(places[view][6] || 0)
    viewer.canvas.hidden = false
    select('live', true)
    el('live').textContent = 'К снимкам'
    viewer.frame(places[view])
    show(mode === 'main' ? 'main' : 'hf')
  } catch (error) {
    console.error(error)
    el('hint').textContent = 'Не удалось запустить WebGL. Сравнение снимков доступно.'
  } finally {
    el('live').disabled = false
    wait.hidden = true
  }
}
for (const [key, [title]] of Object.entries(places)) {
  const button = document.createElement('button')
  button.textContent = title
  button.id = 'angle-' + key
  button.onclick = () => change(key)
  el('angles').append(button)
}
for (const key of ['main', 'both', 'hf'])
  el(key).onclick = () => {
    if (key === 'both' && rotating) return stop()
    show(key)
  }
el('slider').oninput = split
const hash = location.hash.slice(1)
change(Object.hasOwn(places, hash) ? hash : 'group')
show('both')
