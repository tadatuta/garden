import { modes, movement, remember, runningMode } from './world/mode.js'

// A temporary map above the canvas. Closing the native dialog preserves
// the running world's position, camera and flight mode.
export function wayfinding(canvas, player, clear, sound) {
  const modal = document.querySelector('#guide')
  const frame = modal.querySelector('iframe')
  const menu = modal.querySelector('nav')
  const flight = modal.querySelector('[data-do="fly"]')
  let lock = false,
    visit,
    applyPace
  // The map can open while the renderer is still loading. Own the
  // selection here and hand the latest pair to the world when ready.
  let mode = movement()
  let running = runningMode(mode)
  const animation = modal.querySelector('[data-do="animation"]')
  function displayMode() {
    canvas.dataset.motion = mode
    animation.textContent = mode === 'still' ? 'Оживить мир' : 'Остановить мир'
  }
  displayMode()
  function changePace(next = mode === 'still' ? running : 'still') {
    if (!modes.includes(next)) return
    mode = next
    if (mode !== 'still') running = mode
    applyPace?.(mode, running)
    remember(mode, running)
    const url = new URL(location.href)
    url.searchParams.set('motion', mode)
    history.replaceState(null, '', url)
    displayMode()
  }
  function close() {
    if (!modal.open) return
    modal.close()
    // Chromium may otherwise leave focus inside the now-hidden map.
    canvas.focus({ preventScroll: true })
  }
  function show(map) {
    if (!modal.open) {
      lock = document.pointerLockElement === canvas
      if (lock) document.exitPointerLock()
      clear()
      sound.pause(true)
      modal.showModal()
    }
    if (map) {
      const url = new URL('./world.html', location.href)
      url.searchParams.set('motion', mode)
      if (frame.contentWindow.location.href !== url.href) frame.contentWindow.location.replace(url.href)
    } else {
      flight.textContent = player()?.flying ? 'Приземлиться' : 'Взлететь'
      menu.querySelector('[data-do="sit"]').textContent = player()?.crouched ? 'Встать' : 'Присесть'
      menu.querySelector('[data-do="jump"]').hidden = !!player()?.flying
      menu.querySelector('[data-do="sit"]').hidden = !!player()?.flying
    }
    menu.hidden = map
    frame.hidden = !map
    modal.classList.toggle('map', map)
    // When the menu changes to the map, its active button becomes hidden.
    if (map) modal.querySelector('[data-do="close"]').focus({ preventScroll: true })
  }
  // Native dialogs focus the return button. Arrow keys can enter the
  // list of destinations, while Tab/Escape still close the overlay.
  function navigate(e) {
    if (!modal.open || frame.hidden) return
    const doc = frame.contentDocument
    const scroll = doc.scrollingElement
    if (scroll && ['PageDown', 'PageUp', 'Home', 'End'].includes(e.code)) {
      e.preventDefault()
      const step = scroll.clientHeight * 0.9
      if (e.code === 'Home' || e.code === 'End')
        scroll.scrollTop = e.code === 'Home' ? 0 : scroll.scrollHeight
      else scroll.scrollTop += e.code === 'PageDown' ? step : -step
      return
    }
    if (!e.code.startsWith('Arrow') || e.target.matches?.('input')) return
    const stops = [...doc.querySelectorAll('header .enter,#scenes a,#close a')]
    if (!stops.length) return
    e.preventDefault()
    const index = stops.indexOf(doc.activeElement)
    const forward = e.code === 'ArrowDown' || e.code === 'ArrowRight'
    const next =
      index === -1
        ? forward
          ? 0
          : stops.length - 1
        : (index + (forward ? 1 : -1) + stops.length) % stops.length
    stops[next].focus({ preventScroll: true })
    stops[next].scrollIntoView({ block: 'center', inline: 'nearest' })
  }
  modal.addEventListener('keydown', navigate)
  frame.addEventListener('load', () => frame.contentWindow.addEventListener('keydown', navigate))
  modal.addEventListener('close', () => {
    if (modal.open) return
    // Includes native Escape and the browser back action on mobile.
    canvas.focus({ preventScroll: true })
    sound.pause(false)
    if (lock) canvas.requestPointerLock?.()?.catch(() => {})
    lock = false
  })
  modal.addEventListener('click', (e) => {
    const cmd = e.target.closest('button')?.dataset.do
    if (!cmd) return
    if (cmd === 'map') {
      show(true)
      return
    }
    close()
    if (cmd === 'fly') player()?.toggleFlight()
    if (cmd === 'sit') player()?.toggleCrouch()
    if (cmd === 'jump') player()?.jump()
    if (cmd === 'animation') changePace()
    if (cmd === 'mute') sound.toggle()
  })
  window.addEventListener('message', (e) => {
    if (!modal.open || e.source !== frame.contentWindow || e.origin !== location.origin) return
    if (e.data === 'close-chart') close()
    if (e.data?.type === 'pace' && modes.includes(e.data.mode)) changePace(e.data.mode)
    if (e.data?.type === 'visit' && modes.includes(e.data.mode)) {
      if (e.data.mode !== mode) changePace(e.data.mode)
      close()
      if (visit) visit(e.data)
      else {
        const params = new URLSearchParams({ start: e.data.start, motion: e.data.mode })
        if (e.data.view) params.set('view', e.data.view)
        location.search = params
      }
    }
  })
  return {
    show,
    close,
    changePace,
    onPace(fn) {
      applyPace = fn
      fn(mode, running)
    },
    onVisit(callback) {
      visit = callback
    },
    get open() {
      return modal.open
    },
  }
}
