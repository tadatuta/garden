import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'

// Scene entry modules are just the finishing pass. Include the builders
// and local integration tests that produce the rest of each neighbourhood.
// Scripts with a --full switch are run in both resolutions. The others
// already exercise both internally or only have one mode.
export const groups = {
  horizon: ['ranges distant eden land descent', 'eden-sky eden-spires terrain descent'],
  animals: ['eden bestiary marsh/index', 'bestiary pool shore-birds eden-ridge'],
  source: ['pond/inlet pond/springBlue tawny ../wings', 'eden-flow eden-inlet eden-owl'],
  creation: ['creation', 'eden-adam eden-eve eden-humanforge eden-meeting seats eden-glade eden-bank eden-tree'],
  crystal: ['towers skyRiders rosePalace roseFigures westShoal westFish', 'garden rosePalace westShoal'],
  rivers: [
    '../towers falls wellsprings azureBud thornPalace moonPalace riverNiche riverBalcony riverSwimmers riverCrescent riverBathers towerFigures moonFigures thornFigures budFigures riverGlass shoreCircle shoreDeer hillFriends eastRiver eastKnight eastBank',
    'eden-flow framing riverFountain riverBalcony riverNiche riverCrescent riverSwimmers riverBathers shoreCircle shoreDeer hillFriends eastRiver springs azureBud thornPalace moonPalace',
  ],
  circle: [
    'carousel train/index swimming westAudience',
    'skyRiders parade bathing withers levade azure westAudience westDome westCrawler westHanger westLongbill westHare westRed westRunner',
  ],
  spiral: ['carousel spiral litter', 'litter porters'],
  rookery: ['../cove/index fruits', 'birds coveSupports berry-gap'],
  fruit: ['fruits ../cove/shallows', 'garden'],
  egg: ['fruits eggshell', 'egg'],
  mussel: ['fruits', 'mussel'],
  dew: ['fruits ../cove/shallows', 'mouse'],
  amber: ['garden amberHouse', 'amber amberArchitecture'],
  nightbird: ['garden nightOwl', 'nightbird'],
  blue: [
    'garden redTent',
    'redTent blue vessel blueLeft lawnPair roseShell grapeBank leftEdge westAudience',
  ],
  strawberry: ['garden', 'garden cast humanforge/head-test humanforge/hand-test humanforge/span-test'],
  cave: ['garden greenGrotto', 'garden greenGrotto'],
  fire: ['city embers/index distantFord', 'arch procession ashbank pinna distantFord skyline rafters'],
  treeman: [
    'hell tavern/index skaters/index ../wings',
    'inn skaters boats lanternCourt shieldCourt ewerCourt blueMass',
  ],
  music: ['hell instruments reedCourt leafChoir', 'choir reeds leaves'],
  throne: ['prince abyss/dais', 'passage judgement dais immersed retinue linen repose'],
  dice: ['hell wagers/game bettors/index', 'wagers hounds charter reversal'],
}
const keys = Object.keys(groups)
const words = (s) => s.split(' ')
const script = (name) => 'tools/' + name + '.mjs'
const world = (module) => join('src/world', module + '.js')
const checks = (key) => words(groups[key][1]).map(script)
const roots = (key) => [
  world('scenes/' + key),
  world('views/' + key),
  ...words(groups[key][0]).map(world),
  ...checks(key),
]
const imports = new Map()

// Walk actual ES imports and re-exports. Keep missing files as dependencies
// so deleting a referenced module still schedules a check.
export function dependencies(entries) {
  const seen = new Set(entries)
  for (const file of seen) {
    if (!imports.has(file)) {
      const refs = []
      if (existsSync(file) && /\.m?js$/.test(file)) {
        const source = readFileSync(file, 'utf8')
        // Relative imports in the game have literal paths and extensions.
        // Include dynamic imports with literal paths too.
        for (const [, path] of source.matchAll(/['"](\.{1,2}\/[^'"\s]+\.m?js)['"]/g))
          refs.push(join(dirname(file), path))
      }
      imports.set(file, refs)
    }
    for (const ref of imports.get(file)) seen.add(ref)
  }
  return seen
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trimEnd()
}

export function changedFiles(base) {
  const ref = base
    ? git('merge-base', 'HEAD', git('rev-parse', '--verify', '--end-of-options', base + '^{commit}'))
    : 'HEAD'
  const diff = (from) => git('diff', '--name-only', '--no-renames', '-z', from, '--').split('\0')
  const files = [
    ...diff(ref),
    ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0'),
  ].filter(Boolean)
  if (!base && !files.length) {
    const parent = git('rev-list', '--parents', '-1', 'HEAD').split(' ')[1]
    return (parent ? diff(parent) : git('ls-files', '-z').split('\0')).filter(Boolean)
  }
  return files
}

// A static import of an aggregate builder (hell, fruits, garden, carousel)
// reaches unrelated siblings. Their self-contained leaf directories already
// have an unambiguous owning scene.
const owners = {
  throne: /^(abyss\/|prince\.|judgement\.|pitFlow\.|cycle\.)/,
  circle: /^train\//,
  treeman: /^(tavern|skaters|pipers)\//,
  dice: /^(wagers|bettors)\//,
  music: /^choir\//,
  fire: /^(?:(?:procession|embers)\/(?!ground\.)|(?:pinna|lobe)\.js$)/,
  egg: /^egg[A-Z]/,
  amber: /^amber[A-Z]/,
}
export function affected(files) {
  const selected = new Set()
  const direct = new Map(
    keys.flatMap((key) => ['views', 'scenes'].map((path) => [world(path + '/' + key), key]))
  )
  for (const file of files) {
    if (/^(docs\/|.*\.md$)/.test(file)) continue
    if (direct.has(file)) {
      selected.add(direct.get(file))
      continue
    }
    if (/^src\/world\/owl[A-Z]/.test(file)) {
      selected.add('nightbird')
      selected.add('blue')
      continue
    }
    const owner =
      file.startsWith('src/world/') && Object.keys(owners).find((key) => owners[key].test(file.slice(10)))
    if (owner) {
      selected.add(owner)
      continue
    }
    const matches = keys.filter((key) => dependencies(roots(key)).has(file))
    if (!matches.length) return keys
    for (const key of matches) selected.add(key)
  }
  return [...selected]
}

export function plan(names, { full = false, ci = false } = {}) {
  const commands = new Map()
  for (const key of names) {
    if (!keys.includes(key)) throw Error('Unknown scene ' + key + ' (expected ' + keys.join(', ') + ')')
    function add(...args) {
      const id = args.join(' ')
      if (!commands.has(id)) commands.set(id, { key, args })
    }
    if (!full && key === 'throne') {
      add(script('passage'), '--quick')
      continue
    }
    for (const file of [script('pose-check'), ...(full ? checks(key) : [])]) {
      if (ci && file === script('linen')) continue
      const args = file === script('pose-check') ? [file, key] : [file]
      add(...args)
      if (full && readFileSync(file, 'utf8').includes("'--full'")) add(...args, '--full')
    }
  }
  return [...commands.values()]
}
