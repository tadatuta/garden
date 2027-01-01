import { randomSeed } from '../paint.js'

// State of the original generator at workshop entry, measured before
// isolating the streams (v187, lite / full). The detail levels make
// different numbers of draws. Never derive these from a previous builder.
const starts = {
  light: [7934, 7934],
  land: [7934, 7934],
  // Preserve the pre-relief starting states. A newly submerged tree
  // must not change the samples for any of the following groves.
  'land/hedge/601': [-1968719434, -1968719434],
  'land/hedge/345': [-114577375, -2098436095],
  'land/hedge/355': [-1131238950, 42006242],
  'land/hedge/599': [-1645806455, 1819109513],
  'land/hedge/573': [-894290669, 1596762539],
  'land/hedge/221': [-546836620, -1689282828],
  'land/hedge/201': [219546683, -1600939117],
  'land/hedge/300': [350020932, -290836428],
  'land/hedge/478': [-1084997580, -272454236],
  'land/hedge/244': [682201799, 961336935],
  'land/flowers': [734130843, -1990580109],
  towers: [400264007, -1377819777],
  eden: [-1404953192, -1851271792],
  city: [29821092, -408885988],
  hell: [2038198029, -1234259313],
  music: [472626559, -1408721301],
  dice: [1018630993, -1775893],
  carousel: [1907819531, -17485315],
  fruits: [-96852383, -889001623],
  garden: [-96852383, -889001623],
}

// Consistent integer seeds in Node, WebKit and Chromium.
export function seedOf(name) {
  let hash = 2166136261
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619)
  return hash >>> 0
}

export function sceneRandom(name, cpu = true) {
  return randomSeed(starts[name]?.[cpu ? 0 : 1] ?? seedOf(name))
}

export function beginScene(w, name) {
  w.sceneKey = name
  w.r = sceneRandom(name, w.cpu)
}

// Temporary sculpting worlds often inherit w but use a separate cast.
// Conversely a scaled group can share the real cast through a local w.
const records = new WeakMap()
export function identity(w, object, props) {
  const cast = w.cast
  let record = records.get(cast)
  if (!record) {
    record = { keys: new Map(), seeds: new Set() }
    records.set(cast, record)
  }
  const scope = w.sceneKey ?? 'local'
  if (props.key != null) {
    if (typeof props.key !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(props.key))
      throw new Error('Use a local actor slug, e.g. wading-bird')
    const key = scope + '/' + props.key
    const id = 100000 + seedOf(key)
    if (record.seeds.has(id)) throw new Error('Duplicate actor key or seed: ' + key)
    record.seeds.add(id)
    return { key, id }
  }

  const id = cast.length + 1 - record.seeds.size
  const anchor =
    Number.isFinite(props.u) && Number.isFinite(props.v)
      ? '@' + props.u + ',' + props.v
      : ':' + (object.name || 'actor')
  const base = scope + '/' + anchor
  const count = (record.keys.get(base) ?? 0) + 1
  record.keys.set(base, count)
  return { key: count === 1 ? base : base + '#' + count, id }
}
