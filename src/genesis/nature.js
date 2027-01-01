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
    ['garden', 'spring', 'sleeve', 'canopy', ...samples].map(async (key) => {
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
  const point = new Vector3()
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
        for (const cue of cues) {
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
