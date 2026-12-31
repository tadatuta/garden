import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { individualVertex } from '../../../src/world/individuality.js'
import { vertexRig } from '../../../src/world/rig.js'
import { exchange, pose, end, takeAt, releaseAt } from './exchange.mjs'
import { callStep, hz } from './compare.mjs'
import { inspection } from './inspection.js'
import { faceSignals } from './faces.mjs'
import { apple, meadow } from './meadow.mjs'

function paint(actor, world, t) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: actor ? { ARTICULATED: 1, JOINT_COUNT: 32 } : world ? { LAND: 1 } : {},
    uniforms: {
      bones: { value: actor?.b },
      tm: t,
      feet: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()] },
      fruit: { value: new T.Vector3() },
    },
    vertexShader: `
  attribute vec3 color;
  attribute vec3 art;
  attribute float wind;
  varying vec3 pigment, surface,normalW,localP;
  uniform float tm;
  ${vertexRig}
  ${individualVertex}
  void main(){
   vec3 local=position; vec3 n=normal; pigment=color;
   #ifdef ARTICULATED
    mat4 bindPose=deformation();
    local=(bindPose*vec4(individualShape(position),1.)).xyz;
    n=mat3(bindPose)*normal;
    pigment=individualDye(color,art.z);
   #endif
   #ifdef LAND
    local.x+=wind*sin(tm*1.6+local.x+1.7*local.z);
   #endif
   localP=position;
   surface=(modelMatrix*vec4(local,1.)).xyz;
   normalW=normalize(mat3(modelMatrix)*n);
   gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
  }`,
    fragmentShader: `
  varying vec3 pigment,surface,normalW,localP;
  uniform vec3 feet[4],fruit;
  float brush(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
  void main(){
    vec3 view=normalize(cameraPosition-surface);
    vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
    float ndl=dot(n,normalize(vec3(-.56,.77,.38)));
    float sky=.5+.5*n.y;
    float rim=pow(1.-clamp(dot(n,view),0.,1.),3.);
    vec3 c=pigment*(vec3(.786,.76,.733)+.14*sky+vec3(.222,.204,.178)*ndl);
    c+=vec3(.033,.038,.027)+.076*rim*sky;
    c*=1.-.092*rim;
    #ifdef LAND
    for(int i=0;i<4;i++){
      vec3 d=surface-feet[i];
      c*=1.-.36*exp(-dot(d,d)*23.);
      d.xz-=vec2(.24,-.09);
      c*=1.-.146*exp(-dot(d.xz*vec2(.42,1.),d.xz*vec2(.42,1.))*8.-8.*d.y*d.y);
    }
    vec3 d=surface-fruit;
    c*=1.-.67*exp(-dot(d.xz,d.xz)*48.-abs(d.y)*4.);
    #endif
    #ifdef ARTICULATED
      c*=1.-.24*exp(-abs(length(surface-fruit)-.10)*25.);
    #endif
    float grain=brush(floor(gl_FragCoord.xy))-.5;
    float glaze=sin(localP.x*223.+28.*localP.y+sin(98.*localP.z));
    c+=.024*grain+.007*glaze;
    float haze=1.-exp(-.00082*pow(max(0.,distance(cameraPosition,surface)-3.),2.));
    gl_FragColor=vec4(mix(c,vec3(.83,.866,.783),haze),1.);
  }`,
  })
}
const names = ['Общий план', 'У ладоней', 'С другой стороны', 'Лица']
const views = [
  [
    [0.24, 2.59, 3.37],
    [-0.15, 2.04, 0.06],
  ],
  [
    [-0.35, 2.52, 1.46],
    [0, 2.33, 0.29],
  ],
  [
    [0.52, 2.85, -3.53],
    [0, 2.08, 0.11],
  ],
  [
    [-0.21, 2.78, 1.85],
    [0, 2.52, 0.12],
  ],
]
// Software-only WebGL has to transform the entire scene on the CPU.
// Leave the fruit, palms and facial geometry at their original resolution.
function reduceScenery(g) {
  const indices = g.index.array
  // Keep whole flowers on the near bank. Pruning a thin stem alone would
  // leave the head in the air.
  const near = [],
    far = [],
    p = g.attributes.position
  for (let i = 0; i < indices.length; i += 3) {
    const j = indices[i]
    const out = Math.abs(p.getX(j)) < 6 && Math.abs(p.getZ(j)) < 5 ? near : far
    out.push(j, indices[i + 1], indices[i + 2])
  }
  const [reduced] = MeshoptSimplifier.simplify(
    new Uint32Array(far),
    g.attributes.position.array,
    3,
    3 * Math.floor((far.length * 0.18) / 3),
    0.045,
    ['ErrorAbsolute', 'Permissive', 'Prune']
  )
  if (reduced.length) {
    const result = new Uint32Array(near.length + reduced.length)
    result.set(near)
    result.set(reduced, near.length)
    g.setIndex(new T.BufferAttribute(result, 1))
  }
}

await MeshoptSimplifier.ready

export function showPair({ frame, button, status, stat }) {
  const q = new URLSearchParams(location.search)
  const compareMode = q.get('compare') === '1'
  const defaultCall = compareMode ? callStep / hz : -10
  const renderer = new T.WebGLRenderer({
    antialias: !matchMedia('(max-width: 650px)').matches,
    alpha: true,
  })
  const canvas = renderer.domElement
  canvas.style.touchAction = 'none'
  canvas.style.background = 'linear-gradient(#72b2c3,#dce0c5 49%,#cfcd94)'
  canvas.setAttribute('aria-label', 'Передача плода между двумя обитателями сада')
  frame.prepend(canvas)
  const gl = renderer.getContext(),
    dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const software = dbg && /swiftshader|llvmpipe/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
  const lite = software || matchMedia('(pointer:coarse)').matches
  const game = exchange(lite)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.035, 90)
  const controls = new OrbitControls(camera, canvas)
  controls.minDistance = 0.45
  controls.maxDistance = 5.5
  controls.enablePan = false
  controls.maxPolarAngle = Math.PI * 0.535
  controls.minPolarAngle = 0.26
  let view = 0
  function frameAt(i) {
    view = i
    // The low bounce and the first step both have to fit the establishing shot.
    camera.fov = i === 0 ? 42 : 36
    camera.updateProjectionMatrix()
    canvas.setAttribute('aria-label', 'Передача плода. ' + names[i])
    const [pos, target] = views[i]
    controls.target.fromArray(target)
    camera.position.fromArray(pos)
    controls.update()
  }
  frameAt(view)
  let paintNeeded = true
  controls.addEventListener('change', () => (paintNeeded = true))
  const resize = new ResizeObserver(() => {
    const w = frame.clientWidth,
      h = frame.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(
      Math.min(1.75, devicePixelRatio, Math.sqrt((software ? 195000 : 1300000) / (w * h)))
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    paintNeeded = true
  })
  resize.observe(frame)
  const lawn = meadow(lite),
    fruit = apple()
  if (software && MeshoptSimplifier.supported) reduceScenery(lawn.geometry)
  const tm = { value: 0 }
  for (const o of [lawn, fruit, ...game.pair.map((a) => a.o)]) {
    o.material = paint(o.actor, o === lawn, tm)
    scene.add(o)
  }
  let paused = false,
    waiting = false,
    called = defaultCall,
    elapsed = 0,
    accum = 0,
    lastStatus = '',
    heard = false,
    near = false,
    declined = false
  let audio
  const play = button('Пауза', () => {
    if (game.time >= end) {
      reset(declined)
      return
    }
    paintNeeded = true
    paused = !paused
    play.textContent = paused ? 'Продолжить' : 'Пауза'
  })
  const cycle = button('Сменить ракурс', () => frameAt((view + 1) % views.length))
  function notice() {
    called = elapsed
    paintNeeded = true
  }
  const call = button('Привлечь взгляд', () => {
    if (game.time >= end) reset()
    paused = false
    notice()
  })
  const block = button('Занять проход', () => {
    if (game.time > 1.5 || game.time >= end) reset()
    waiting = !waiting
    paused = false
    notice()
    block.textContent = waiting ? 'Отойти' : 'Занять проход'
  })
  const refuse = button('Не принять плод', () => reset(true))
  const restart = button('Сначала', () => reset())
  function reset(miss = false) {
    declined = miss
    near = false
    game.reset(miss)
    elapsed = accum = 0
    called = defaultCall
    heard = false
    paused = false
    waiting = false
    lastStatus = ''
    play.textContent = 'Пауза'
    block.textContent = 'Занять проход'
    paintNeeded = true
  }
  // A short, nonverbal impact. The audio context is created only on a gesture.
  function enable() {
    if (!window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  }
  function sound() {
    if (!audio || audio.state !== 'running') return
    const dur = 0.13,
      len = Math.floor(audio.sampleRate * dur),
      buf = audio.createBuffer(1, len, audio.sampleRate),
      d = buf.getChannelData(0)
    let low = 0
    for (let i = 0; i < len; i++) {
      const t = i / audio.sampleRate
      low += 0.08 * (Math.random() - 0.5 - low)
      d[i] = (0.35 * low + 0.095 * Math.sin((780 - 1800 * t) * t)) * Math.exp(-36 * t)
    }
    const s = audio.createBufferSource()
    s.buffer = buf
    s.connect(audio.destination)
    s.start()
  }
  const host = frame.closest('main')
  host.addEventListener('pointerdown', enable)
  let origin
  canvas.onpointerdown = (e) => {
    origin = [e.clientX, e.clientY]
  }
  canvas.onpointerup = (e) => {
    if (origin && Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) < 4 && !paused) notice()
  }
  const hotkeys = { KeyP: play, KeyB: block, KeyC: cycle, KeyN: refuse, KeyR: restart, Space: call }
  const down = new Set()
  const up = (e) => down.delete(e.code)
  const clear = () => down.clear()
  const key = (e) => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target.matches?.('input[type=file],textarea'))
      return
    if (e.code === 'Space' && e.target.matches?.('button:focus-visible,summary:focus-visible')) return
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) down.add(e.code)
    if (Object.hasOwn(hotkeys, e.code)) {
      e.preventDefault()
      enable()
      hotkeys[e.code].click()
    }
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', clear)
  const upAxis = new T.Vector3(0, 1, 0),
    observerTarget = new T.Vector3(0, 2.55, 0.1)
  function draw(_, delta) {
    const step = 1 / 60
    if (down.size) {
      const offset = camera.position.sub(controls.target)
      const arc = (((down.has('KeyA') - down.has('KeyD')) * 68 * Math.PI) / 180) * delta
      const travel = (down.has('KeyS') - down.has('KeyW')) * 1.6 * delta
      offset
        .applyAxisAngle(upAxis, arc)
        .setLength(
          T.MathUtils.clamp(offset.length() + travel, controls.minDistance, controls.maxDistance)
        )
      camera.position.add(controls.target)
      controls.update()
    }
    if (!paused && game.time < end) {
      const range = camera.position.distanceTo(observerTarget)
      if (!near && range < 1.65) {
        near = true
        notice()
      }
      if (range > 2.05) near = false
      accum += delta
      while (accum >= step && game.time < end) {
        accum -= step
        elapsed += step
        const held = waiting && game.time >= 1.5
        const attention = faceSignals(elapsed - called, held)
        if (!held) game.advance(attention, camera.position, elapsed)
        else pose(game.pair, game.time, attention, camera.position, elapsed, declined)
      }
      paintNeeded = true
    }
    if (!paintNeeded) return
    paintNeeded = false
    if (game.impact && !heard) {
      heard = true
      sound()
    }
    tm.value = elapsed
    const u = lawn.material.uniforms
    for (const [i, a] of game.pair.entries())
      for (const [j, l] of a.body.legs.entries()) {
        u.feet.value[i * 2 + j]
          .fromArray(l.ankle)
          .applyMatrix4(a.b[l.thigh + 2])
          .applyMatrix4(a.o.matrixWorld)
      }
    fruit.position.copy(game.fruit)
    u.fruit.value.copy(game.fruit)
    for (const a of game.pair) a.o.material.uniforms.fruit.value.copy(game.fruit)
    fruit.quaternion.copy(game.rotation)
    const held = waiting && game.time >= 1.5
    const done = game.time >= end
    const tag =
      game.missed && !paused && !done
        ? 'Плод у несущего'
        : done
          ? 'Опыт завершён'
          : paused
            ? 'Пауза'
            : held
              ? 'Проход занят'
              : game.impact
                ? 'Касание земли'
                : game.time >= releaseAt
                  ? 'Падение'
                  : game.time >= takeAt
                    ? 'Плод у встречной'
                    : game.time > 2.5
                      ? 'Руки сближаются'
                      : 'Плод у несущего'
    if (lastStatus !== tag) {
      status(tag)
      lastStatus = tag
      play.textContent = done ? 'Повторить' : paused ? 'Продолжить' : 'Пауза'
      stat(
        game.missed
          ? 'Плод остался в руке'
          : game.impact
            ? 'Удар через ' + Math.round(((game.impact - releaseAt * 60 + 1) / 60) * 1000) + ' мс'
            : game.gap != null
              ? 'Плод передан'
              : held
                ? 'Ожидание'
                : 'Передача плода',
        game.missed
          ? 'Встречная убрала руку. Нажмите «Сначала» для обычной передачи.'
          : held
            ? 'Нажмите «Отойти», чтобы открыть путь.'
            : game.impact
              ? 'Падение рассчитано Rapier. Повторите опыт с другой стороны.'
              : 'Сценарий для сравнения движков. Фигуры, мимика и рельеф взяты из сада.'
      )
    }
    const tick = Math.round(game.time * 60)
    panel.update(tick, declined)
    canvas.dataset.tick = String(tick)
    canvas.dataset.owner = game.state().context.owner ?? game.state().value
    renderer.render(scene, camera)
    // Long software raster passes otherwise queue several expensive frames
    // ahead of the input event which should pause or change the camera.
    if (software) gl.finish()
  }
  if (q.get('miss') === '1') reset(true)
  const selected = Number(q.get('camera'))
  if (Number.isInteger(selected) && views[selected]) frameAt(selected)
  function seek(steps, branch) {
    reset(branch)
    for (let i = 0; i < steps; i++) game.advance(faceSignals((i + 1) / hz - called), camera.position)
    elapsed = game.time
    paused = true
    heard = !!game.impact
  }
  const panel = inspection(frame, seek, compareMode)
  if (q.has('time')) seek(T.MathUtils.clamp(Math.round(+q.get('time') * 60) || 0, 0, end * 60), declined)
  draw.dispose = () => {
    panel.dispose()
    resize.disconnect()
    controls.dispose()
    host.removeEventListener('pointerdown', enable)
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', clear)
    audio?.close()
    for (const o of scene.children) {
      o.geometry.dispose()
      o.material.dispose()
    }
    renderer.dispose()
    renderer.forceContextLoss()
    game.dispose()
  }
  return draw
}
