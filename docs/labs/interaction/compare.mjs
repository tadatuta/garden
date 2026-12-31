import { exchange, end, takeAt, releaseAt } from './exchange.mjs'
import { faceSignals } from './faces.mjs'
export const hz = 60,
  callStep = 51,
  give = takeAt * hz,
  drop = releaseAt * hz,
  last = end * hz
const header = 'engine,step,owner,x,y,z,impact,refused,seconds,yaw0,yaw1'
const fields = header.split(',')
export const flightMs = (step) => ((step - drop + 1) * 1000) / hz
export const csv = (rows) =>
  header + '\n' + rows.map((row) => fields.map((key) => row[key]).join(',')).join('\n') + '\n'

// A separate, uninterrupted run is independent of scrubbing, user input,
// blocked steps, pauses and the browser's display refresh rate.
export function reference(refuse = false) {
  const game = exchange(true)
  try {
    if (refuse) game.reset(true)
    const rows = []
    for (let step = 0; step <= last; step++) {
      if (step) game.advance(faceSignals((step - callStep) / hz))
      const { x, y, z } = game.fruit,
        state = game.state()
      rows.push({
        engine: 'Rapier',
        step,
        owner: state.context.owner ?? state.value,
        x,
        y,
        z,
        impact: game.impact,
        refused: Number(refuse),
        seconds: game.time,
        yaw0: game.pair[0].expression.turn,
        yaw1: game.pair[1].expression.turn,
      })
    }
    return rows
  } finally {
    game.dispose()
    for (const a of game.pair) a.o.geometry.dispose()
  }
}

export const limit = 256 * 1024
export function readChaos(text) {
  const fail = (why) => {
    throw new Error(why + ' Выберите GardenTrial.csv или GardenDecline.csv из Saved.')
  }
  if (text.length > limit) fail('Файл слишком большой.')
  const lines = text.trim().split(/\r?\n/)
  if (lines.shift() !== header || lines.length !== last + 1) fail('Нужен полный отчёт UE из 571 кадра.')
  let refused,
    hit = 0
  const rows = lines.map((line, i) => {
    const cells = line.split(',')
    if (cells[0] !== 'Chaos' || cells.length !== fields.length || cells.some((c) => !c.trim()))
      fail('Неверный формат Unreal.')
    const row = {}
    for (const [k, key] of fields.entries()) {
      if (key === 'engine' || key === 'owner') row[key] = cells[k]
      else {
        row[key] = Number(cells[k])
        if (!Number.isFinite(row[key])) fail('Некорректное число в кадре ' + i + '.')
      }
    }
    refused ??= row.refused
    if (
      ![0, 1].includes(refused) ||
      row.refused !== refused ||
      row.step !== i ||
      Math.abs(row.seconds - i / hz) > 0.00001
    )
      fail('Нарушен порядок кадров.')
    if (
      Math.max(Math.abs(row.x), Math.abs(row.y), Math.abs(row.z)) > 100 ||
      Math.max(Math.abs(row.yaw0), Math.abs(row.yaw1)) > Math.PI
    )
      fail('Координаты вне сцены.')
    if (!hit && row.impact) {
      if (refused || row.impact !== i || i < drop) fail('Неверный момент удара.')
      hit = i
    }
    const owner = refused || i < give ? 'carrier' : i < drop ? 'visitor' : hit ? 'landed' : 'falling'
    if (row.owner !== owner || row.impact !== hit) fail('Неверная последовательность контактов.')
    return row
  })
  if (!refused && !hit) fail('В этом дубле нет удара о землю.')
  return rows
}

export function compare(base, other) {
  if (base[0].refused !== other[0].refused) throw new Error('Нужны два дубля одного сценария.')
  const distances = base.map(({ x, y, z }, i) =>
    Math.hypot(x - other[i].x, y - other[i].y, z - other[i].z)
  )
  const bound = base[0].refused ? last + 1 : drop
  const before = Math.max(...distances.slice(0, bound))
  const yaw =
    (Math.max(
      ...base
        .slice(0, bound)
        .map((r, i) => Math.max(Math.abs(r.yaw0 - other[i].yaw0), Math.abs(r.yaw1 - other[i].yaw1)))
    ) *
      180) /
    Math.PI
  return {
    before,
    yaw,
    final: distances[last],
    maximum: Math.max(...distances),
    differenceMs: ((other[last].impact - base[last].impact) * 1000) / hz,
  }
}
