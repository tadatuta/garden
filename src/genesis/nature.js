import { Vector3 } from 'three'
import { crossedCue, cueSpeed } from '../world/events.js'

// Only the meadow, water and individual animal recordings are in this bank.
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
    ['garden', 'spring', ...samples].map(async (key) => {
      const response = await fetch('./nature/' + key + '.mp3')
      if (!response.ok) throw new Error(key)
      clips.set(key, await ctx.decodeAudioData(await response.arrayBuffer()))
    })
  )
  function play(key, volume, pan, rate = 1, loop = false) {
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
    source.start()
    return gain.gain
  }
  const garden = play('garden', 0, 0, 1, true)
  const water = play('spring', 0, 0, 1, true)
  const point = new Vector3()
  let previous = -1
  return {
    enable(on) {
      return on ? ctx.resume() : ctx.suspend()
    },
    update(t, camera, w) {
      if (ctx.state !== 'running') return
      const { x, z } = camera.position
      const shore = Math.hypot(x + 54.72, z + 5.28)
      const west = Math.min(1, Math.max(0, (44 - x) / 30))
      garden.setTargetAtTime(14 * west, ctx.currentTime, 0.28)
      water.setTargetAtTime(west * Math.min(2, 32 / (shore + 5)), ctx.currentTime, 0.28)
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
