import { soundscape } from './audio.js'
export function controls(canvas) {
  const sound = soundscape()
  let player,
    drag = null,
    pad = null,
    locked = false
  const lock = () => {
    if (!player || document.pointerLockElement || locked) return
    try {
      canvas.requestPointerLock?.()?.catch(() => {
        locked = true
      })
    } catch {
      locked = true
    }
  }
  function clear() {
    player?.clear()
    drag = pad = null
  }
  window.addEventListener('blur', clear)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return
    sound.start()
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
    const h = { id: e.pointerId, x: e.clientX, y: e.clientY }
    if (e.pointerType === 'touch' && h.x < innerWidth * 0.42) pad = h
    else drag = h
  }
  canvas.onclick = (e) => {
    if (e.pointerType === 'mouse' || (!e.pointerType && matchMedia('(pointer:fine)').matches)) lock()
  }
  canvas.onpointermove = (e) => {
    if (!player || document.pointerLockElement) return
    if (pad?.id === e.pointerId) {
      player.stick.x = (e.clientX - pad.x) / 52
      player.stick.y = (e.clientY - pad.y) / 52
    }
    if (drag?.id === e.pointerId) {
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
      pad = null
      if (player) player.stick.x = player.stick.y = 0
    }
    if (drag?.id === e.pointerId) drag = null
  }
  return {
    sound,
    bind(p) {
      player = p
    },
  }
}
