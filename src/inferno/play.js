import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import '../genesis/eden.css'
import * as T from 'three'
import { genesis } from '../genesis/placement.js'
import { landscape } from '../genesis/landscape.js'
import { walker, ready } from '../walker.js'

const $ = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
const lite = params.get('quality') !== 'full'
const canvas = document.querySelector('canvas')
const camera = new T.PerspectiveCamera(60, 1, 0.025, 400)
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const gl = renderer.getContext()
const debug = gl.getExtension('WEBGL_debug_renderer_info')
const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const pressed = (id, state) => $(id).setAttribute('aria-pressed', String(state))
let changed = true
function resize() {
  renderer.setPixelRatio(software ? 0.8 : Math.min(devicePixelRatio, lite ? 1.5 : 2))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  changed = true
}
resize()
addEventListener('resize', resize)
async function play() {
  const { soma, at, group } = await genesis(lite)
  const { w, views } = await landscape(renderer, lite, soma, at, (p) => {
    $('notice').textContent = 'Загружаем мир · ' + p + '%'
  })
  w.scene.add(group)
  const menu = $('destinations')
  w.inferno.camera = camera
  w.delights.camera = camera
  const garden = w.delights.views
  const east = w.inferno.views
  for (const [label, list] of [
    ['Сад земных наслаждений', garden],
    ['Ад', east],
    [
      'Остальные сцены',
      Object.fromEntries(Object.entries(views).filter(([key]) => !east[key] && !garden[key])),
    ],
  ]) {
    const section = document.createElement('optgroup')
    section.label = label
    for (const [key, item] of Object.entries(list)) section.append(new Option(item.name, key))
    menu.append(section)
  }
  await ready
  let person,
    paused = false,
    audio
  function travel(key) {
    if (!Object.hasOwn(views, key)) key = 'garden'
    const dest = views[key]
    menu.value = key
    document.querySelector('small').textContent =
      'Иероним Босх  /  ' + (east[key] ? 'Ад' : garden[key] ? 'Сад' : dest.x < -36 ? 'Рай' : 'Триптих')
    document.querySelector('h1').textContent = dest.name
    document.title = dest.name + ' · Иероним Босх'
    canvas.setAttribute('aria-label', dest.name + ', объёмная сцена')
    camera.fov = dest.fov ?? 64
    camera.updateProjectionMatrix()
    if (!person) person = walker(w, camera, dest)
    else person.arrive(dest)
    const url = new URL(location.href)
    url.searchParams.set('start', key)
    history.replaceState(null, '', url)
    changed = true
    canvas.focus()
  }
  menu.onchange = () => travel(menu.value)
  travel(params.get('start') ?? 'garden')
  $('nature').onclick = async () => {
    const button = $('nature')
    const on = button.getAttribute('aria-pressed') !== 'true'
    button.disabled = true
    try {
      if (!audio) audio = await (await import('../genesis/nature.js')).nature()
      await audio.enable(on && !paused, !on)
      pressed('nature', on)
    } catch (e) {
      $('notice').textContent = 'Звук недоступен'
      $('notice').hidden = false
      setTimeout(() => ($('notice').hidden = true), 2800)
      console.error(e)
    } finally {
      button.disabled = false
    }
  }
  $('pause').onclick = () => {
    paused = !paused
    w.inferno.paused = paused
    w.delights.paused = paused
    pressed('pause', paused)
    $('pause').textContent = paused ? '▷' : 'Ⅱ'
    if ($('nature').getAttribute('aria-pressed') === 'true') audio.enable(!paused)
    changed = true
  }
  function zoom(factor) {
    camera.fov = T.MathUtils.clamp(camera.fov / factor, 12, 85)
    camera.updateProjectionMatrix()
    changed = true
  }
  $('zoomIn').onclick = () => zoom(1.35)
  $('zoomOut').onclick = () => zoom(1 / 1.35)
  $('flight').onclick = () => {
    person.toggleFlight()
    canvas.focus()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.001))
  }
  canvas.onpointerdown = (e) => {
    canvas.focus()
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.43 && !pad)
      pad = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  let pad
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId !== pad?.id) return
    person.stick.x = person.stick.y = 0
    pad = null
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId === pad?.id) {
      const dx = e.clientX - pad.x,
        dy = e.clientY - pad.y,
        len = Math.max(54, Math.hypot(dx, dy))
      person.stick.x = dx / len
      person.stick.y = dy / len
    } else if (e.buttons) {
      person.turn(e.movementX * 0.003, e.movementY * 0.003)
      changed = true
    }
  }
  addEventListener('keydown', (e) => {
    if (e.target === menu || (e.target.tagName === 'BUTTON' && e.code === 'Space')) return
    if (!e.repeat && e.code === 'KeyF') person.toggleFlight()
    if (e.code === 'Escape') travel(east[menu.value] ? 'hell' : 'garden')
    person.keys.add(e.code)
  })
  addEventListener('keyup', (e) => person.keys.delete(e.code))
  addEventListener('blur', () => person.clear())
  const position = new T.Vector3(),
    orientation = new T.Quaternion(),
    eden = at(512, 343, 0)
  let previous = performance.now(),
    clock = 0,
    last = -Infinity
  function draw(ms) {
    const dt = Math.min(0.1, (ms - previous) / 1000)
    previous = ms
    position.copy(camera.position)
    orientation.copy(camera.quaternion)
    person.tick(dt)
    pressed('flight', person.flying)
    const eye = camera.position
    changed ||= position.distanceToSquared(eye) > 1e-6 || orientation.angleTo(camera.quaternion) > 1e-6
    if (!paused) clock += dt
    if (changed || (!paused && ms - last >= 33)) {
      if (eye.distanceToSquared(eden) < 900) group.userData.update(clock)
      w.uniforms.time.value = clock
      for (const animate of w.animate) animate(clock, eye)
      w.perform(clock, eye)
      w.followHerd()
      w.detailAt(eye, clock)
      w.draw(renderer, camera)
      audio?.update(clock, camera, w)
      changed = false
      last = ms
    }
    requestAnimationFrame(draw)
  }
  draw(previous)
  $('notice').hidden = true
  document.body.dataset.mode = 'walk'
  canvas.focus()
}
play().catch((e) => {
  $('notice').textContent = 'Не удалось загрузить мир. Обновите страницу, чтобы повторить попытку.'
  console.error(e)
})
