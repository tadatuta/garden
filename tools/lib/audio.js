import { voices, locate } from '../../src/acoustics.js'
import { cuts } from '../../src/foley.js'
import { Vector3 } from 'three'

// Solo a take at its authored pitch, independently of the ambient mix.
export function audition(world, select, button, report) {
  const list = voices(world).filter((v) => cuts[v.name] && v.object)
  for (const [i, s] of list.entries())
    select.add(new Option((s.actor?.key ?? s.object.name) + ' · ' + s.name, i))
  if (!list.length) {
    button.disabled = true
    select.add(new Option('Нет голосов'))
  }
  let context, buffer, current
  button.onclick = async () => {
    try {
      context ??= new AudioContext()
      await context.resume()
      buffer ??= await context.decodeAudioData(await (await fetch('./sound/foley.mp3')).arrayBuffer())
      const voice = list[select.value]
      const [offset, duration] = cuts[voice.name]
      current?.stop()
      current = context.createBufferSource()
      current.buffer = buffer
      current.playbackRate.value = voice.pitch
      const gain = context.createGain()
      gain.gain.value = Math.min(0.72, voice.gain * 2)
      current.connect(gain).connect(context.destination)
      current.start(0, offset, duration)
      report(
        voice.name +
          ' · ' +
          locate(voice, new Vector3())
            .toArray()
            .map((v) => v.toFixed(2))
            .join(' / ')
      )
    } catch (e) {
      report(e.message)
    }
  }
}
