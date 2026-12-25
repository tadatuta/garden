import * as T from 'three'
import { cuts } from './foley.js'
import { random } from './world/rig.js'
import { X, Z } from './world/map.js'

// Source, reach in metres, near gain, minimum separation, rate, and a
// second, quieter gesture. Every voice is housed in the existing world.
const animals = {
  horse: ['whinny', 19, 0.35, 19, 0.91, 'huff'],
  unicorn: ['whinny', 23, 0.42, 14, 0.77, 'silk'],
  ass: ['bellow', 17, 0.35, 12, 1.48, 'huff'],
  stag: ['stag', 23, 0.38, 17, 1, 'brush'],
  goat: ['bellow', 14, 0.27, 16, 1.68, 'huff'],
  boar: ['grunt', 13, 0.34, 13, 0.76, 'brush'],
  elephant: ['trumpet', 32, 0.43, 17, 0.85, 'bellow'],
  dog: ['bark', 13, 0.24, 14, 1.09, 'huff'],
  cat: ['purr', 10, 0.34, 13, 0.97, 'brush'],
  macaque: ['croak', 12, 0.18, 11, 1.78, 'silk'],
  porcupine: ['brush', 8, 0.28, 9, 1.3, 'silk'],
  rabbit: ['silk', 8, 0.22, 10, 1.39, 'brush'],
  reader: ['croak', 13, 0.24, 13, 0.8, 'silk'],
  flyingFish: ['wings', 13, 0.22, 14, 1.42, 'brush'],
  bird: ['warble', 15, 0.27, 10, 1, 'wings'],
}
const birds = [
  [/Синица/, ['warble', 16, 0.35, 8, 1.27, 'wings']],
  [/ягодой/, ['warble', 15, 0.29, 10, 0.69, 'wings']],
  [/Щегол/, ['warble', 13, 0.25, 13, 1.08, 'wings']],
  [/Селезень|Утка/, ['mallard', 15, 0.31, 9, 0.86, 'wings']],
  [/Зимородок/, ['warble', 13, 0.25, 11, 1.46, 'wings']],
  [/Удод/, ['owl', 14, 0.27, 11, 1.69, 'wings']],
  [/Хохлатая/, ['crow', 14, 0.21, 19, 0.85, 'wings']],
  [/Золотистая/, ['warble', 15, 0.24, 14, 0.78, 'wings']],
  [/Палевая/, ['mallard', 12, 0.21, 15, 1.38, 'wings']],
  [/Сова|Неясыть/, ['owl', 23, 0.4, 12, 0.93, 'wings']],
  [/болотные|берега|Колпица/, ['mallard', 15, 0.2, 13, 1.26, 'wings']],
]
const principals = [
  [/Человек-дерево|Лицо человека-дерева/, ['groan', 31, 0.35, 18, 0.48, 'creak']],
  [/Птицеголовый князь · взгляд/, ['crow', 27, 0.39, 17, 0.57, 'chain']],
  [/Узник · тянущаяся рука/, ['sigh', 10, 0.15, 14, 0.79, 'silk']],
  [/Узник · у края/, ['brush', 10, 0.16, 12, 0.52, 'sigh']],
  [/Заяц-охотник/, ['reed', 18, 0.18, 15, 1.35, 'silk']],
  [/Демон с выпуклым/, ['creak', 11, 0.22, 14, 1.18, 'purr']],
  [/Паломник/, ['creak', 11, 0.17, 12, 1.31, 'huff']],
  [/Свинья/, ['grunt', 13, 0.28, 11, 0.61, 'silk']],
  [/Неясыть у источника/, ['owl', 21, 0.32, 15, 1.06, 'wings']],
  [/Голова совы/, ['owl', 25, 0.39, 13, 0.72, 'wings']],
  [/Колпица на коньках/, ['mallard', 15, 0.21, 16, 0.72, 'brush']],
  [/Химера с добычей/, ['crow', 29, 0.39, 14, 0.53, 'wings']],
  [/Рыжая птица на ветке/, ['warble', 23, 0.22, 11, 1.53, 'silk']],
  [/Рыба с рыболовом/, ['creak', 24, 0.24, 16, 0.72, 'wings']],
  [/Летучая рыба/, ['wings', 17, 0.18, 13, 1.16, 'brush']],
]
const events = {
  drum: ['drum', 28, 0.41, 0.91],
  triangle: ['triangle', 21, 0.23, 1.02],
  herald: ['groan', 18, 0.18, 1.21],
}
function match(list, name) {
  return list.find(([pattern]) => pattern.test(name))?.[1]
}
const right = new T.Vector3(),
  delta = new T.Vector3()
export function locate(o, out) {
  out.copy(o.point)
  if (o.bone) out.applyMatrix4(o.bone)
  if (o.object) out.applyMatrix4(o.object.matrixWorld)
  return out
}
export function bearing(camera, point, range) {
  delta.subVectors(point, camera.position)
  const d = delta.length()
  right.set(1, 0, 0).applyQuaternion(camera.quaternion)
  const side = delta.dot(right) / Math.max(1.3, d)
  const gain = (1 - T.MathUtils.smoothstep(d, 1, range)) ** 1.25
  const behind = delta.applyQuaternion(inverse.copy(camera.quaternion).invert()).z / Math.max(1, d)
  return {
    side: T.MathUtils.clamp(side, -0.98, 0.98),
    gain,
    cutoff: Math.max(870, 15200 - (10400 * d) / range - 5900 * Math.max(0, behind)),
  }
}
const inverse = new T.Quaternion()
export function voices(w) {
  const list = [],
    known = new Set()
  function add(profile, object, point, props = {}) {
    const [name, range, gain, rest, pitch, second] = profile
    const id = list.length + 1
    list.push({
      id,
      object,
      point: new T.Vector3(...point),
      name,
      range,
      gain,
      rest,
      pitch: pitch * (0.934 + random(id, 114) * 0.129),
      second,
      next: 0,
      take: 0,
      ...props,
    })
    if (object) known.add(object)
  }
  for (const a of w.cast) {
    const o = a.o
    if (a.beast) {
      const { reach, eye, kind } = a.beast
      const profile = match(principals, o.name) || match(birds, o.name) || animals[kind] || animals.bird
      add(profile, o, [reach ?? 0, eye ?? 0.84, 0], { actor: a, bone: a.b[3], crowd: !!a.pace })
      continue
    }
    const special = match(principals, o.name)
    if (special && o.name.includes('князь')) {
      add(special, o, [-0.97, 0, 0], { actor: a })
      continue
    }
    const faces = a.faces || [a.body?.face || a.face].filter(Boolean)
    for (const [i, face] of faces.entries()) {
      const eden = o.name === 'Сотворение Евы'
      const id = a.id + i
      const dark = a.u > 1376 || o.name.includes('Узник')
      const swim = a.pose === 'swim'
      const greeting = dark
        ? ['sigh', 'groan', 'silk', 'brush', 'sigh'][id % 5]
        : swim
          ? 'brush'
          : id % 3 === 0
            ? 'chuckle'
            : id % 3 === 1
              ? 'laugh'
              : 'sigh'
      const voice = eden
        ? [
            i === 0 ? 'sigh' : i === 1 ? 'silk' : 'brush',
            11,
            0.154,
            17,
            [0.81, 0.95, 1.18][i] || 1,
            'silk',
          ]
        : [
            greeting,
            dark ? 8.5 : 7.6,
            dark ? 0.102 : 0.153,
            10 + random(id, 5) * 11,
            dark ? 0.53 + random(id, 8) * 0.42 : 0.93 + random(id, 6) * 0.16,
            swim ? 'silk' : 'brush',
          ]
      add(special || voice, o, face.origin, {
        actor: a,
        bone: a.b[face.slot],
        slot: face.slot,
        crowd: !special && !eden,
      })
    }
  }
  w.scene.traverse((o) => {
    if (known.has(o) || o.userData.wing) return
    if (o.userData.coveBird) {
      add(match(birds, o.name) || animals.bird, o, [0, 0, 0])
      return
    }
    const profile = match(principals, o.name)
    if (!profile) return
    const point = {
      'Демон с выпуклым зеркалом': [-4.3, 1.3, 1.2],
      'Заяц-охотник': [0, 1.8, 0],
      'Паломник на лестнице': [0, 0.73, 0.15],
      'Голова совы': [0, 8, 19],
      'Колпица на коньках': [0.3, 1.4, 0],
    }[o.name]
    add(profile, o, point || [0, 0, 0])
  })
  // Localised resonances. Leave time between the strokes for a sympathetic
  // vibration from another direction to sound through.
  function fixed(profile, u, v, y, delay = 0) {
    add(profile, null, [X(u), y, Z(v)], { delay, stage: true })
  }
  fixed(['harp', 31, 0.49, 6.4, 0.68], 1459, 729, 4, 0.11)
  fixed(['lute', 28, 0.39, 7.1, 0.93], 1414, 757, 2.8, 1.76)
  fixed(['wheel', 31, 0.23, 4.06, 0.466], 1540, 758, 3.27, 0.56)
  fixed(['reed', 30, 0.217, 9.82, 0.644], 1651, 749, 9.44, 2.98)
  fixed(['dice', 24, 0.34, 10.16, 1.02], 1483, 947, 1.3, 1)
  fixed(['creak', 26, 0.21, 12.2, 0.69], 1563, 524, 5.1, 2.6)
  fixed(['chain', 18, 0.22, 10.2, 0.71], 1718, 835, 7, 0.82)
  fixed(['wings', 23, 0.31, 7.1, 0.77], 186, 239, 5, 0.3)
  return list
}
// Audio is scheduled against the sound device clock. Animation may skip
// frames. The mouth samples the envelope at the actual playback position.
export function orchestra(w, context, output, buffer) {
  const players = voices(w),
    playing = new Set(),
    point = new T.Vector3()
  let nextScan = 0,
    crowdAt = 0,
    birdAt = 0
  const sustain = context.createGain(),
    delay = context.createDelay(0.8),
    echo = context.createGain(),
    dull = context.createBiquadFilter()
  sustain.gain.value = 0.29
  delay.delayTime.value = 0.294
  echo.gain.value = 0.36
  dull.frequency.value = 1610
  sustain.connect(delay).connect(dull).connect(output)
  dull.connect(echo).connect(delay)
  const cues = []
  w.cue = (name, object) => {
    if (events[name] && cues.length < 12) cues.push({ name, object })
  }
  function ring(bus, t) {
    // Inharmonic partials of a steel triangle struck at one corner.
    for (const [hz, amp, tail] of [
      [1967, 0.126, 1.4],
      [2846, 0.061, 1.13],
      [3917, 0.049, 0.89],
      [5638, 0.044, 0.41],
    ]) {
      const osc = context.createOscillator(),
        g = context.createGain()
      osc.frequency.value = hz
      g.gain.setValueAtTime(0.00001, t)
      g.gain.exponentialRampToValueAtTime(amp, t + 0.002)
      g.gain.exponentialRampToValueAtTime(0.00001, t + tail)
      osc.connect(g).connect(bus)
      osc.start(t)
      osc.stop(t + tail + 0.02)
    }
  }
  function pan(voice, camera, now, initial) {
    const { source, gain, ear, filter } = voice
    const mix = bearing(camera, locate(source, point), source.range)
    const set = (control, value) =>
      initial ? control.setValueAtTime(value, now) : control.setTargetAtTime(value, now, 0.062)
    set(gain.gain, mix.gain * source.gain)
    set(ear.pan, mix.side)
    set(filter.frequency, mix.cutoff)
  }
  function play(source, camera, now, key, rate) {
    const filter = context.createBiquadFilter(),
      gain = context.createGain(),
      ear = context.createStereoPanner()
    const voice = { source, gain, filter, ear, started: now, rate }
    filter.type = 'lowpass'
    filter.Q.value = 0.46
    filter.connect(gain).connect(ear).connect(output)
    pan(voice, camera, now, true)
    if (point.x > 38) ear.connect(sustain)
    if (key === 'triangle') {
      ring(filter, now)
      voice.end = now + 1.5
    } else {
      const [offset, length, curve] = cuts[key]
      const sample = context.createBufferSource()
      sample.buffer = buffer
      sample.playbackRate.value = rate
      const duration = key === 'drum' ? 1.063 : key === 'groan' && source.event ? 0.864 : length
      voice.end = now + duration / rate
      voice.curve = curve
      const fade = context.createGain()
      fade.gain.setValueAtTime(0, now)
      fade.gain.linearRampToValueAtTime(1, now + 0.004)
      fade.gain.setValueAtTime(1, voice.end - Math.min(0.18, (duration * 0.19) / rate))
      fade.gain.linearRampToValueAtTime(0, voice.end)
      sample.connect(fade).connect(filter)
      sample.start(now, offset, duration)
      sample.stop(voice.end + 0.01)
    }
    playing.add(voice)
  }
  return (camera, enabled) => {
    const now = context.currentTime
    for (const v of playing) {
      const { actor, slot } = v.source
      if (now >= v.end) {
        if (slot != null) actor.b.vocal[slot] = 0
        v.ear.disconnect()
        playing.delete(v)
        continue
      }
      if (slot != null && v.curve?.length) {
        const x = (now - v.started) * 20 * v.rate,
          i = Math.floor(x)
        actor.b.vocal[slot] = 0.85 * T.MathUtils.lerp(v.curve[i] || 0, v.curve[i + 1] || 0, x - i)
      }
      pan(v, camera, now, false)
    }
    if (!enabled || context.state !== 'running') {
      cues.length = 0
      return
    }
    for (const { name, object } of cues) {
      const [key, range, gain, pitch] = events[name]
      point.setFromMatrixPosition(object.matrixWorld)
      if (point.distanceTo(camera.position) < range && playing.size < 14) {
        play(
          { point: new T.Vector3(), object, range, gain, stage: true, event: true },
          camera,
          now,
          key,
          pitch * (1 + 0.036 * Math.sin(now * 0.92))
        )
      }
    }
    cues.length = 0
    if (now < nextScan) return
    nextScan = now + 0.082
    const near = []
    for (const source of players) {
      if (now < source.next) continue
      const d = locate(source, point).distanceTo(camera.position)
      if (d >= source.range * 0.96) {
        source.inRange = false
        continue
      }
      if (!source.inRange) {
        source.inRange = true
        source.next = now + (source.delay ?? 0.238 + 1.31 * random(source.id, 91))
        continue
      }
      near.push({ source, d: d / source.range })
    }
    near.sort((a, b) => a.d - b.d)
    for (const { source } of near) {
      if (playing.size >= 10) break
      if (!source.stage && now < (source.crowd ? crowdAt : birdAt)) continue
      const i = source.take++
      const key = source.second && i % 3 === 1 ? source.second : source.name
      const rate = source.pitch * (0.964 + 0.068 * random(source.id, i))
      if (source.slot != null) source.actor.b.vocal ??= {}
      play(source, camera, now, key, rate)
      if (!source.stage) {
        if (source.crowd) crowdAt = now + 2.94 + random(source.id, i) * 1.97
        else birdAt = now + 1.53
      }
      source.next = now + source.rest * (0.932 + 0.31 * random(source.id + 142, i))
    }
  }
}
