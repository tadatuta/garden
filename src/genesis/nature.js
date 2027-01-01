import { strikes } from '../inferno/events.js'
import { Vector3 } from 'three'
import { blessing, period, sleeveCue, birdsCue } from './gesture.js'
import { crossedCue, cueSpeed, cueCycle } from '../world/events.js'

// Individual calls are scheduled by the animals in the meadow.
const samples = [
  'croak',
  'bark',
  'stag',
  'mallard',
  'warble',
  'crow',
  'wings',
  'huff',
  'purr',
  'whinny',
  'trumpet',
  'grunt',
]
export async function nature() {
  const ctx = new AudioContext()
  await ctx.resume()
  const bus = ctx.createDynamicsCompressor()
  const master = ctx.createGain()
  master.gain.value = 0.65
  bus.connect(master).connect(ctx.destination)
  const clips = new Map()
  await Promise.all(
    Array.from(
      new Set(['garden', 'spring', 'fire', 'sleeve', 'canopy', ...samples, ...strikes.map((c) => c[1])])
    ).map(async (key) => {
      const response = await fetch('./nature/' + key + '.mp3')
      if (!response.ok) throw new Error(key)
      clips.set(key, await ctx.decodeAudioData(await response.arrayBuffer()))
    })
  )
  function play(key, volume, pan, rate = 1, loop = false, offset = 0) {
    if (!clips.has(key)) return
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    source.buffer = clips.get(key)
    source.loop = loop
    source.playbackRate.value = rate
    gain.gain.value = volume
    stereo.pan.value = pan
    source.connect(gain).connect(stereo).connect(bus)
    source.start(0, offset)
    return { gain: gain.gain, pan: stereo.pan, source }
  }
  const garden = play('garden', 0, 0, 1, true)
  const water = play('spring', 0, 0, 1, true)
  const oval = play('spring', 0, 0, 0.81, true, 1.18)
  const flame = play('fire', 0, 0, 1, true)
  const point = new Vector3()
  const voices = strikes.map(([anchor, key, period, at, volume, rate, radius]) => ({
    origin: typeof anchor === 'string' ? anchor : new Vector3(...anchor),
    key,
    period,
    at,
    volume,
    rate,
    radius,
  }))
  function procession(camera, w) {
    const eye = camera.position
    // Use the nearest point along the long axis of the bathing pool.
    point.set(Math.max(-8, Math.min(10, eye.x)), 0, -16.92)
    const distance = point.distanceTo(eye)
    camera.worldToLocal(point)
    oval.gain.setTargetAtTime(0.95 * Math.max(0, 1 - distance / 14) ** 2, ctx.currentTime, 0.25)
    oval.pan.setTargetAtTime(point.x / Math.max(1, distance), ctx.currentTime, 0.17)
    // Tie the breath to each mount's own clock. Queuing behind a
    // stationary visitor must not trigger the same cue repeatedly.
    for (const [i, mount] of w.herd.entries()) {
      const a = mount.children[0].actor
      const cycle = crossedCue(a.lastAudibleStep, a.pathTime, 17.3, (i * 7.71) % 17.3)
      a.lastAudibleStep = a.pathTime
      if (cycle === null || !(a.gaitWeight > 0.3)) continue
      point.setFromMatrixPosition(mount.matrixWorld)
      const d = point.distanceTo(eye)
      if (d > 7) continue
      camera.worldToLocal(point)
      const { kind } = a.beast
      const key = kind === 'boar' ? 'grunt' : kind === 'horse' && i % 3 === 0 ? 'whinny' : 'huff'
      play(key, 0.38 * (1 - d / 7) ** 2, point.normalize().x, cueSpeed(i, cycle))
    }
  }
  function inferno(t, camera, w) {
    const eye = camera.position
    const proximity = Math.max(0, Math.min(1, (eye.x - 29) / 14))
    const roar = proximity * (0.22 + 1.61 / (1 + Math.hypot(eye.x - 51, eye.z + 46) / 19))
    flame.gain.setTargetAtTime(roar, ctx.currentTime, 0.39)
    for (const voice of voices) {
      const { origin, key, period, at, volume, rate, radius } = voice
      const cycle = crossedCue(previous, t, period, at)
      if (!voice.track && cycle === null) continue
      if (typeof origin === 'string') point.setFromMatrixPosition(w.resonators[origin].matrixWorld)
      else point.copy(origin)
      camera.worldToLocal(point)
      const distance = point.length()
      const pan = point.x / Math.max(2, distance)
      const level = volume * proximity * Math.max(0, 1 - distance / radius) ** 2
      if (cycle !== null && level > 0.0005) {
        const channel = play(key, level, pan, rate * cueSpeed(voices.indexOf(voice), cycle))
        voice.track = channel
        channel.source.onended = () => {
          if (channel === voice.track) voice.track = null
        }
      }
      voice.track?.gain.setTargetAtTime(level, ctx.currentTime, 0.05)
      voice.track?.pan.setTargetAtTime(pan, ctx.currentTime, 0.07)
    }
  }
  // Follow the sleeve and the tree canopy from every viewing angle. Entering
  // the scene mid-gesture should play just the remainder of that sound.
  const cues = [
    { at: sleeveCue, key: 'sleeve', origin: new Vector3(-53.9, 6.74, 30.45), level: 0.42 },
    { at: birdsCue, key: 'canopy', origin: new Vector3(-58, 9, 27), level: 0.33 },
  ]
  function soundscape(t, camera) {
    const now = ctx.currentTime
    for (const cue of cues) {
      const cycle = cueCycle(t, period, cue.at)
      const offset = t - cycle * period - cue.at
      if (cycle < 0 || offset >= clips.get(cue.key).duration) continue
      if (cue.cycle !== cycle) {
        cue.cycle = cycle
        cue.track = play(cue.key, 0, 0, 1, false, offset)
      }
      camera.worldToLocal(point.copy(cue.origin))
      const distance = point.length()
      const falloff = 1 / (1 + (distance / 21) ** 3)
      cue.track.gain.setTargetAtTime(cue.level * falloff, now, 0.075)
      cue.track.pan.setTargetAtTime(point.x / Math.max(4, distance), now, 0.08)
    }
  }
  let previous = -1
  return {
    enable(on, muted = false) {
      if (muted) {
        for (const cue of [...cues, ...voices]) {
          cue.track?.source.stop()
          cue.cycle = undefined
          cue.track = undefined
        }
      }
      return on ? ctx.resume() : ctx.suspend()
    },
    update(t, camera, w) {
      if (ctx.state !== 'running') return
      const { x, z } = camera.position
      const shore = Math.hypot(x + 54.72, z + 5.28)
      const west = Math.min(1, Math.max(0, (44 - x) / 30))
      soundscape(t, camera)
      if (w?.delights) procession(camera, w)
      if (w?.inferno) inferno(t, camera, w)
      const near = 1 / (1 + (camera.position.distanceTo(cues[0].origin) / 21) ** 3)
      garden.gain.setTargetAtTime(14 * west * (1 - 0.38 * near * blessing(t)), ctx.currentTime, 0.28)
      water.gain.setTargetAtTime(west * Math.min(2, 32 / (shore + 5)), ctx.currentTime, 0.28)
      for (const { beast, o, id } of w?.cast ?? []) {
        if (!beast?.voiceCue || !beast.voice) continue
        const cycle = crossedCue(previous, t, ...beast.voiceCue)
        if (cycle == null) continue
        const [key, radius, gain, , rate = 1] = beast.voice
        point.setFromMatrixPosition(o.matrixWorld)
        const distance = point.distanceTo(camera.position)
        if (distance >= radius) continue
        camera.worldToLocal(point)
        play(key, gain * (1 - distance / radius) ** 2, point.normalize().x, rate * cueSpeed(id, cycle))
      }
      previous = t
    },
  }
}
