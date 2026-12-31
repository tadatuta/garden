import { showPair } from './pair.js'
import { createActor } from 'xstate'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'
import rigFile from './grip.glb?url&inline'
import { interaction, route, blocked, run, point, report } from './study.mjs'
const $ = (s) => document.querySelector(s)
const frame = $('#frame'),
  stage = document.createElement('canvas')
stage.width = 1080
stage.height = 730
const c = stage.getContext('2d')
const ink = '#24443d',
  rust = '#983a2f',
  gold = '#c08439'
const stat = (value, txt) => {
  if ($('#stat').textContent !== value) $('#stat').textContent = value
  if ($('#note').textContent !== txt) $('#note').textContent = txt
}
function line(path, color = ink, w = 2, dash = []) {
  c.beginPath()
  for (const [x, y] of path) c.lineTo(x, y)
  c.strokeStyle = color
  c.lineWidth = w
  c.setLineDash(dash)
  c.stroke()
  c.setLineDash([])
}
function dot(x, y, r, fill = ink) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
}
function label(s, x, y, col = ink, size = 23, align = 'center') {
  c.font = size + 'px Text, sans-serif'
  c.textAlign = align
  c.fillStyle = col
  c.fillText(s, x, y)
}
function fruit(x, y, r) {
  const g = c.createRadialGradient(x - 0.35 * r, y - 0.32 * r, 2, x, y, r)
  g.addColorStop(0, '#ef9a71')
  g.addColorStop(0.37, '#d6593c')
  g.addColorStop(0.85, '#a02b25')
  g.addColorStop(1, '#692b24')
  dot(x, y, r, g)
  line(
    [
      [x, y - r * 0.78],
      [x + r * 0.08, y - r * 1.44],
      [x + r * 0.45, y - r * 1.88],
    ],
    '#524120',
    Math.max(3, r * 0.09)
  )
  c.beginPath()
  c.ellipse(x + r * 0.46, y - r * 1.56, r * 0.46, r * 0.16, -0.35, 0, 7)
  c.fillStyle = '#426033'
  c.fill()
}
function canvas() {
  c.fillStyle = '#e9e6d4'
  c.fillRect(0, 0, 1080, 730)
  for (let j = 1; j < 38; j++)
    line(
      [
        [0, j * 20],
        [1080, j * 20],
      ],
      '#88765913',
      1
    )
}
const project = ([x, , z]) => [540 + x * 102, 365 + z * 85]
const length = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
function follow(dist) {
  for (let j = 1; j < route.length; j++) {
    const a = route[j - 1],
      b = route[j],
      d = length(a, b)
    if (dist <= d) return a.map((v, i) => v + ((b[i] - v) * dist) / d)
    dist -= d
  }
  return route.at(-1)
}
const format = (n) => n.toFixed(2).replace('.', ',')
const tests = {
  pair: [
    'Встреча',
    'Three.js · Rapier',
    'Встреча в саду',
    'Поверните сцену пальцем или мышью. Приближайте двумя пальцами или колесом. Коснитесь фигур, чтобы они заметили вас.',
    showPair,
    'custom',
    'exchange.mjs',
  ],
  route: [
    'Обход',
    'Navcat · Rapier',
    'Путь у кавалькады',
    'Проход по рельефу сада. Между точками шесть метров. Закройте проход, чтобы проверить, согласится ли персонаж на недостижимую цель.',
    () => {
      let wall = false
      const flip = button('Закрыть проход', () => {
        wall = !wall
        flip.textContent = wall ? 'Открыть проход' : 'Закрыть проход'
        replay()
      })
      const map = document.createElement('canvas')
      map.width = 1080
      map.height = 730
      const m = map.getContext('2d')
      for (let i = 0; i < 1080; i += 5)
        for (let j = 0; j < 730; j += 5) {
          let h = point((i - 540) / 102, (j - 365) / 85)[1]
          m.fillStyle = 'hsl(' + (80 + 16 * h) + ' 25% ' + (82 - 9 * h) + '%)'
          m.fillRect(i, j, 5, 5)
        }
      for (let j = 0; j <= 762; j += 32) {
        const pts = []
        for (let i = 0; i <= 1100; i += 10)
          pts.push([i, j - 51 * (point((i - 540) / 102, (j - 365) / 85)[1] - 0.6)])
        line(pts, '#365c4630', 1.4)
      }
      m.drawImage(stage, 0, 0)
      return (t) => {
        c.drawImage(map, 0, 0)
        const top = wall ? 0 : 263
        c.fillStyle = '#695635'
        c.fillRect(479, top, 122, 730 - top * 2)
        for (let i = top + 4; i < 730 - top; i += 26)
          line(
            [
              [483, i],
              [597, i],
            ],
            '#eed0a777',
            2
          )
        line(
          [
            [234, 365],
            [846, 365],
          ],
          '#fff9df',
          3,
          [7, 8]
        )
        const d = wall ? 0 : report.routeMetres * t
        if (!wall) line(route.map(project), ink, 6)
        dot(234, 365, 12)
        dot(846, 365, 12)
        label('Старт', 234, 427)
        label('Цель', 846, 427)
        const [x, y] = project(follow(d))
        dot(x, y, 31, '#fff7dd')
        fruit(x, y, 22)
        label(wall ? 'Путь перекрыт' : format(d) + ' м', 540, 669, wall ? '#fff7dd' : ink, 26)
        status(wall ? 'Нет пути · резерв снят' : 'Маршрут найден')
        stat(
          wall && blocked === null ? 'Цель недоступна' : format(report.routeMetres) + ' м в обход',
          wall
            ? 'Частичный маршрут отклонён. Откройте проход, чтобы снова запустить движение.'
            : 'Капсула радиусом 30 см проходит мимо преграды. Показана проекция маршрута сверху.'
        )
      }
    },
  ],
  grip: [
    'Хват',
    'XState',
    'Из рук в руки',
    'Два претендента и один плод. Сблизьте руки, передайте плод и попробуйте отдать его обратно.',
    () => {
      const a = createActor(interaction).start()
      a.send({ type: 'CLAIM', by: 'carrier', route })
      a.send({ type: 'TOUCH', by: 'carrier', gap: 0 })
      let message = 'Плод у первого участника'
      const gap = () => 0.2 * (1 - progress),
        owner = () => a.getSnapshot().context.owner
      button('Передать', () => {
        let by = owner()
        a.send({ type: 'GIVE', by, to: by === 'carrier' ? 'visitor' : 'carrier', gap: gap() })
        message = owner() === by ? 'Слишком далеко' : 'Передача состоялась'
      })
      button('Сблизить', () => {
        progress = 1
        message = 'Обе руки у плода'
      })
      button('Развести', () => {
        progress = 0
        message = 'Руки разошлись'
      })
      button('Взять без согласия', () => {
        a.send({ type: 'CLAIM', by: owner() === 'carrier' ? 'visitor' : 'carrier', route })
        message = 'Занятый плод защищён'
      })
      return () => {
        const d = gap() * 900,
          x = owner() === 'carrier' ? 540 - d : 540 + d
        for (const side of [-1, 1]) {
          const end = 540 + side * d,
            base = 540 + side * 480
          const active = side < 0 === (owner() === 'carrier')
          line(
            [
              [base, 500],
              [end + side * 140, 438],
              [end + side * 54, 396],
            ],
            active ? ink : '#998869',
            24
          )
          for (let j = 0; j < 4; j++)
            line(
              [
                [end + side * 82, 378 + j * 10],
                [end + side * (25 + j * 5), 405 + j * 6],
                [end + side * 8, 393 + j * 7],
              ],
              active ? ink : '#998869',
              7
            )
          dot(end, 395, 7)
          label(side < 0 ? 'Несущий' : 'Встречный', base - side * 100, 568, active ? ink : '#77684f', 29)
        }
        fruit(x, 330, 70)
        label(message, 540, 139, rust, 32)
        status('Допуск менее 3 см')
        stat(
          'Зазор ' + format(gap() * 100) + ' см',
          owner() === 'carrier'
            ? 'Владелец — несущий. Даже второй запрос на захват не меняет владельца.'
            : 'Плод у встречного. Первый участник больше не может отпустить его.'
        )
      }
    },
    'manual',
  ],
  fall: [
    'Падение',
    'Rapier · 60 Гц',
    'Момент удара',
    'Остановите падение или проведите по шкале. На диаграмме время замедлено в шесть раз. Сравните два расчёта с паузой и без неё.',
    () => {
      let path = [],
        frozen = false
      function calc() {
        path = []
        const impact = run(frozen, path).impact
        stat(
          'Шаг ' + impact.tick + ' · ' + Math.round((impact.tick / 60) * 1000) + ' мс',
          'Одно событие контакта. ' +
            (frozen
              ? 'После шестого шага пропущены 90 кадров. Координаты удара совпали.'
              : 'Высота отпускания — один метр, радиус плода — 8 см.')
        )
      }
      calc()
      const b = button('Добавить паузу', () => {
        frozen = !frozen
        calc()
        b.textContent = frozen ? 'Без паузы' : 'Добавить паузу'
        replay()
      })
      return (t) => {
        const i = Math.round(t * (path.length - 1)),
          y = (p) => 593 - (p.y - point(p.x, p.z)[1]) * 420
        line(
          [
            [58, 593],
            [1022, 593],
          ],
          ink,
          4
        )
        line(
          [
            [245, 148],
            [245, 593],
          ],
          ink,
          2,
          [5, 8]
        )
        for (let j = 0; j <= 4; j++) label(100 - j * 25 + ' см', 189, 182 + j * 105, ink, 21)
        line(
          path.map((p, j) => [500 + j * 8, y(p)]),
          '#ba8d69',
          3,
          [6, 7]
        )
        line(
          [
            [500, 627],
            [972, 627],
          ],
          ink,
          2
        )
        label('0 с', 500, 670)
        label('1 с', 972, 670)
        dot(500 + i * 8, y(path[i]), 9, rust)
        fruit(335, y(path[i]), 34)
        status('Шаг ' + (i + 1) + ' / 60')
        if (i + 1 >= report.impact.tick) label('Касание', 702, 274, rust, 34)
      }
    },
  ],
  rig: [
    'Скелет',
    'Blender → glTF → Three.js',
    'Точка хвата',
    'Поверните запястье. Красная метка связана с костью в исходном GLB. Линии показывают деформацию пробной сетки.',
    async () => {
      const { scene } = await new GLTFLoader().loadAsync(rigFile)
      const bone = scene.getObjectByName('Wrist'),
        mark = scene.getObjectByName('Grip'),
        mesh = scene.getObjectByName('TestSkin')
      if (mark.parent !== bone || mark.userData.slot !== 'fruit' || mesh.morphTargetDictionary.Flex !== 0)
        throw Error('Не удалось прочитать привязку')
      const weights = mesh.geometry.attributes.skinWeight
      const start = bone.quaternion.clone(),
        q = new Vector3()
      let flex = false
      const b = button('Включить сгиб', () => {
        flex = !flex
        b.textContent = flex ? 'Выключить сгиб' : 'Включить сгиб'
      })
      const download = document.createElement('a')
      download.href = rigFile
      download.download = 'grip.glb'
      download.textContent = 'Скачать GLB'
      $('.actions').append(download)
      return (t) => {
        bone.quaternion.copy(start)
        bone.rotateZ((t * Math.PI) / 4)
        scene.updateMatrixWorld()
        mesh.morphTargetInfluences[0] = Number(flex)
        const pt = (v) => [535 + (v.x + v.z * 0.53) * 1230, 565 - (v.y - 1 + v.z * 0.17) * 1230]
        const base = pt(bone.getWorldPosition(q)),
          end = pt(mark.getWorldPosition(q))
        line([base, pt(bone.localToWorld(new Vector3(0, 0.3, 0))), end], ink, 10)
        const ids = mesh.geometry.index
        for (let i = 0; i < ids.count; i += 3) {
          const face = [0, 1, 2, 0].map((j) => pt(mesh.getVertexPosition(ids.getX(i + j), q)))
          line(face, '#725529', 2)
        }
        dot(...base, 12)
        dot(...end, 16, rust)
        label('Grip', end[0] + 34, end[1] + 8, rust, 26, 'left')
        status('Запястье · ' + Math.round(t * 45) + '°')
        stat(
          [weights.getX(0), weights.getY(0), weights.getZ(0)]
            .map((x) => Math.round(x * 100) + ' %')
            .join(' · '),
          'Три веса на вершину. Данные загружены из экспортированной модели. Сгиб изменяет одну вершину.'
        )
      }
    },
    'manual',
  ],
  size: [
    'Размер',
    'Vite · gzip',
    'Цена навигации',
    'Сравнение трёх отдельных сборок. Переключите расчёт, чтобы оценить выигрыш от подготовки сетки заранее.',
    () => {
      let all = true
      const { states, query, generationAndQuery: both } = __LAB_SIZES__
      const b = button('Подготовить заранее', () => {
        all = !all
        b.textContent = all ? 'Подготовить заранее' : 'Вернуть генератор'
      })
      return () => {
        ;[
          ['Поведение · XState', states],
          ['Поиск пути · Navcat', query],
          ['Поиск и построение сетки', both],
        ].forEach(([s, n], j) => {
          const y = 162 + 164 * j
          label(s, 80, y, ink, 27, 'left')
          c.fillStyle = '#d3d2bf'
          c.fillRect(80, y + 27, 918, 50)
          c.fillStyle = j === 0 ? gold : j === (all ? 2 : 1) ? ink : '#a0ad94'
          c.fillRect(80, y + 27, (918 * n) / both, 50)
          label(format(n / 1024) + ' КиБ', 998, y, ink, 25, 'right')
        })
        status('Результаты сборки')
        stat(
          format((all ? both : query) / 1024) + ' КиБ',
          'Только функции навигации. Экономия при подготовке заранее — ' +
            format((both - query) / 1024) +
            ' КиБ. Данные сетки и игра в расчёт не входят.'
        )
      }
    },
    'static',
    'size.mjs',
  ],
}
function button(text, fn) {
  const b = document.createElement('button')
  b.textContent = text
  b.onclick = fn
  $('.actions').append(b)
  return b
}
function status(text) {
  if ($('#overlay').textContent !== text) $('#overlay').textContent = text
}
let dirty = true
document.addEventListener('click', () => (dirty = true))
document.fonts.ready.then(() => (dirty = true))
let progress = 0,
  playing = false,
  draw,
  serial = 0,
  last = 0,
  dispose
function replay() {
  progress = 0
  playing = true
}
function toggle() {
  if (progress === 1) replay()
  else playing = !playing
}
$('#play').onclick = toggle
$('#reset').onclick = replay
$('input').oninput = (e) => {
  playing = false
  progress = e.target.value / 1000
  dirty = true
}
$('#full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : frame.requestFullscreen()
if (!frame.requestFullscreen) $('#full').hidden = true
async function change() {
  const id = ++serial
  dispose?.()
  dispose = undefined
  draw = null
  const key = Object.hasOwn(tests, location.hash.slice(1))
    ? location.hash.slice(1)
    : Object.keys(tests)[0]
  const [title, tech, name, desc, init, mode, source] = tests[key]
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + key) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  $('#eyebrow').textContent = tech
  $('h1').textContent = name
  $('#desc').textContent = desc
  $('#fail').textContent = ''
  $('.actions').replaceChildren()
  $('#source').href =
    'https://github.com/tadatuta/garden/blob/main/docs/labs/interaction/' +
    (source || (key === 'rig' ? 'rig.mjs' : 'study.mjs'))
  stat('', '')
  frame.querySelector('canvas')?.remove()
  $('.track').hidden = mode === 'static' || mode === 'custom'
  $('#play').hidden = $('#reset').hidden = mode === 'manual'
  progress = 0
  last = performance.now()
  playing = !mode
  if (mode !== 'custom') {
    frame.prepend(stage)
    canvas()
  }
  const result = await init({ button, status, stat, frame })
  if (id !== serial) {
    result.dispose?.()
    return
  }
  $('.actions button')?.classList.add('primary')
  draw = result
  dispose = result.dispose
  dirty = true
  document.body.dataset.ready = key
}
function loop(ts) {
  const delta = Math.max(0, Math.min(stage.isConnected ? 0.06 : 0.25, (ts - last) / 1000))
  last = ts
  if (draw && (dirty || playing || !stage.isConnected)) {
    dirty = false
    if (playing) {
      progress = Math.min(1, progress + delta / 6)
      if (progress === 1) playing = false
    }
    $('input').value = Math.round(progress * 1000)
    $('#play').textContent = playing ? 'Пауза' : progress === 1 ? 'Повторить' : 'Дальше'
    if (stage.isConnected) canvas()
    draw(progress, delta)
  }
  requestAnimationFrame(loop)
}
for (const [key, [title]] of Object.entries(tests)) {
  const a = document.createElement('a')
  a.href = '#' + key
  a.textContent = title
  $('nav').append(a)
}
window.addEventListener('hashchange', change)
await change()
requestAnimationFrame(loop)
