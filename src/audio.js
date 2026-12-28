import { orchestra, hoofbeats } from './acoustics.js'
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
  let lastGait,
    nextBeat = 0
  function impact(level, side, offset, kind) {
    const heavy = kind === 'horse' || kind === 'unicorn'
    const padded = kind === 'paw',
      claw = kind === 'talon'
    const hit = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    const start = ctx.currentTime + offset
    hit.buffer = noise
    hit.playbackRate.value = (heavy ? 0.76 : 1.03) + Math.random() * 0.18
    filter.type = 'lowpass'
    filter.Q.value = padded ? 1.8 : claw ? 3.4 : 5
    filter.frequency.setValueAtTime((padded ? 342 : claw ? 1674 : 690) + Math.random() * 320, start)
    filter.frequency.exponentialRampToValueAtTime(112, start + (claw ? 0.036 : 0.074))
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(
      0.0001 + (padded ? 0.04 : claw ? 0.037 : heavy ? 0.078 : 0.055) * level,
      start + (padded ? 0.015 : 0.006)
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (claw ? 0.066 : 0.117))
    pan.pan.value = side
    hit.connect(filter).connect(gain).connect(pan).connect(master)
    hit.start(start)
    nextBeat = ctx.currentTime + 0.093
  }

  function mix(camera, world) {
    if (foley && world && world.motion !== 'still') {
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
    const time = world.uniforms.t.value
    if (world.motion !== 'still' && !muted && !paused && !document.hidden && t >= nextBeat)
      hoofbeats(world.mounts, camera, lastGait, time, impact)
    lastGait = time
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
  function ducat(camera, x, z, k, y = 0, flat = 0.5) {
    if (!ctx || muted || paused || document.hidden || ctx.state !== 'running') return
    const dx = x - camera.position.x,
      dz = z - camera.position.z
    const d = Math.hypot(dx, dz, camera.position.y - y)
    if (d >= 15) return
    const start = ctx.currentTime,
      pan = ctx.createStereoPanner()
    pan.pan.value = (dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y)) / Math.max(d, 1)
    pan.connect(master)
    const volume = (1 - d / 15) ** 1.45
    // A broad strike displaces more water and damps the metal sooner.
    // An edge entry leaves the rim ringing over a smaller, higher bubble.
    function decay(node, peak, duration, at = start) {
      const envelope = ctx.createGain()
      envelope.gain.setValueAtTime(0.00001, at)
      envelope.gain.exponentialRampToValueAtTime(0.00001 + peak * volume, at + 0.005)
      envelope.gain.exponentialRampToValueAtTime(0.00001, at + duration)
      node.connect(envelope).connect(pan)
    }
    for (const ratio of [1, 1.736]) {
      const partial = ctx.createOscillator()
      partial.frequency.value = (1645 + 47 * k) * ratio
      decay(partial, (0.035 - 0.014 * flat) / ratio, (0.38 - 0.19 * flat) / ratio)
      partial.start(start)
      partial.stop(start + 0.4)
    }
    const bubble = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    bubble.buffer = noise
    filter.type = 'bandpass'
    const wet = start + 0.024 - 0.017 * flat
    filter.frequency.setValueAtTime(342 - 142 * flat, wet)
    filter.frequency.exponentialRampToValueAtTime(1340 - 530 * flat, wet + 0.138)
    bubble.connect(filter)
    decay(filter, 0.072 + 0.094 * flat, 0.207 + 0.079 * flat, wet)
    bubble.start(wet)
  }
  // Each onset comes from the simulation. Noise is shaped only once the
  // listener is within range, even when dozens of people are swimming.
  const sprays = {
    skate: [
      [0, 2820, 1360, 0.039, 6.4],
      [0.032, 1492, 660, 0.025, 2.8],
    ],
    buckle: [
      [0, 1368, 508, 0.066, 6.4],
      [0.062, 3118, 1355, 0.037, 4.6],
    ],
    floe: [
      [0, 561, 176, 0.074, 2.6],
      [0.039, 1615, 736, 0.035, 4.4],
      [0.194, 228, 93, 0.041, 1.18],
    ],
    wash: [
      [0, 326, 192, 0.066, 1.18],
      [0.06, 984, 518, 0.053, 2.6],
      [0.14, 2341, 1340, 0.028, 0.77],
    ],

    // Six close textures on the Tree Man's plate. Separate the dull
    // heel from the toe. The long gown has only the rustle of its train.
    sole: [
      [0, 385, 138, 0.045, 1.6],
      [0.058, 974, 463, 0.017, 1.21],
    ],
    boot: [
      [0, 498, 192, 0.078, 2.7],
      [0.064, 1191, 592, 0.035, 3.7],
    ],
    hem: [
      [0, 1291, 344, 0.022, 0.68],
      [0.117, 710, 1620, 0.014, 1.3],
    ],
    talon: [
      [0, 2140, 817, 0.033, 5.3],
      [0.027, 1441, 672, 0.027, 4.7],
    ],
    clog: [
      [0, 843, 361, 0.07, 4.6],
      [0.086, 626, 255, 0.037, 2.7],
    ],
    pad: [
      [0, 274, 116, 0.056, 0.82],
      [0.038, 1033, 377, 0.023, 1.9],
    ],
    // Two sides of a slow crease as the heavy cloth settles.
    linen: [
      [0, 766, 1572, 0.031, 0.86],
      [0.089, 1388, 406, 0.019, 0.71],
      [0.207, 2340, 958, 0.008, 0.94],
    ],
    // A short dry scuff where the resting palm turns against the rim.
    rub: [
      [0, 1720, 487, 0.041, 1.74],
      [0.033, 3220, 1460, 0.017, 3.4],
    ],
    // The second captive barely inhales before the beak closes.
    shortGasp: [
      [0, 528, 887, 0.069, 3.65],
      [0.033, 1834, 1267, 0.039, 1.36],
      [0.058, 3641, 2049, 0.018, 0.92],
    ],
    caughtBreath: [
      [0, 382, 258, 0.067, 4.65],
      [0.024, 807, 483, 0.061, 2.17],
      [0.115, 1926, 1248, 0.03, 1.36],
      [0.178, 602, 352, 0.049, 2.1],
    ],
    // A soft palm impact, the skitter of claws, then the sleeve settling.
    clutch: [
      [0, 331, 83, 0.27, 1.25],
      [0.037, 1950, 565, 0.073, 1.8],
      [0.111, 593, 318, 0.078, 0.61],
    ],
    snap: [
      [0, 1836, 653, 0.158, 3.8],
      [0.027, 3713, 1243, 0.087, 2.5],
      [0.053, 686, 181, 0.102, 2.3],
    ],
    iron: [
      [0, 3024, 853, 0.067, 4],
      [0.051, 1151, 790, 0.031, 6],
    ],
    // delay, low/high sweep in Hz, amplitude, decay, resonance
    retch: [
      [0, 226, 94, 0.28, 2],
      [0.093, 650, 247, 0.115, 1],
      [0.21, 362, 132, 0.16, 3],
    ],
    jug: [
      [0, 961, 421, 0.045, 4.3],
      [0.021, 672, 1554, 0.031, 7.8],
    ],
    pour: [
      [0, 1350, 382, 0.12, 0.68],
      [0.07, 281, 1710, 0.092, 3.8],
      [0.16, 730, 180, 0.11, 0.9],
    ],
    // Soft membrane sounds, shorter and quieter than the impacts below.
    settle: [
      [0, 241, 96, 0.079, 2.2],
      [0.113, 408, 182, 0.036, 1.9],
    ],
    draw: [
      [0, 536, 266, 0.052, 3.6],
      [0.096, 302, 123, 0.066, 2.8],
    ],
    slip: [
      [0, 305, 126, 0.085, 2.8],
      [0.119, 734, 242, 0.047, 2.1],
    ],
    peel: [
      [0, 452, 198, 0.064, 3.1],
      [0.073, 215, 378, 0.056, 2.4],
      [0.17, 617, 307, 0.028, 1.8],
    ],
    // A broad water displacement under the first lobe, then only the
    // narrow tail breaking the surface as the last of the film sinks.
    slosh: [
      [0, 453, 98, 0.129, 0.64],
      [0.064, 840, 274, 0.077, 1.16],
      [0.141, 122, 256, 0.067, 3.2],
    ],
    drip: [
      [0, 930, 314, 0.052, 1.3],
      [0.031, 187, 530, 0.066, 5.6],
    ],
    plunge: [
      [0, 975, 124, 0.22, 0.5],
      [0.057, 2200, 640, 0.15, 0.9],
      [0.16, 231, 747, 0.23, 2.9],
      [0.288, 289, 824, 0.091, 6],
    ],
    dive: [
      [0, 1850, 736, 0.086, 1.6],
      [0.19, 765, 98, 0.26, 0.63],
      [0.28, 1890, 446, 0.19, 0.9],
      [0.43, 171, 431, 0.17, 3.6],
      [0.69, 487, 148, 0.1, 2.2],
    ],
    swallow: [
      [0, 282, 127, 0.27, 3.6],
      [0.073, 184, 86, 0.23, 2.7],
      [0.246, 112, 205, 0.18, 3.3],
    ],
    gulp: [
      [0, 376, 117, 0.3, 4.2],
      [0.116, 115, 268, 0.31, 2.9],
    ],
    sip: [
      [0, 1860, 814, 0.027, 1.2],
      [0.084, 561, 1510, 0.022, 5.1],
    ],
    fin: [[0, 916, 290, 0.019, 1.6]],
    web: [[0, 740, 243, 0.018, 0.73]],
    paddle: [
      [0, 1560, 448, 0.047, 0.83],
      [0.085, 624, 1540, 0.041, 1.9],
    ],
  }
  const frozen = new Set(['skate', 'floe', 'buckle', 'wash'])
  const plate = new Set(['sole', 'boot', 'hem', 'talon', 'clog', 'pad'])
  function water(camera, x, z, kind, y = 0) {
    if (!ctx || muted || paused || document.hidden || ctx.state !== 'running') return
    const dx = x - camera.position.x,
      dz = z - camera.position.z
    const d = Math.hypot(dx, dz, camera.position.y - y)
    const range =
      kind === 'settle' || kind === 'draw' || kind === 'shortGasp' || kind === 'caughtBreath'
        ? 9
        : plate.has(kind) || kind === 'web' || kind === 'fin'
          ? 4
          : kind === 'sip' || kind === 'jug' || kind === 'rub' || kind === 'linen'
            ? 5
            : kind === 'paddle' ||
                kind === 'slip' ||
                kind === 'peel' ||
                kind === 'slosh' ||
                kind === 'drip' ||
                frozen.has(kind)
              ? 6
              : 15
    if (d >= range || !sprays[kind]) return
    const pan = ctx.createStereoPanner()
    pan.pan.value = (dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y)) / Math.max(d, 1)
    pan.connect(master)
    const now = ctx.currentTime,
      rate = 0.88 + Math.random() * 0.17
    // Three inharmonic modes of the same pot. The two nods agitate the
    // bail differently, but the body's resonances stay at fixed frequencies.
    if (kind === 'iron') {
      for (const [hz, duration, level] of [
        [281, 0.66, 0.019],
        [756, 0.37, 0.012],
        [1387, 0.24, 0.007],
      ]) {
        const mode = ctx.createOscillator()
        const gain = ctx.createGain()
        mode.frequency.value = hz
        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(level * (1 - d / range) ** 1.63, now + 0.007)
        gain.gain.exponentialRampToValueAtTime(0.000001, now + duration)
        mode.connect(gain).connect(pan)
        mode.start(now)
        mode.stop(now + duration)
      }
    }
    for (const [offset, from, to, peak, q] of sprays[kind]) {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain()
      const t = now + offset,
        end = t + (kind === 'snap' ? 0.091 : 0.27) / rate
      src.buffer = noise
      src.playbackRate.value = rate
      filter.type = 'bandpass'
      filter.Q.value = q
      filter.frequency.setValueAtTime(rate * from, t)
      filter.frequency.exponentialRampToValueAtTime(rate * to, end)
      gain.gain.setValueAtTime(0.00001, t)
      const attack = kind === 'linen' ? 0.079 : 0.019
      gain.gain.exponentialRampToValueAtTime(0.00001 + peak * (1 - d / range) ** 1.63, t + attack)
      gain.gain.exponentialRampToValueAtTime(0.00001, end)
      src.connect(filter).connect(gain).connect(pan)
      src.start(t)
    }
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
    water,
    step,
    toggle() {
      muted = !muted
      volume()
    },
  }
}
