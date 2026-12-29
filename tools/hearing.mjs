import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Render the actual game graph at audio rate, advancing the listener at 20 Hz.
// No physical output device or microphone permission is required.
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
  optimizeDeps: { entries: ['src/acoustics.js'] },
})
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'START.txt')
  const { left, right, distance, music, quiet, events, peak, segments, response } = await page.evaluate(
    async () => {
      const { orchestra } = await import('/src/acoustics.js')
      const { cuts } = await import('/src/foley.js')
      const T = await import('/node_modules/three/build/three.module.js')
      const data = await (await fetch('/sound/foley.mp3')).arrayBuffer()
      const rate = 24000
      class Playback extends OfflineAudioContext {
        // Suspending only emulates the interval between successive video frames.
        get state() {
          return 'running'
        }
      }
      const buffer = await new Playback(2, rate, rate).decodeAudioData(data)
      let end = 0
      for (const [key, [start, length]] of Object.entries(cuts)) {
        if (
          start < end ||
          start + length > buffer.duration ||
          !buffer
            .getChannelData(0)
            .subarray(start * rate, (start + length) * rate)
            .some((x) => Math.abs(x) > 0.035)
        )
          throw Error(key)
        end = start + length
      }
      const cam = new T.PerspectiveCamera()
      const w = { cast: [], scene: new T.Scene() },
        bell = new T.Group()
      const response = {}
      w.resonators = {}
      for (const [name, point] of Object.entries({
        harp: [44.72, 4, 16.68],
        lute: [41, 2, 20],
        wheel: [51, 3, 20],
        reed: [60, 9, 19],
        horn: [49, 4, 29],
        bagpipe: [54, 12, 3],
      })) {
        const o = (w.resonators[name] = new T.Group())
        o.position.set(...point)
        o.updateMatrixWorld()
        response[name] = o.vibration = 0
      }
      bell.position.set(-2, 0, 0)
      bell.updateMatrixWorld()
      // A beak-synchronised call must fire just once, even if the
      // animation reports contact in successive frames or while muted.
      const visitor = new T.Group()
      visitor.userData.foley = { profile: ['warble', 7, 0.11, 5, 1.27], event: true }
      visitor.position.set(46, 2.3, 26)
      const listener = new T.Group()
      listener.position.set(49, 2.3, 26)
      w.scene.add(visitor, listener)
      w.scene.updateMatrixWorld()
      w.cast.push({
        id: 1,
        o: listener,
        b: [new T.Matrix4()],
        peer: {},
        answer: 1,
        body: { face: { origin: [0, 0, 0], slot: 0 } },
      })
      const ctx = new Playback(2, rate * 18, rate)
      const play = orchestra(w, ctx, ctx.destination, buffer)
      const events = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        events.push(Object.keys(cuts).find((k) => cuts[k][0] === args[1]))
        start.apply(this, args)
      }
      const tasks = Array.from({ length: 359 }, (_, i) => ctx.suspend((i + 1) / 20))
      const render = ctx.startRendering()
      for (const [i, wait] of tasks.entries()) {
        await wait
        if (i === 32) cam.rotation.y = Math.PI
        if (i === 66) cam.position.y = 64
        if ([0, 33, 67].includes(i)) w.cue('triangle', bell)
        if (i === 96) {
          cam.position.set(48, 2.3, 26)
          cam.rotation.y = 0
          bell.position.set(55, 2.2, 23)
          bell.updateMatrixWorld()
        }
        if ([10, 119, 120, 320].includes(i)) w.cue('detail', visitor)
        if (i === 128) w.cue('handbell', bell)
        if (i === 147) w.cue('drum', bell)
        if (i === 178) w.cue('herald', bell)
        if (i === 225) w.cue('horn', w.resonators.horn)
        play(cam, i < 305)
        for (const [name, node] of Object.entries(w.resonators))
          response[name] = Math.max(response[name], node.vibration)
        await ctx.resume()
      }
      const result = await render
      // Listen at the three lips. Each breath follows simulation time.
      // Hundreds of updates on a frozen pose must never retrigger one.
      const ctx2 = new Playback(2, rate * 8, rate)
      const speaker = new T.Group()
      speaker.name = 'Сотворение Евы'
      const trio = {
        scene: new T.Scene(),
        uniforms: { t: { value: 0 } },
        cast: [
          {
            id: 1,
            o: speaker,
            b: Array.from({ length: 35 }, () => new T.Matrix4()),
            faces: [2.24, 4.12, 5.84].map((breathAt, i) => ({
              slot: 1 + i * 10,
              origin: [i - 1, 0, -1],
              breathAt,
              voice: [['sigh', 'silk', 'brush'][i], 11, 0.14, 17, 1],
            })),
          },
        ],
      }
      cam.position.set(0, 0, 0)
      for (const [kind, at, name] of [
        ['elephant', 4.7, 'trumpet'],
        ['macaque', 6.35, 'croak'],
      ]) {
        trio.cast.push({
          id: trio.cast.length + 1,
          o: new T.Group(),
          b: [new T.Matrix4()],
          beast: {
            kind,
            voiceJoint: 0,
            voicePoint: [1, 0, -1],
            voiceCue: [15.267, at],
            voice: [name, 11, 0.14, 14, 1],
          },
        })
      }
      const listen = orchestra(trio, ctx2, ctx2.destination, buffer)
      const before = events.length
      function frame(t, enabled = true) {
        trio.uniforms.t.value = t
        listen(cam, enabled)
      }
      for (let i = 0; i < 130; i++) {
        for (let j = 0; j < 5; j++) frame(i / 20)
      }
      const notes = events.splice(before)
      if (notes.join('/') !== 'sigh/silk/trumpet/brush/croak') throw Error('breaths ' + notes)
      // A muted cycle and an out-of-range one must not be replayed
      // on the next enabled frame. Allow previous samples to end.
      await ctx2.startRendering()
      for (let i = 130; i <= 460; i++) frame(i / 20, false)
      frame(23.05)
      cam.position.set(100, 0, 0)
      for (let i = 462; i <= 760; i++) frame(i / 20)
      cam.position.set(0, 0, 0)
      frame(38.05)
      if (events.length !== before) throw Error('stale breath')
      // Run the new close effects in isolation. Frozen frames around the
      // flash must yield a single short burst, followed by paper and voices.
      const desk = {
        scene: new T.Scene(),
        cast: [],
        uniforms: { t: { value: 0 } },
        resonators: Object.fromEntries(
          ['pageBreath', 'keeperBreath', 'folio', 'luteCinder'].map((name) => [name, new T.Group()])
        ),
      }
      const close = new Playback(2, rate * 3, rate)
      const studio = orchestra(desk, close, close.destination, buffer)
      for (let i = 0; i <= 202; i++) {
        desk.uniforms.t.value = i / 20
        for (let j = 0; j < 3; j++) studio(cam, true)
      }
      const calls = events.splice(before)
      if (calls.length !== 4 || calls[0] !== undefined || calls.slice(1).join('/') !== 'brush/sigh/grunt')
        throw Error('lute cues ' + calls)
      const detail = await close.startRendering()
      const peak = detail.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0)
      if (peak < 0.001 || peak > 1) throw Error('close foley ' + peak)
      // The shawm is timed by the player's exhale, even if the listener
      // arrives early. The brass below the foot answers a moment later.
      const pair = {
        scene: new T.Scene(),
        cast: [],
        uniforms: { t: { value: 0 } },
        resonators: Object.fromEntries(
          ['reedLips', 'trumpetBow', 'reed'].map((key) => [key, new T.Group()])
        ),
      }
      const bellows = new Playback(2, rate * 6, rate)
      const blow = orchestra(pair, bellows, bellows.destination, buffer)
      for (let i = 0; i <= 180; i++) {
        pair.uniforms.t.value = i / 20
        for (let f = 0; f < 4; f++) blow(cam, true)
      }
      const order = events.splice(before)
      if (order.join('/') !== 'huff/reed/chain') throw Error('shawm cues ' + order)
      await bellows.startRendering()
      // Use the four actual mouth anchors and both creatures. Repeated
      // frames at a breath must not trigger a second voice or page rustle.
      const { leafChoir } = await import('/src/world/leafChoir.js')
      const { height } = await import('/src/world/map.js')
      const { detail: chooseDetail } = await import('/src/forms.js')
      chooseDetail(true)
      const choir = {
        ground: new T.PlaneGeometry(192, 204, 2, 2).rotateX(-Math.PI / 2).translate(0, 0, 16),
        cpu: true,
        scene: new T.Scene(),
        cast: [],
        paints: [],
        animate: [],
        height,
        block() {},
        uniforms: { t: { value: 0 } },
        resonators: { folio: new T.Group() },
      }
      choir.scene.add(choir.resonators.folio)
      leafChoir(choir)
      choir.scene.updateMatrixWorld()
      const voices = new Playback(2, rate * 3, rate)
      const answer = orchestra(choir, voices, voices.destination, buffer)
      cam.position.set(2.1, 1.8, 1.1)
      for (let i = 0; i <= 144; i++) {
        choir.uniforms.t.value = i / 20
        for (const f of choir.animate) f(i / 20)
        for (const pose of choir.afterHands) pose(i / 20)
        choir.scene.updateMatrixWorld()
        for (let f = 0; f < 3; f++) answer(cam, true)
      }
      const replies = events.splice(before)
      if (replies.join('/') !== 'grunt/brush/groan/sigh/groan/huff/groan')
        throw Error('choir cues ' + replies)
      await voices.startRendering()
      // The two animals answer from opposite sides. Play the real clips,
      // including the short windows within a longer breath or chain sound.
      const { hounds } = await import('/src/world/wagers/hounds.js')
      const pack = {
        scene: new T.Scene(),
        cpu: true,
        cast: [],
        paints: [],
        animate: [],
        block() {},
        uniforms: { t: { value: 0 } },
      }
      const { root } = hounds(pack)
      // Move the listening test beyond the ambient chain beside the throne.
      root.position.x += 80
      cam.position.copy(root.position).add(new T.Vector3(2.8, 1.56, 0))
      cam.lookAt(root.position)
      const bank = new Playback(2, rate * 18, rate)
      const listenOnBank = orchestra(pack, bank, bank.destination, buffer)
      const bankCalls = []
      AudioBufferSourceNode.prototype.start = function (time, offset, duration) {
        const key = Object.keys(cuts).find(
          (k) => offset >= cuts[k][0] && offset + duration <= cuts[k][0] + cuts[k][1] + 1e-4
        )
        bankCalls.push([time, key])
        start.call(this, time, offset, duration)
      }
      const pauses = Array.from({ length: 359 }, (_, i) => bank.suspend((i + 1) / 20))
      const track = bank.startRendering()
      for (const [i, wait] of pauses.entries()) {
        await wait
        const t = (pack.uniforms.t.value = (i + 1) / 20)
        for (const f of pack.animate) f(t)
        pack.scene.updateMatrixWorld()
        listenOnBank(cam, true)
        await bank.resume()
      }
      const audio = await track
      AudioBufferSourceNode.prototype.start = start
      if (bankCalls.map((c) => c[1]).join('/') !== 'huff/chain/sigh/huff/purr/groan/chain')
        throw Error('bank ' + JSON.stringify(bankCalls))
      const energy = bankCalls.map(([t]) =>
        [0, 1].map((ch) =>
          audio
            .getChannelData(ch)
            .subarray(t * rate, (t + 0.21) * rate)
            .reduce((sum, x) => sum + x * x, 0)
        )
      )
      if (
        energy.some((pair) => Math.max(...pair) < 1e-6) ||
        (energy[0][0] - energy[0][1]) * (energy[6][0] - energy[6][1]) >= 0
      )
        throw Error('bank stereo ' + JSON.stringify(energy))
      // Isolate the actors behind the table, outside the ambient track.
      // Sample the real mix at the wick, the cloth cap and both pots.
      const { diceTable } = await import('/src/world/hell.js')
      const { behind } = await import('/src/world/wagers/behind.js')
      const hall = {
        ...pack,
        animate: [],
        scene: new T.Scene(),
        accents: {},
        uniforms: { t: { value: 0 } },
      }
      const board = diceTable(hall)
      board.position.x += 80
      const group = behind(hall, board).root
      const { edge } = await import('/src/world/wagers/edge.js')
      const endBoard = edge(hall, board).root
      // Put the blade in its real position on the front tier. Isolate
      // the short ring from the voiced breath that follows it.
      const { bettors } = await import('/src/world/bettors/index.js')
      const { randomSeed } = await import('/src/paint.js')
      const front = { ...hall, cast: Array(171), animate: [], r: randomSeed(2143019306) }
      bettors(front, new T.Object3D(), endBoard)
      front.cue = (...args) => hall.cue(...args)
      // In the ensemble the woman breathes across the three quick
      // strikes. Render a second pass at the same distance with only
      // the board, the bird and the helmet on the left.
      // On the third circuit move between the two beasts. The raised
      // skewer and the dark muzzle should fall on opposite sides.
      const room = new Playback(2, rate * 63, rate)
      const hear = orchestra(hall, room, room.destination, buffer)
      cam.position.copy(group.localToWorld(new T.Vector3(0, 2, 1.32)))
      cam.lookAt(group.localToWorld(new T.Vector3(0, 2, -0.9)))
      let knocks = 0
      const strike = OscillatorNode.prototype.start
      OscillatorNode.prototype.start = function (...args) {
        knocks++
        strike.apply(this, args)
      }
      const playCue = hall.cue
      const raised = new Set(['croakBill', 'snapBill', 'steel', 'visorBreath', 'lip', 'heel', 'bed'])
      const beasts = new Set(['bristle', 'snuffle', 'rasp', 'prick', 'rivet', 'quillon'])
      hall.cue = (key, ...args) => {
        const round = beasts.has(key) ? 2 : raised.has(key) ? 1 : 0
        if (round === Math.floor(hall.uniforms.t.value / 21)) playCue(key, ...args)
      }
      const holds = Array.from({ length: 1259 }, (_, i) => room.suspend((i + 1) / 20))
      const sound = room.startRendering()
      for (const [i, wait] of holds.entries()) {
        await wait
        const t = (hall.uniforms.t.value = (i + 1) / 20)
        if (t === 42) {
          cam.position.copy(endBoard.localToWorld(new T.Vector3(-0.4, 2.2, 1.45)))
          cam.lookAt(endBoard.localToWorld(new T.Vector3(-0.4, 2.2, 0)))
        }
        if (t === 57) {
          cam.position.copy(endBoard.localToWorld(new T.Vector3(-0.46, 1.51, 3.58)))
          cam.lookAt(endBoard.localToWorld(new T.Vector3(-0.46, 1.51, 1.64)))
        }
        for (const f of front.animate) f(t)
        for (const f of hall.animate) f(t)
        hall.scene.updateMatrixWorld()
        hear(cam, true)
        await room.resume()
      }
      const stereo = await sound
      OscillatorNode.prototype.start = strike
      if (knocks !== 8 + 2 * 3) throw Error('pitcher and shaft modes ' + knocks)
      const levels = [
        0.86, 3.36, 5.9, 8.86, 12.91, 14.71, 27.21, 27.31, 27.46, 34.24, 37.37, 22.06, 22.47, 42.98,
        45.12, 47.93, 55.097, 57.7, 59.76,
      ].map((t) =>
        [0, 1].map((c) =>
          stereo
            .getChannelData(c)
            .subarray(t * rate, (t + 0.13) * rate)
            .reduce((n, x) => n + x * x, 0)
        )
      )
      for (const [i, [l, r]] of levels.entries()) {
        if (Math.max(l, r) < 1e-7 || (i === 0 || i === 3 || (i >= 6 && i <= 14) ? l <= r : r <= l))
          throw Error('candle stereo ' + JSON.stringify(levels))
      }
      // Isolate each group to measure pan without the neighbouring voices.
      // The last second holds the pose. Only the room tail may linger.
      const { westBank } = await import('/src/world/procession/westBank.js')
      const { glimmer } = await import('/src/world/procession/glimmer.js')
      const { bridge } = await import('/src/world/city.js')
      function cloth(quay) {
        quay.r = randomSeed(2143019306)
        quay.cast = Array(53)
        bridge(quay)
        // Keep only the two direct contact sounds, without the fifteen voices.
        quay.cast = []
      }
      const { cinder } = await import('/src/world/procession/cinder.js')
      const { pall } = await import('/src/world/procession/pall.js')
      const { grey } = await import('/src/world/procession/grey.js')
      const { vanguard } = await import('/src/world/procession/vanguard.js')
      for (const [build, ear, expected, fromLeft, fromRight, voice] of [
        [westBank, [39.98, 2.28, -41.22], 27, 0.55, 7.62, 4.75],
        [glimmer, [52.31, 2.08, -42.15], 2, 9.52, 8.69, 8.72],
        [cloth, [51.36, 2.65, -42.22], 2, 15.19, 9.68, 9.74],
        [cinder, [52.31, 2.52, -42.09], 6, 6.38, 3.35, 4.72],
        [pall, [47.28, 2.59, -42.28], 7, 2.2, 5.72, 3.41],
        [grey, [49.56, 2.51, -42.15], 6, 17.93, 19.9, 16.69],
        [vanguard, [45.26, 2.56, -42.11], 5, 10.85, 12.85, 9.18],
      ]) {
        const quay = {
          cpu: true,
          scene: new T.Scene(),
          paints: [],
          cast: [],
          animate: [],
          uniforms: { t: { value: 0 } },
          block() {},
        }
        build(quay)
        const race = new Playback(2, rate * 23, rate)
        const listen = orchestra(quay, race, race.destination, buffer)
        cam.position.set(...ear)
        cam.rotation.set(0, 0, 0)
        const pose = (t) => {
          quay.uniforms.t.value = t
          for (const update of quay.animate) update(t)
          quay.scene.updateMatrixWorld()
          listen(cam, true)
        }
        let fired = 0
        AudioBufferSourceNode.prototype.start = function (...args) {
          fired++
          return start.apply(this, args)
        }
        pose(0)
        const beats = Array.from({ length: 459 }, (_, i) => race.suspend((i + 1) / 20))
        const wash = race.startRendering()
        for (const [i, wait] of beats.entries()) {
          await wait
          pose(Math.min((i + 1) / 20, 21.8))
          await race.resume()
        }
        const rendered = await wash
        AudioBufferSourceNode.prototype.start = start
        const energy = (t) =>
          [0, 1].map((channel) => {
            const samples = rendered.getChannelData(channel).subarray(t * rate, (t + 0.24) * rate)
            return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
          })
        const left = energy(fromLeft),
          right = energy(fromRight)
        if (
          fired !== expected ||
          left[0] <= left[1] ||
          right[0] >= right[1] ||
          energy(voice)[1] < 0.00001 ||
          Math.max(...energy(22.65)) > 0.00001
        )
          throw Error(
            build.name + ' stereo ' + JSON.stringify({ fired, left, right, voice: energy(voice) })
          )
      }
      // The swimmer's stroke is generated at audio rate. It can have a
      // timed cue without a corresponding segment in the recorded atlas.
      const pool = new Playback(2, rate * 3, rate)
      const water = { scene: new T.Scene(), cast: [], uniforms: { t: { value: 0 } } }
      const hand = new T.Group()
      water.scene.add(hand)
      hand.userData.foley = {
        key: 'test/stroke',
        profile: ['sluice', 5, 0.092, 0.8, 1.51],
        cue: [0.8, 0.21],
      }
      const stroke = orchestra(water, pool, pool.destination, buffer)
      const bankEye = new T.PerspectiveCamera()
      const frames = Array.from({ length: 57 }, (_, i) => pool.suspend((i + 1) * 0.05))
      const poolTrack = pool.startRendering()
      for (const [i, frame] of frames.entries()) {
        await frame
        hand.position.set(i < 15 ? -1.5 : 1.5, 0, i < 30 ? -0.3 : -8)
        hand.updateMatrixWorld()
        water.uniforms.t.value = i * 0.05
        stroke(bankEye, true)
        stroke(bankEye, true)
        await pool.resume()
      }
      const splashes = await poolTrack
      const level = (channel, start) => {
        const signal = splashes
          .getChannelData(channel)
          .subarray(Math.round(rate * start), Math.round(rate * (start + 0.36)))
        return Math.sqrt(signal.reduce((sum, v) => sum + v * v, 0) / signal.length)
      }
      for (const [side, at] of [
        [0, 0.27],
        [1, 1.07],
      ]) {
        const direct = level(side, at)
        if (direct < 0.00015 || direct < 4 * level(1 - side, at) || level(side, at + 1.6) > 0.000001)
          throw Error('Stroke did not follow the hand at ' + at)
      }
      const channels = [result.getChannelData(0), result.getChannelData(1)]
      const rms = (a, b) =>
        channels.map((c) =>
          Math.sqrt(c.subarray(a * rate, b * rate).reduce((n, x) => n + x * x, 0) / ((b - a) * rate))
        )
      return {
        left: rms(0, 1),
        right: rms(1.7, 2.72),
        distance: rms(3.68, 4.76),
        music: rms(5.14, 15),
        quiet: rms(4, 4.6),
        events,
        peak: channels.map((c) => c.reduce((n, x) => Math.max(n, Math.abs(x)), 0)),
        segments: Object.keys(cuts).length,
        response,
      }
    }
  )
  console.log({ left, right, distance, music, quiet, events, peak, segments, response })
  assert(left[0] > 0.001 && left[0] > 4 * left[1])
  assert(right[1] > 0.001 && right[1] > 4 * right[0])
  assert(distance.every((x) => x < 0.0001))
  assert(music.every((x) => x > 0.001))
  assert(Object.values(response).every((x) => x > 0.6 && x <= 1))
  assert.equal(events.filter((k) => k === 'warble').length, 1)
  assert(events.includes('laugh'))
  assert(peak.every((x) => x < 1))
  for (const key of ['harp', 'wheel', 'lute', 'reed', 'groan', 'drum']) assert(events.includes(key), key)
} finally {
  await browser.close()
  await server.close()
}
