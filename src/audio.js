import { orchestra } from './acoustics.js'
// Environment loops have a short equal-power overlap at the wrap.
function loopBuffer(ctx, buffer) {
  const size = Math.round(buffer.sampleRate * 1.15)
  const n = buffer.length - size
  const out = ctx.createBuffer(buffer.numberOfChannels, n, buffer.sampleRate)
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch),
      dst = out.getChannelData(ch)
    dst.set(src.subarray(size))
    for (let i = 0; i < size; i++) {
      const a = (Math.PI * 0.5 * i) / size
      dst[n - size + i] = dst[n - size + i] * Math.cos(a) + src[i] * Math.sin(a)
    }
  }
  return out
}
export function soundscape() {
  let ctx,
    master,
    noise,
    paused = false,
    muted = false,
    parity = 1
  let foley, local
  const sounds = {}
  const music = 'score'
  async function load(name) {
    const response = await fetch('./sound/' + name + '.mp3')
    if (!response.ok) throw Error(name)
    const clip = await ctx.decodeAudioData(await response.arrayBuffer())
    if (name === 'foley') {
      foley = clip
      return
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    gain.gain.value = 0
    src.buffer = name === music ? clip : loopBuffer(ctx, clip)
    src.loop = true
    src.connect(gain).connect(pan).connect(master)
    sounds[name] = { src, gain: gain.gain, pan: pan.pan }
    src.start()
  }
  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume()
      return
    }
    if (!window.AudioContext) return
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.84
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    for (const name of ['garden', 'spring', 'fire', music, 'foley']) load(name).catch(console.warn)
  }
  // Short, irregular impacts at two positions on the oval procession.
  let nextBeat = 0
  function hooves(x, z, angle, t) {
    if (muted || t < nextBeat) return
    const a = Math.atan2((z + 16.8) / 9.1, (x - 1.04) / 19.7)
    const dx = 1.04 + 19.7 * Math.cos(a) - x,
      dz = -16.8 + 9.1 * Math.sin(a) - z
    const d = Math.hypot(dx, dz)
    if (d >= 14) return
    nextBeat = t + 0.24 + Math.random() * 0.21
    for (const offset of [0, 0.08 + Math.random() * 0.088]) {
      const hit = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner()
      const start = t + offset
      hit.buffer = noise
      hit.playbackRate.value = 0.71 + Math.random() * 0.58
      filter.type = 'lowpass'
      filter.Q.value = 5
      filter.frequency.setValueAtTime(690 + Math.random() * 320, start)
      filter.frequency.exponentialRampToValueAtTime(112, start + 0.074)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.074 * (1 - d / 14), start + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.117)
      pan.pan.value = (dx * Math.cos(angle) - dz * Math.sin(angle)) / Math.max(d, 2)
      hit.connect(filter).connect(gain).connect(pan).connect(master)
      hit.start(start)
    }
  }

  function mix(camera, world) {
    if (foley && world) {
      local ??= orchestra(world, ctx, master, foley)
      local(camera, !muted && !document.hidden && !paused)
    }
    if (!ctx) return
    const { x, z } = camera.position,
      angle = camera.rotation.y
    const zone = x < -37 ? 0 : x > 38 ? 2 : 1
    const dx = x + (zone === 0 ? 54.72 : -0.56),
      dz = z + (zone === 0 ? 5.28 : 33.24)
    const dist = Math.hypot(dx, dz),
      t = ctx.currentTime
    const side = (-dx * Math.cos(angle) + dz * Math.sin(angle)) / Math.max(dist, 1)
    const bx = x + 26,
      bz = z - 8,
      shore = Math.hypot(bx, bz)
    const birds = zone === 1 ? Math.max(0, 1 - shore / 18) : 0
    const bank = (-bx * Math.cos(angle) + bz * Math.sin(angle)) / Math.max(shore, 1)
    const east = Math.min(1, Math.max(0, (x - 32) / 10))
    if (zone === 1) hooves(x, z, angle, t)
    const levels = {
      garden: (1 - east) * (zone === 0 ? 25 : 16 + 5 * birds),
      spring: (1 - east) * Math.min(3.5, 41 / (dist + 2) + 1.92 * birds),
      fire: east * (0.26 + 0.56 * Math.min(1, Math.max(0, (-z - 8) / 31))),
      score: (1 - east) * Math.max(0.15, 0.57 - dist / 92),
    }
    for (const [name, s] of Object.entries(sounds)) {
      s.gain.setTargetAtTime(levels[name], t, 0.46)
      if (name === 'spring') s.pan.setTargetAtTime((side * (1 - birds) + bank * birds) * 0.92, t, 0.12)
      if (name === 'garden') s.pan.setTargetAtTime(bank * birds * 0.49, t, 0.24)
      if (name === 'score') s.src.playbackRate.setTargetAtTime(zone === 0 ? 0.89 : 1, t, 0.85)
      if (name === 'garden') s.src.playbackRate.setTargetAtTime(zone === 0 ? 1.12 : 1, t, 0.61)
    }
  }
  // A coin against the side of the pit. Two very short, inharmonic
  // partials are damped by the same filtered noise used for wet steps.
  function ducat(camera, x, z, k) {
    if (!ctx || muted || document.hidden || ctx.state !== 'running') return
    const dx = x - camera.position.x,
      dz = z - camera.position.z
    const d = Math.hypot(dx, dz, camera.position.y)
    if (d >= 15) return
    const start = ctx.currentTime,
      pan = ctx.createStereoPanner()
    pan.pan.value = (dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y)) / Math.max(d, 1)
    pan.connect(master)
    const volume = (1 - d / 15) ** 1.45
    function decay(node, peak, duration) {
      const envelope = ctx.createGain()
      envelope.gain.setValueAtTime(0.00001, start)
      envelope.gain.exponentialRampToValueAtTime(0.00001 + peak * volume, start + 0.005)
      envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration)
      node.connect(envelope).connect(pan)
    }
    for (const ratio of [1, 1.736]) {
      const partial = ctx.createOscillator()
      partial.frequency.value = (1645 + 47 * k) * ratio
      decay(partial, 0.033 / ratio, 0.37 / ratio)
      partial.start(start)
      partial.stop(start + 0.4)
    }
    const bubble = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    bubble.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(265, start)
    filter.frequency.exponentialRampToValueAtTime(1077, start + 0.138)
    bubble.connect(filter)
    decay(filter, 0.164, 0.286)
    bubble.start(start + 0.016)
  }
  function step(wet) {
    if (!ctx || muted) return
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner()
    src.buffer = noise
    const t = ctx.currentTime
    src.playbackRate.value = 0.89 + Math.random() * 0.17
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(wet ? 2600 : 580, t)
    filter.frequency.exponentialRampToValueAtTime(wet ? 380 : 110, t + 0.18)
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.exponentialRampToValueAtTime(wet ? 0.055 : 0.11, t + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.226)
    pan.pan.value = (parity *= -1) * 0.18
    src.connect(filter).connect(gain).connect(pan).connect(master)
    src.start()
  }
  function volume() {
    if (ctx)
      master.gain.setTargetAtTime(paused || muted || document.hidden ? 0 : 0.84, ctx.currentTime, 0.1)
  }
  document.addEventListener('visibilitychange', volume)
  return {
    start,
    pause(value) {
      paused = value
      volume()
    },
    mix,
    ducat,
    step,
    toggle() {
      muted = !muted
      volume()
    },
  }
}
