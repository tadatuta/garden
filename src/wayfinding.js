// A temporary map above the canvas. Closing the native dialog preserves
// the running world's position, camera and flight mode.
export function wayfinding(canvas, player, clear, sound) {
  const modal = document.querySelector('#guide')
  const frame = modal.querySelector('iframe')
  const menu = modal.querySelector('nav')
  const flight = modal.querySelector('[data-do="fly"]')
  let lock = false,
    visit,
    changePace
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
      const params = new URLSearchParams(location.search)
      const url = new URL('./world.html', location.href)
      if (params.has('motion')) url.searchParams.set('motion', params.get('motion'))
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
    if (!modal.open || frame.hidden || !e.code.startsWith('Arrow') || e.target.matches?.('input')) return
    const doc = frame.contentDocument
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
    if (cmd === 'animation') changePace?.()
    if (cmd === 'mute') sound.toggle()
  })
  window.addEventListener('message', (e) => {
    if (!modal.open || e.source !== frame.contentWindow || e.origin !== location.origin) return
    if (e.data === 'close-chart') close()
    if (e.data?.type === 'pace') changePace?.(e.data.mode)
    if (e.data?.type === 'visit') {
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
    onPace(fn) {
      changePace = fn
    },
    onVisit(callback) {
      visit = callback
    },
    get open() {
      return modal.open
    },
  }
}
