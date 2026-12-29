import { seedOf } from './world/identity.js'
import { cueSpeed, crossedCue } from './world/events.js'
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
  [/Синица/, ['warble', 16, 0.35, 8, 1.27]],
  [/ягодой/, ['warble', 15, 0.29, 10, 0.69, 'wings']],
  [/Щегол/, ['warble', 13, 0.25, 13, 1.08, 'wings']],
  [/Селезень|Утка/, ['mallard', 15, 0.31, 9, 0.86, 'wings']],
  [/Зимородок/, ['warble', 13, 0.25, 11, 1.46, 'wings']],
  [/Удод/, ['owl', 14, 0.27, 11, 1.69, 'wings']],
  [/Хохлатая/, ['crow', 14, 0.21, 19, 0.85, 'wings']],
  [/Золотистая/, ['warble', 15, 0.24, 14, 0.78, 'wings']],
  [/Белая цапля/, ['crow', 12, 0.2, 18, 1.22, 'wings']],
  [/Палевая/, ['warble', 12, 0.21, 15, 1.38, 'wings']],
  [/Сова|Неясыть/, ['owl', 23, 0.4, 12, 0.93, 'wings']],
  [/болотные|берега|Колпица/, ['mallard', 15, 0.2, 13, 1.26, 'wings']],
]
const principals = [
  [/Синее животное в прозрачном шаре/, ['creak', 13, 0.16, 18, 1.34, 'silk']],
  [/Нож между ушами/, ['chain', 18, 0.157, 13, 1.61, 'creak']],
  [/Конёк на замёрзшем озере/, ['brush', 14, 0.154, 9, 0.79, 'creak']],
  [/Нос конька в полынье/, ['creak', 7.5, 0.088, 11, 0.81, 'brush']],
  [/Сорока у берега/, ['crow', 11, 0.16, 12, 1.49, 'wings']],
  [/Синяя птица у берега/, ['warble', 14, 0.21, 13, 1.35, 'wings']],
  [/Золотистая птица у берега/, ['warble', 12, 0.19, 14, 0.91, 'wings']],
  [/Жираф у источника/, ['huff', 16, 0.22, 14, 0.74, 'brush']],
  [/Змея на пальме/, ['brush', 13, 0.21, 11, 1.63, 'silk']],
  [/Кружащая стая/, ['wings', 21, 0.18, 12, 1.17, 'warble']],
  [/Человек-дерево|Лицо человека-дерева/, ['groan', 31, 0.35, 18, 0.48, 'creak']],
  [/Птицеголовый князь · взгляд/, ['crow', 27, 0.39, 17, 0.57, 'chain']],
  [/Узник · тянущаяся рука/, ['sigh', 10, 0.15, 14, 0.79, 'silk']],
  [/Узник · у края/, ['brush', 10, 0.16, 12, 0.52, 'sigh']],
  [/Заяц-охотник/, ['silk', 9, 0.13, 13, 0.91, 'huff']],
  [/Демон с выпуклым/, ['creak', 11, 0.22, 14, 1.18, 'purr']],
  [/Паломник/, ['creak', 11, 0.17, 12, 1.31, 'huff']],
  [/Свинья/, ['grunt', 13, 0.28, 11, 0.61, 'silk']],
  [/Неясыть у источника/, ['owl', 21, 0.32, 15, 1.06, 'wings']],
  [/Голова совы/, ['owl', 25, 0.39, 13, 0.72, 'wings']],
  [/Колпица на коньках/, ['croak', 11.6, 0.136, 13.1, 0.81, 'huff']],
  [/Химера с добычей/, ['crow', 29, 0.39, 14, 0.53, 'wings']],
  [/Рыжая птица на ветке/, ['warble', 23, 0.22, 11, 1.53, 'silk']],
  [/Рыба с рыболовом/, ['creak', 24, 0.24, 16, 0.72, 'wings']],
  [/Летучая рыба/, ['wings', 17, 0.18, 13, 1.16, 'brush']],
]
const events = {
  jarBreath: ['huff', 5, 0.076, 0.81, [0.121, 0.412]],
  bankBreath: ['sigh', 5.6, 0.063, 0.91, [0.128, 0.451]],
  keyChafe: ['chain', 8.6, 0.08, 0.64, [0.252, 0.429]],
  pennonSilk: ['silk', 6.5, 0.073, 0.858, [0.61, 0.682]],
  shaftBrush: ['brush', 4.1, 0.049, 1.122, [0.246, 0.411]],
  goldBreath: ['sigh', 5.2, 0.078, 1.037, [0.132, 0.71]],
  goldPalm: ['brush', 4.5, 0.045, 1.31, [0.894, 0.37]],
  emberGrunt: ['grunt', 6.1, 0.083, 0.87, [1.684, 0.488]],
  emberCuff: ['chain', 4.7, 0.058, 1.067, [2.031, 0.373]],
  coalLeather: ['creak', 5.2, 0.051, 1.385, [0.497, 0.469]],
  coalSnort: ['huff', 7.6, 0.109, 0.715, [0.894, 0.675]],
  copperCry: ['groan', 5.9, 0.081, 1.108, [0.159, 0.757]],
  copperPalm: ['brush', 3.9, 0.041, 1.227, [0.148, 0.323]],
  giltBreath: ['sigh', 5.9, 0.084, 0.867, [0.09, 0.631]],
  giltPalm: ['brush', 4.1, 0.047, 1.534, [0.35, 0.356]],
  moonWrist: ['silk', 4.6, 0.061, 1.28, [0.241, 0.261]],
  moonGroan: ['groan', 6.7, 0.091, 0.833, [0.673, 0.568]],
  trainFold: ['silk', 5.4, 0.082, 0.72, [0.89, 0.64]],
  peakClink: ['chain', 5.6, 0.057, 1.217, [2.536, 0.339]],
  peakBreath: ['huff', 6.6, 0.078, 0.961, [0.224, 0.484]],
  argentBreath: ['grunt', 6.4, 0.082, 0.81, [1.131, 0.433]],
  vambrace: ['chain', 5.1, 0.056, 0.868, [1.823, 0.284]],
  bitRing: ['chain', 4.7, 0.062, 1.594, [0.592, 0.254]],
  greyBreath: ['huff', 7.9, 0.128, 0.644, [0.184, 0.563]],
  amberTouch: ['brush', 4.1, 0.057, 1.04, [0.626, 0.268]],
  amberBreath: ['sigh', 5.6, 0.077, 1.237, [0.055, 0.792]],
  fingerCall: ['groan', 7.4, 0.094, 1.21, [0.14, 0.613]],
  shortBray: ['bellow', 8.5, 0.122, 1.53, [0.478, 0.731]],
  silverCuff: ['brush', 4.3, 0.041, 1.591, [0.982, 0.296]],
  silverHuff: ['huff', 6.1, 0.093, 1.124, [0.313, 0.46]],
  earBrush: ['silk', 4.3, 0.042, 1.316, [0.041, 0.312]],
  millAxle: ['creak', 9.4, 0.13, 0.742, [0.19, 1.264]],
  millBlade: ['sluice', 7.6, 0.087, 1],
  pullCord: ['brush', 4.6, 0.057, 1.63, [0.23, 0.268]],
  pullBreath: ['huff', 5.1, 0.086, 1.395, [0.114, 0.51]],
  poleBreath: ['grunt', 6.8, 0.083, 0.935, [0.537, 0.55]],
  tailSnort: ['huff', 8.3, 0.114, 0.702, [0.07, 0.592]],
  poleSlip: ['creak', 4.9, 0.053, 1.513, [1.66, 0.419]],
  herring: ['brush', 8.5, 0.155, 1.168],
  pike: ['brush', 9.2, 0.147, 0.983],
  tench: ['brush', 7.2, 0.134, 1.422],
  peacock: ['crow', 15, 0.24, 1.23],
  // Both calls stay at the mouth. A light brush from the tufts
  // and a short ring at the claw carry less far than the voices.
  bristle: ['brush', 5.7, 0.079, 1.452, [0.782, 0.416]],
  snuffle: ['purr', 7.4, 0.086, 0.82, [0.308, 0.308]],
  rasp: ['croak', 8.2, 0.119, 0.698, [0.113, 0.53]],
  prick: ['spit', 6.4, 0.145, 1],
  rivet: ['chain', 4.7, 0.064, 1.36, [0.616, 0.203]],
  quillon: ['chain', 5.4, 0.061, 0.872, [1.827, 0.226]],
  // Individual strikes at the raised board. Keep the full roll and
  // the cup of the other player distinct from these single transients.
  bed: ['dice', 6.2, 0.134, 1.158, [1.919, 0.184]],
  lip: ['dice', 5.6, 0.095, 1.426, [1.302, 0.126]],
  heel: ['dice', 5.2, 0.117, 1.292, [0.97, 0.111]],
  steel: ['chain', 6.8, 0.084, 0.957, [0.181, 0.282]],
  visorBreath: ['huff', 5.8, 0.074, 0.756, [0.957, 0.491]],
  croakBill: ['crow', 8.4, 0.108, 1.216, [0.118, 0.548]],
  archFlight: ['wings', 8.9, 0.118, 1.27, [0.24, 0.64]],
  vineCall: ['warble', 6.5, 0.066, 1.31, [0.08, 0.62]],
  snapBill: ['dice', 5.14, 0.079, 0.867, [0.241, 0.158]],
  // At the overturned table the dry lick of the wick carries only a
  // few metres. The pottery has its own quick, slightly hollow decay.
  wick: ['brush', 4.9, 0.053, 2.08, [0.158, 0.185]],
  pitcher: ['stoneware', 8.4, 0.165, 1],
  lament: ['sigh', 9.2, 0.153, 1.23, [0.104, 0.99]],
  stifle: ['grunt', 7.8, 0.117, 0.926, [1.19, 0.485]],
  knuckle: ['brush', 6.4, 0.062, 0.89, [0.82, 0.576]],
  yelp: ['croak', 8.6, 0.103, 1.649, [0.106, 0.469]],
  hood: ['silk', 6.1, 0.088, 1.28, [0.043, 0.51]],
  // Two beasts on opposite sides of the fallen man. Use the dry first
  // scrape of the links and a lower, longer ring for the overlapping plates.
  ruff: ['huff', 7.15, 0.109, 0.83, [0.198, 0.439]],
  rumble: ['purr', 7.8, 0.138, 0.627, [0.769, 1.393]],
  links: ['chain', 6.1, 0.093, 1.53, [0.634, 0.357]],
  whiskers: ['huff', 6.4, 0.113, 1.198, [0.932, 0.561]],
  plates: ['chain', 8.7, 0.16, 0.742, [1.806, 0.594]],
  gasp: ['sigh', 7.25, 0.145, 1.09, [0.094, 0.531]],
  spent: ['groan', 8.9, 0.094, 0.81],
  player: ['sigh', 8.2, 0.123, 0.76],
  // The last pair is a window into the existing foley, in seconds.
  // Isolate one pip or scrape without replaying a full roll or chain.
  mouse: ['huff', 6.2, 0.098, 1.732, [0.958, 0.425]],
  pip: ['dice', 5.7, 0.117, 1.144, [0.681, 0.194]],
  badge: ['chain', 7.2, 0.091, 1.226, [0.196, 0.342]],
  sling: ['creak', 6.2, 0.079, 1.197, [0.199, 0.684]],
  singe: ['brush', 5.6, 0.082, 1.548, [0.143, 0.499]],
  hunted: ['groan', 9, 0.105, 1.156],
  gulp: ['croak', 4.7, 0.064, 1.427, [0.145, 0.355]],
  messenger: ['sigh', 7.7, 0.124, 0.912],
  seal: ['silk', 6, 0.133, 1.225],
  toad: ['croak', 5.4, 0.082, 0.886],
  catch: ['dice', 19, 0.19, 0.857],
  ink: ['chain', 7.6, 0.102, 1.425, [3.519, 0.42]],
  visor: ['huff', 6.8, 0.079, 0.722, [0.903, 0.68]],
  wimple: ['silk', 5.6, 0.076, 0.917, [0.067, 0.519]],
  vellum: ['brush', 4.9, 0.065, 1.631, [0.087, 0.473]],
  horn: ['reed', 21, 0.206, 1.326],
  drum: ['drum', 28, 0.41, 0.91],
  triangle: ['triangle', 21, 0.23, 1.02],
  handbell: ['handbell', 8.4, 0.168, 1],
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
// A diagonal pair lands every half cycle in wildlife.animalMotion.
// Pick only the closest landing in the frame and use both contact points.
const hoof = new T.Vector3()
export function hoofbeats(groups, camera, prev, now, strike) {
  if (!(now > prev) || now - prev > 0.26) return
  let best = 14,
    actor,
    index,
    landing
  for (const group of groups) {
    const a = group.children[0].actor
    const d = group.position.distanceTo(camera.position)
    const beatTime = a.rideTime ?? now
    const lastBeat = a.lastBeatTime ?? prev
    if (a.rideTime != null) a.lastBeatTime = beatTime
    if (d >= best) continue
    const k = Math.floor((a.pace * beatTime + a.phase) / Math.PI)
    // When the line pauses the white animal strikes the ground with
    // both forefeet on the way down. There is no diagonal trot then.
    const down = a.beast.rearing?.(prev) > 0 && a.beast.rearing(now) === 0
    if (!down && (a.settle?.(now) > 0.85 || k === Math.floor((a.pace * lastBeat + a.phase) / Math.PI)))
      continue
    landing = down
    actor = a
    index = k
    best = d
  }
  if (!actor) return
  actor.o.updateWorldMatrix(true, false)
  for (const { x, z, hind, d } of actor.beast.feet) {
    if (landing ? hind : (hind === d > 0) !== Boolean(index % 2)) continue
    hoof.set(x + (landing ? 0 : actor.length * 0.5), 0, z).applyMatrix4(actor.o.matrixWorld)
    const { gain, side } = bearing(camera, hoof, 14)
    if (gain > 0.012) {
      const foot = actor.beast.step?.[hind ? 'hind' : 'front'] ?? actor.beast.kind
      strike(gain, side, (landing ? d > 0 : hind) ? 0.038 : 0, foot)
    }
  }
}
export function voices(w) {
  const list = [],
    additional = [],
    named = [],
    takes = new Map(),
    known = new Set()
  function add(profile, object, point, props = {}) {
    const [name, range, gain, rest, pitch, second] = profile
    // Give later additions their own variation seeds. Inserting the
    // passenger in the middle would retune every following voice.
    const extra = props.actor?.additional
    const actor = props.actor
    const keyed = actor?.keyed
    const bank = keyed || props.detailKey ? named : extra ? additional : list
    let id = (extra ? 10001 : 1) + bank.length
    // Named props have their own negative seeds. A new sound must not
    // move the last held object or change its take in the original bank.
    if (props.detailKey) id = -1 - seedOf(props.detailKey)
    else if (keyed) {
      // Named voices keep their variation even when another actor joins.
      const take = takes.get(actor) ?? 0
      id = actor.id + take * 2 ** 32
      takes.set(actor, take + 1)
    }
    bank.push({
      id,
      object,
      point: new T.Vector3(...point),
      name,
      range,
      gain,
      rest,
      pitch: props.event ? pitch : pitch * (0.934 + random(id, 114) * 0.129),
      second,
      next: 0,
      take: 0,
      ...props,
    })
    if (object && !props.detail) known.add(object)
  }
  for (const a of w.cast) {
    const o = a.o
    if (a.breathSource) {
      const { anchor, name, cue, pitch, gain } = a.breathSource
      add([name, 7.9, gain, cue[0], pitch], anchor, a.breathSource.point ?? [0, 0, 0], {
        actor: a,
        event: true,
        cue,
      })
      continue
    }
    if (a.glide) {
      const { period, at } = a.glide
      const leg = a.body.legs[0]
      add(['brush', 4.5, 0.068, period, 1.286 + 0.168 * random(a.id, 9)], o, leg.ankle, {
        actor: a,
        bone: a.b[leg.thigh + 2],
        cue: [period, at],
        event: true,
      })
    }
    if (a.masque) {
      const { voice, rate, origin, cue, joint, frame, gain = 0.159 } = a.masque
      add([voice, 10, gain, cue[0], rate], o, origin, {
        cue,
        event: true,
        actor: a,
        bone: frame ?? a.b[joint],
      })
      continue
    }
    if (a.beast) {
      const { reach, eye, kind, voicePoint, voiceJoint, voiceCue } = a.beast
      const quadruped = ['horse', 'unicorn', 'stag', 'ass', 'dog', 'cat', 'boar', 'goat'].includes(kind)
      const origin = quadruped
        ? [reach + (['dog', 'cat'].includes(kind) ? 0.37 : 0.485), eye - 0.25, 0]
        : [reach ?? 0, eye ?? 0.84, 0]
      const profile =
        a.beast.voice ||
        match(principals, o.name) ||
        match(birds, o.name) ||
        animals[kind] ||
        animals.bird
      add(profile, o, voicePoint ?? origin, {
        actor: a,
        event: !!voiceCue,
        cue: voiceCue,
        bone: a.b[voiceJoint ?? (quadruped ? 4 : 3)],
        crowd: !!a.pace,
      })
      continue
    }
    const special = match(principals, o.name)
    if (special && o.name.includes('князь')) {
      // The five birds are rigged inside the head mesh. Their sources
      // follow the breast, not the prince or the tips of the wings.
      const call = (profile, joint, p, at) =>
        add(profile, o, p, { actor: a, bone: a.b[joint], cue: [32, at], event: true })
      call(special, 19, [-1.38, -0.109, 0.142], 5.5)
      call(['chain', 14.5, 0.077, 32, 1.117], 0, [0.302, 0.826, 0.789], 7.69)
      call(['brush', 9, 0.102, 32, 0.77], 30, [-4.019, -0.218, 0.377], 24.74)
      for (const { slot, point, bird } of a.flock ?? []) {
        const [key, gain, pitch, at] = bird.voice
        call([key, 16.2, gain, 32, pitch], slot, point, at)
      }
      continue
    }
    const faces = a.faces || [a.body?.face || a.face].filter(Boolean)
    for (const [i, face] of faces.entries()) {
      if (a.character) {
        const { voice, rate, pin, cue } = a.character
        const hardware = voice === 'chain' || voice === 'silk'
        const origin = hardware
          ? pin
          : new T.Vector3(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame).toArray()
        const reaction = a.character.response
        const gain = reaction
          ? 0.076 + 0.043 * reaction[1] + 0.024 * a.character.brace
          : voice === 'chain'
            ? 0.084
            : 0.124
        add(
          [
            voice,
            hardware ? 6.4 : 7.6,
            a.supper || a.dance || a.ice || a.choir || a.wager ? (a.character.gain ?? gain) : gain,
            cue[0],
            rate,
          ],
          o,
          origin,
          {
            cue,
            event: true,
            actor: a,
            bone: a.b[hardware ? 2 : face.slot],
          }
        )
        continue
      }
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
      const voice = face.voice ||
        special || [
          greeting,
          dark ? 8.5 : 7.6,
          dark ? 0.121 : 0.116,
          (dark ? 8 : 13) + random(id, 5) * 11,
          dark ? 0.53 + random(id, 8) * 0.42 : 0.93 + random(id, 6) * 0.16,
          swim ? 'silk' : 'brush',
        ]
      // The three Eden figures are merged, but voice and lips follow
      // each portrait in its own bind frame. A breath belongs to the
      // tableau's gesture rather than the ambient crowd timer.
      const lip =
        (eden || face.breathAt != null) && face.frame
          ? new T.Vector3(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame).toArray()
          : face.origin
      add(voice, o, lip, {
        cue: face.breathAt == null ? null : [face.breathPeriod ?? 13, face.breathAt - 0.29],
        event: face.breathAt != null,
        actor: a,
        bone: a.b[face.slot],
        slot: face.slot,
        crowd: !special && !eden,
      })
    }
  }
  // Held objects enter the graph among the original scene sources.
  // Queue their rustles so they do not renumber sounds later in the walk.
  const rustles = []
  function detail(o, f) {
    add(f.profile, o, f.point ?? [0, 0, 0], {
      detail: true,
      detailKey: f.key,
      cueSeed: f.cueSeed,
      event: !!f.event || !!f.cue,
      cue: f.cue,
    })
  }
  w.scene.traverse((o) => {
    const f = o.userData.foley
    if (f?.additional) rustles.push(o)
    else if (f) detail(o, f)
    if (known.has(o) || o.userData.wing) return
    if (o.userData.coveVoice) {
      const profile = match(birds, o.name) || animals.bird
      const cue = o.userData.coveVoiceCue
      // A timed gape must always produce the call, even on the take
      // that would normally substitute a rustle of wings.
      if (cue) add(profile.slice(0, 5), o, o.userData.coveVoice, { event: true, cue })
      else add(profile, o, o.userData.coveVoice)
      return
    }
    const profile = match(principals, o.name)
    if (!profile) return
    if (o.userData.rungCues) {
      add(['creak', 8, 0.127, o.userData.rungCues[0], 1.23], o.voiceAnchor, [0, 0, 0], {
        owner: o,
        event: true,
        cue: o.userData.rungCues,
      })
      return
    }
    const point = {
      'Химера с добычей': [1.05, 0.95, 0],
      'Рыжая птица на ветке': [0.2, 0.61, 0],
      'Синее животное в прозрачном шаре': [-0.48, 0.51, -0.06],
      'Демон с выпуклым зеркалом': [-4.3, 1.3, 1.2],
      'Заяц-охотник': [0, 1.8, 0],
      'Паломник на лестнице': [0, 0.73, 0.15],
      'Голова совы': [0.5, 4.6, 22.4],
      'Колпица на коньках': [0.3, 1.4, 0],
    }[o.name]
    const cue = o.userData.callCue
    if (cue) add(profile.slice(0, 5), o, point, { owner: o, event: true, cue })
    else add(profile, o.voiceAnchor ?? o, point || [0, 0, 0], { owner: o })
  })
  // Localised resonances. Leave time between the strokes for a sympathetic
  // vibration from another direction to sound through.
  function fixed(profile, u, v, y, delay = 0) {
    add(profile, null, [X(u), y, Z(v)], { delay, stage: true })
  }
  // The sound follows the instrument itself, including any parent scale.
  function instrument(id, profile, delay) {
    const node = w.resonators?.[id]
    if (node) add(profile, node, [0, 0, 0], { delay, stage: true })
  }
  instrument('harp', ['harp', 31, 0.49, 6.4, 0.68], 0.11)
  instrument('lute', ['lute', 28, 0.39, 7.1, 0.93], 1.76)
  instrument('wheel', ['wheel', 31, 0.23, 4.06, 0.466], 0.56)
  // Keep the original reed timbre, range and slot. Once the player is
  // present, the air column speaks on his exhalation in world time.
  if (w.resonators?.reedLips)
    add(['reed', 30, 0.217, 9.6, 0.644], w.resonators.reed, [0, 0, 0], {
      stage: true,
      event: true,
      cue: [9.6, 2.43],
    })
  else instrument('reed', ['reed', 30, 0.217, 9.82, 0.644], 2.98)
  instrument('bagpipe', ['reed', 33, 0.193, 12.47, 0.413, 'wheel'], 1.32)
  fixed(['creak', 26, 0.21, 12.2, 0.69], 1563, 524, 5.1, 2.6)
  if (w.judgement?.chair)
    add(['chain', 18, 0.22, 10.2, 0.71], w.judgement.chair, [0, 7, 0], { delay: 0.82, stage: true })
  else fixed(['chain', 18, 0.22, 10.2, 0.71], 1718, 835, 7, 0.82)
  // A small animal may ride on another rig. Register it last to keep
  // the existing IDs (and thus the variation of each voice) unchanged.
  for (const a of w.cast) {
    const passenger = a.beast?.passenger
    if (!passenger) continue
    const { voice, voiceCue, voiceJoint, voicePoint } = passenger
    add(voice, a.o, voicePoint, { actor: a, bone: a.b[voiceJoint], event: true, cue: voiceCue })
  }
  // Append to the score only after the rest of Hell is registered.
  // In particular the instrumental voices keep their original IDs,
  // sources, pitches and rest periods.
  const prince = w.judgement?.head
  const actor = prince && w.cast.find((a) => a.o === prince)
  if (actor?.flock) {
    const cue = (name, range, gain, pitch, joint, point, at) =>
      add([name, range, gain, 32, pitch], prince, point, {
        actor,
        bone: actor.b[joint],
        event: true,
        cue: [32, at],
      })
    for (const [i, at, speed] of [
      [1, 0.21, 1.58],
      [3, 13.29, 1.85],
      [4, 30.62, 1.47],
    ]) {
      const bird = actor.flock[i]
      cue('wings', 15.6, 0.136, speed, bird.slot, bird.point, at)
    }
    // Short non-verbal breaths end as the head disappears in the bill.
    cue('groan', 13.6, 0.117, 1.24, 18, [-0.32, -0.094, 0.217], 11.376)
    cue('sigh', 13.6, 0.105, 1.13, 18, [-0.32, -0.094, 0.217], 23.717)
    cue('huff', 15.8, 0.097, 0.743, 19, [-1.16, -0.191, 0.093], 13.74)
    cue('chain', 13.8, 0.059, 1.393, 0, [0.302, 0.826, 0.789], 15.47)
  }
  const climber = w.scene.getObjectByName('Паломник на лестнице')
  if (climber?.userData.rungCues) {
    // The trailing foot finds its rung before the climber exhales.
    const period = climber.userData.rungCues[0]
    add(['huff', 6.6, 0.109, period, 0.86], climber, [0, 0.903, 0.09], {
      owner: climber,
      event: true,
      cue: [period, 6.43],
    })
  }
  // Keep new close sounds after all the older voices and their variation seeds.
  const pendant = w.resonators?.cupPendant
  if (pendant)
    add(['chain', 5.8, 0.056, 12.83, 1.64], pendant, [0, 0, 0], { event: true, cue: [12.83, 5.6] })
  const mouth = w.scene.getObjectByName('Лицо в раструбе')
  if (mouth)
    add(['huff', 6.1, 0.079, 9, 1.27], mouth, [0.006, -0.112, 0.111], { event: true, cue: [9, 3.17] })
  const grip = w.resonators?.harp
  if (grip?.press)
    add(['creak', 5.2, 0.049, 11.9, 1.33], grip.parent, [-0.049, 7.55, 0.044], {
      event: true,
      cue: [11.9, 0.78],
    })
  const page = w.resonators?.pageBreath
  if (page) {
    add(['sigh', 7.4, 0.128, 12.8, 1.08], page, [0, 0, 0], { event: true, cue: [12.8, 7.05] })
    add(['brush', 4.8, 0.045, 12.8, 1.57], w.resonators.folio, [0, 0, 0], {
      event: true,
      cue: [12.8, 5.92],
    })
  }
  const keeper = w.resonators?.keeperBreath
  if (keeper)
    add(['grunt', 6.8, 0.087, 14.3, 0.79], keeper, [0, 0, 0], { event: true, cue: [14.3, 9.36] })
  const spark = w.resonators?.luteCinder
  if (spark)
    add(['creak', 5.2, 0.114, 10.7, 1.43], spark, [0, 0, 0], {
      event: true,
      cue: [10.7, 3.24],
      crackle: true,
    })
  for (const [key, name, gain, range, pitch, at] of [
    ['reedLips', 'huff', 0.088, 6.4, 1.35, 1.85],
    ['trumpetBow', 'chain', 0.049, 5.65, 0.83, 3.38],
    ['coals', 'creak', 0.072, 6.9, 1.17, 5.81],
    ['reedKeeper', 'grunt', 0.091, 7.4, 0.71, 6.53],
    ['drumBeast', 'huff', 0.09, 6.3, 0.82, 8.24],
  ]) {
    const anchor = w.resonators?.[key]
    if (anchor)
      add([name, range, gain, 9.6, pitch], anchor, [0, 0, 0], {
        event: true,
        cue: [9.6, at],
        crackle: key === 'coals',
      })
  }
  for (const [key, name, gain, range, pitch, at] of [
    ['sableSnarl', 'grunt', 0.104, 6.8, 0.76, 1.83],
    ['leaves', 'brush', 0.053, 4.2, 1.51, 1.98],
    ['grinBreath', 'huff', 0.083, 6.2, 0.82, 4.51],
  ]) {
    const anchor = w.resonators?.[key]
    if (anchor) add([name, range, gain, 7.2, pitch], anchor, [0, 0, 0], { event: true, cue: [7.2, at] })
  }
  // Keep the wing shakes in their original slots before the held props.
  const shakes = w.cast.filter((a) => a.wingSound)
  for (const source of [...shakes, ...rustles]) {
    if (source.wingSound) {
      const { anchor, profile, cue } = source.wingSound
      add(profile, anchor, [0, 0, 0], { actor: source, event: true, cue })
    } else detail(source, source.userData.foley)
  }
  return list.concat(additional, named)
}
// Audio is scheduled against the sound device clock. Animation may skip
// frames. The mouth samples the envelope at the actual playback position.
// A stork closes both bills in a short, dry roll. Keep the impacts on
// the jaw clock, independent of the pitch of the breath underneath.
export function billClatter(context, marks) {
  const hz = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil((marks.at(-1) + 0.062) * hz), hz)
  const pcm = buffer.getChannelData(0)
  for (const [i, at] of marks.entries()) {
    const start = Math.round(at * hz)
    const weight = 1.3 + 0.33 * Math.sin(i * 2.49)
    const tone = 2 * Math.PI * (1270 + 136 * random(i, 11))
    let previous = 0
    for (let j = 0; j < 0.057 * hz; j++) {
      const t = j / hz,
        noise = random(j, i + 1) - 0.5
      const strike = (noise - previous) * Math.exp(-t * 911)
      const snap =
        Math.sin(t * tone) * Math.exp(-t * 144) + 0.64 * Math.sin(t * tone * 2.128) * Math.exp(-t * 307)
      pcm[start + j] = weight * (0.243 * strike + 0.278 * snap)
      previous = noise
    }
  }
  return buffer
}

// A low rush under the paddle, then a scattering of bubbles that rise
// in pitch as the air pockets break. Allocate only within earshot.
export function paddleWash(context) {
  const hz = context.sampleRate
  const out = context.createBuffer(1, Math.ceil(hz * 0.54), hz)
  const p = out.getChannelData(0)
  let low = 0
  for (let i = 0; i < p.length; i++) {
    const t = i / hz
    low += (1 - Math.exp(-4400 / hz)) * (2 * random(i, 37) - 1 - low)
    p[i] = low * (1 - Math.exp(-64 * t)) * Math.exp(-9 * t)
  }
  for (let j = 0; j < 43; j++) {
    const at = Math.floor(hz * (0.011 + 0.363 * random(j, 11) ** 2))
    const rate = 192 + 1315 * random(j, 48) ** 2
    const level = (0.06 + 0.13 * random(j, 172)) * Math.exp((-4 * at) / hz)
    for (let i = at; i < p.length && i < at + 0.132 * hz; i++) {
      const t = (i - at) / hz
      p[i] +=
        level * Math.exp(-t * (53 + 0.052 * rate)) * Math.sin(2 * Math.PI * rate * t * (1 + 2.6 * t))
    }
  }
  return out
}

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
  const instruments = Object.values(w.resonators || {})
  const envelopes = new Map()
  // Measure the energy of each short window once. The strings, crank and
  // bell respond to the recorded transients, even when playback is pitched.
  function envelope(key) {
    if (envelopes.has(key)) return envelopes.get(key)
    const [offset, duration] = cuts[key],
      samples = buffer.getChannelData(0)
    const values = new Float32Array(Math.ceil(duration * 40))
    let peak = 0
    for (let i = 0; i < values.length; i++) {
      const first = Math.floor((offset + i / 40) * buffer.sampleRate)
      const end = Math.floor((offset + Math.min(duration, (i + 1) / 40)) * buffer.sampleRate)
      let e = 0
      for (let j = first; j < end; j += 3) e += samples[j] ** 2
      values[i] = Math.sqrt(e)
      peak = Math.max(peak, values[i])
    }
    for (let i = 0; i < values.length; i++) values[i] = Math.sqrt(values[i] / (peak || 1))
    envelopes.set(key, values)
    return values
  }
  const timed = players.filter((s) => s.cue)
  let lastTime
  const details = new Map(players.filter((s) => s.event && s.detail).map((s) => [s.object, s]))
  const cues = []
  w.cue = (name, object, emitter) => {
    if ((events[name] || (name === 'detail' && details.has(object))) && cues.length < 12)
      cues.push({ name, object, emitter })
  }
  // A short, blunt cup strike on the platter and the sustained triangle
  // below it. The bell's two nearly coincident modes beat as they fade.
  const bronze = [
    [696, 0.052, 0.64],
    [1395, 0.146, 1.14],
    [1400, 0.079, 0.86],
    [1712, 0.068, 0.53],
    [2936, 0.064, 0.33],
    [4387, 0.053, 0.062],
  ]
  const steel = [
    [1967, 0.126, 1.4],
    [2846, 0.061, 1.13],
    [3917, 0.049, 0.89],
    [5638, 0.044, 0.41],
  ]
  // A gripped rod has a much shorter decay than the free triangle.
  const spit = [
    [983, 0.144, 0.171],
    [2412, 0.118, 0.103],
    [4423, 0.06, 0.064],
  ]
  const stoneware = [
    [394, 0.128, 0.162],
    [1088, 0.213, 0.308],
    [1604, 0.078, 0.187],
    [2679, 0.047, 0.091],
  ]
  function ring(bus, t, modes) {
    for (const [hz, amp, tail] of modes) {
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
  let clatter, cinders, wash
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
    if (key === 'sluice') {
      wash ??= paddleWash(context)
      const paddle = context.createBufferSource()
      paddle.buffer = wash
      paddle.playbackRate.value = rate
      paddle.connect(filter)
      paddle.start(now)
      voice.end = now + wash.duration / rate
    } else if (key === 'spit') {
      ring(filter, now, spit)
      voice.end = now + 0.2
    } else if (key === 'stoneware') {
      ring(filter, now, stoneware)
      voice.end = now + 0.34
    } else if (key === 'triangle' || key === 'handbell') {
      ring(filter, now, key === 'triangle' ? steel : bronze)
      voice.end = now + 1.5
    } else {
      const [offset, length, curve] = cuts[key]
      const sample = context.createBufferSource()
      // Short irregular pops share the same noise generator as bill strikes.
      if (source.crackle) cinders ??= billClatter(context, [0, 0.021, 0.097, 0.136])
      sample.buffer = source.crackle ? cinders : buffer
      sample.playbackRate.value = rate
      const duration = source.crackle
        ? cinders.duration
        : key === 'drum'
          ? 1.063
          : key === 'groan' && source.event && !source.clip
            ? 0.864
            : (source.clip?.[1] ?? length)
      voice.end = now + duration / rate
      voice.curve = curve
      if (!source.crackle && source.object?.vibration != null) voice.resonance = envelope(key)
      const fade = context.createGain()
      fade.gain.setValueAtTime(0, now)
      fade.gain.linearRampToValueAtTime(1, now + 0.004)
      fade.gain.setValueAtTime(1, voice.end - Math.min(0.18, (duration * 0.19) / rate))
      fade.gain.linearRampToValueAtTime(0, voice.end)
      // A fixed resonance belongs to a particular throat, independent
      // of the slight change in tempo between its successive calls.
      sample.connect(fade)
      if (source.actor && curve.length) {
        const colour = context.createBiquadFilter()
        const seed = source.actor.id * 37 + (source.slot ?? 0)
        colour.type = 'peaking'
        colour.frequency.value = Math.min(
          context.sampleRate * 0.4,
          (source.actor.beast ? 1380 : 820) * source.pitch * (0.76 + 0.65 * random(seed, 73))
        )
        colour.Q.value = 0.67 + 0.54 * random(seed, 81)
        colour.gain.value = 1.45 + 2.1 * random(seed, 72)
        fade.connect(colour).connect(filter)
      } else fade.connect(filter)
      sample.start(now, source.crackle ? 0 : offset + (source.clip?.[0] ?? 0), duration)
      sample.stop(voice.end + 0.01)
      const marks = source.actor?.beast?.clacks
      if (marks) {
        clatter ??= billClatter(context, marks)
        const bill = context.createBufferSource()
        bill.buffer = clatter
        bill.connect(filter)
        bill.start(now)
        voice.end = Math.max(voice.end, now + clatter.duration)
      }
    }
    playing.add(voice)
    return voice.end
  }
  return (camera, enabled) => {
    const now = context.currentTime
    for (const node of instruments) node.vibration = 0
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
      if (v.resonance) {
        const node = v.source.object
        const cursor = (now - v.started) * 40 * v.rate
        const i = Math.floor(cursor)
        const amount = T.MathUtils.lerp(v.resonance[i] || 0, v.resonance[i + 1] || 0, cursor - i)
        node.vibration = Math.max(node.vibration, amount * Math.min(1, (v.end - now) * 8))
      }
      pan(v, camera, now, false)
    }
    const time = w.uniforms?.t?.value
    const previous = lastTime
    lastTime = time
    if (!enabled || context.state !== 'running') {
      cues.length = 0
      return
    }
    // Consume missed cues while muted or out of earshot. Compare the
    // unwrapped time to keep the last frame of each cycle continuous.
    if (time > previous)
      for (const source of timed) {
        const [period, at] = source.cue
        const cycle = crossedCue(previous, time, period, at)
        if (cycle == null || now < source.next || playing.size >= 12) continue
        if (locate(source, point).distanceTo(camera.position) >= source.range) continue
        const seed = source.cueSeed ?? source.slot ?? source.actor?.id ?? source.id
        const variation = source.slot != null ? (cycle + seed) % 3 === 0 : cycle % 3 === 1
        const key = source.second && variation ? source.second : source.name
        const rate = source.pitch * cueSpeed(seed, cycle)
        if (source.slot != null) source.actor.b.vocal ??= {}
        // The end of a synthesised splash comes from its buffer, not the sample atlas.
        source.next = play(source, camera, now, key, rate)
      }
    for (const { name, object, emitter } of cues) {
      if (name === 'detail') {
        const source = details.get(object)
        if (
          now >= source.next &&
          playing.size < 14 &&
          locate(source, point).distanceTo(camera.position) < source.range
        ) {
          const key = source.second && source.take++ % 3 === 1 ? source.second : source.name
          play(source, camera, now, key, source.pitch)
          source.next = now + source.rest
        }
        continue
      }
      const [key, range, gain, pitch, clip] = events[name]
      const origin = emitter ?? { point: new T.Vector3(), object }
      locate(origin, point)
      if (point.distanceTo(camera.position) < range && playing.size < 14) {
        play(
          { ...origin, range, gain, clip, stage: true, event: true },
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
      if (source.event || now < source.next) continue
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
      // A glance can lead to a short, wordless exchange. Wait for the
      // gesture to start before drawing a breath. Never let a distant
      // partner suppress an isolated visitor's idle sounds.
      const a = source.actor
      const paired = source.crowd && a?.body && (a.greeting || a.peer)
      const answering = paired && a.answer > 0.22
      if (paired && !answering && now - source.next < 3.1) continue
      near.push({ source, d: (d / source.range) * (answering ? 0.56 : 1), answering })
    }
    near.sort((a, b) => a.d - b.d)
    for (const { source, answering } of near) {
      if (playing.size >= 10) break
      if (!source.stage && now < (source.crowd ? crowdAt : birdAt)) continue
      const i = source.take++
      const key = !answering && source.second && i % 3 === 1 ? source.second : source.name
      const rate = source.pitch * (0.964 + 0.068 * random(source.id, i))
      if (source.slot != null) source.actor.b.vocal ??= {}
      play(source, camera, now, key, rate)
      if (!source.stage) {
        if (source.crowd) crowdAt = now + (answering ? 1.81 : 2.94 + random(source.id, i) * 1.97)
        else birdAt = now + 1.53
      }
      source.next = now + source.rest * (0.932 + 0.31 * random(source.id + 142, i))
    }
  }
}
