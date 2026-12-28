import { wayfinding } from './wayfinding.js'
import { soundscape } from './audio.js'
export function controls(canvas) {
  const sound = soundscape()
  let player,
    drag = null,
    pad = null,
    locked = false
  let hold = 0
  const guide = wayfinding(canvas, () => player, clear, sound)
  const lock = () => {
    if (!player || guide.open || document.pointerLockElement || locked) return
    try {
      canvas.requestPointerLock?.()?.catch(() => {
        locked = true
      })
    } catch {
      locked = true
    }
  }
  function clear() {
    clearTimeout(hold)
    player?.clear()
    drag = pad = null
  }
  window.addEventListener('blur', clear)
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Tab') {
      e.preventDefault()
      if (!e.repeat) guide.open ? guide.close() : guide.show(true)
      return
    }
    if (guide.open || e.repeat) return
    if (e.code === 'KeyP') {
      e.preventDefault()
      guide.changePace()
      return
    }
    sound.start()
    if (e.code === 'KeyG') player?.toggleFlight()
    if (e.code === 'Space') {
      e.preventDefault()
      player?.jump()
    }
    if (e.code === 'KeyM') sound.toggle()
    if (e.code === 'KeyF') {
      if (document.fullscreenElement) document.exitFullscreen()
      else canvas.parentElement.requestFullscreen?.().catch(() => {})
    }
    player?.keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => player?.keys.delete(e.code))
  canvas.onpointerdown = (e) => {
    sound.start()
    canvas.setPointerCapture(e.pointerId)
    const h = { id: e.pointerId, x: e.clientX, y: e.clientY, firstX: e.clientX, firstY: e.clientY }
    if (e.pointerType === 'touch' && h.x < innerWidth * 0.42) pad = h
    else {
      drag = h
      if (e.pointerType === 'touch') {
        clearTimeout(hold)
        hold = setTimeout(() => {
          if (drag === h) guide.show(false)
        }, 570)
      }
    }
  }
  canvas.onclick = (e) => {
    if (e.pointerType === 'mouse' || (!e.pointerType && matchMedia('(pointer:fine)').matches)) lock()
  }
  // A long press opens the dialog under the finger. Do not let the
  // release generate a second, synthetic click on the newly visible menu.
  canvas.addEventListener(
    'touchend',
    (e) => {
      if (guide.open && e.cancelable) e.preventDefault()
    },
    { passive: false }
  )
  canvas.onpointermove = (e) => {
    if (!player || document.pointerLockElement) return
    if (pad?.id === e.pointerId) {
      player.stick.x = (e.clientX - pad.x) / 52
      player.stick.y = (e.clientY - pad.y) / 52
      if (Math.hypot(player.stick.x, player.stick.y) > 1.96) player.keys.add('ShiftTouch')
      else player.keys.delete('ShiftTouch')
    }
    if (drag?.id === e.pointerId) {
      if (Math.hypot(e.clientX - drag.firstX, e.clientY - drag.firstY) > 2) clearTimeout(hold)
      player.turn((e.clientX - drag.x) * 0.004, (e.clientY - drag.y) * 0.004)
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) player?.turn(e.movementX * 0.0023, e.movementY * 0.0023)
  })
  canvas.onlostpointercapture = (e) => {
    if (pad?.id === e.pointerId) {
      player?.keys.delete('ShiftTouch')
      pad = null
      if (player) player.stick.x = player.stick.y = 0
    }
    if (drag?.id === e.pointerId) {
      clearTimeout(hold)
      drag = null
    }
  }
  return {
    sound,
    onVisit: guide.onVisit,
    onPace: guide.onPace,
    get paused() {
      return guide.open
    },
    bind(p) {
      player = p
    },
  }
}
