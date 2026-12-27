import { bareback } from './seat.js'
import { bruin, react as pad } from './bruin.js'
import { chalice } from './chalice.js'
import { carryBranches, tread } from './palfreyTree.js'
import { four } from './four.js'
import { trio } from './three.js'
import { camel, react as camelReact } from './camel.js'
import { pod } from './azure.js'
import { storks } from './storks.js'
import { rosy, react as snuffle } from './rosy.js'
import { banded } from './banded.js'
import { spotted, react as spottedReact } from './spotted.js'
import { arch } from './arch.js'
import { lion, react as lionReact } from './lion.js'
import { fisher } from './fisher.js'
import { catchFish } from './catch.js'
import { milk, react as milkReact } from './milk.js'
import { petal } from './petal.js'
import { bud } from './bud.js'
import { flower } from './flower.js'
import { chimera, react as chimeraReact } from './chimera.js'
import { loop } from './loop.js'
import { trail } from './trail.js'
import { fork, react as forkReact } from './fork.js'
import { stoop } from './stoop.js'
import { copper, react as copperReact } from './copper.js'
import { branch } from './branch.js'
import { listener } from './listener.js'
import { roan, react as roanReact } from './roan.js'
import { russet } from './russet.js'
import { razor, react as razorReact } from './razor.js'
import { damson } from './damson.js'
import { clay, react as clayReact } from './clay.js'
import { pome } from './pome.js'
import { crag, react as cragReact } from './crag.js'
import { bent } from './bent.js'
import { chalk, react as chalkReact } from './chalk.js'
import { sway } from './sway.js'
import { topaz } from './topaz.js'
import { Matrix4 } from 'three'
import { bay, react as huff } from './bay.js'
import { bearer } from './bearer.js'
import { carryFish } from './balance.js'
import { tench } from './tench.js'
import { pike } from './pike.js'
import { charcoal, react as neighLow } from './charcoal.js'
import { silk } from './silk.js'
import { ivorySteed, react as neigh } from './ivory.js'
import { front } from './front.js'
import { back } from './back.js'
import { dun, react as bray } from './dun.js'
import { fowler } from './fowler.js'
import { hart, react as call } from './hart.js'
import { reed } from './reed.js'
import { sorrel, react as whinny } from './sorrel.js'
import { cherry } from './cherry.js'
import { tusker, react as grunt } from './tusker.js'
import { mallow } from './mallow.js'
import { sloe } from './sloe.js'
import { pearl, react as thunder } from './pearl.js'
import { keeper } from './keeper.js'
import { peacock } from './peacock.js'
import { ibex, react as bleat } from './ibex.js'
import { bramble } from './bramble.js'
import { meal, react as blow } from './meal.js'
import { tawny } from './tawny.js'
import { fallow, react as answer } from './fallow.js'
import { fawn } from './fawn.js'
import { hazel } from './hazel.js'
import { halcyon } from './halcyon.js'
import { spiral, react as flare } from './spiral.js'
import { blossom } from './blossom.js'
import { flax, react as shy } from './flax.js'
import { petrel } from './petrel.js'
import { slate, react as flick } from './slate.js'
import { fig } from './fig.js'
import { roe, react as bark } from './roe.js'
import { lass } from './lass.js'
import { roller } from './roller.js'
import { ivoryBird } from './ivoryBird.js'

// Follow the actual plane of the wickerwork, including the rider's roll.
// The head basis is in units of metres. Feet on the perch, beak forward.
function perch(makeBird, size) {
  return (w, rider, group) => {
    const a = rider.actor,
      { face } = a.body
    const bird = makeBird(w)
    group.add(bird)
    const rest = face.frame
      .clone()
      .multiply(new Matrix4().makeTranslation(0, 1.19 * face.h, -0.057 * face.h))
    rest.multiply(new Matrix4().makeRotationY(-Math.PI / 2))
    const pose = new Matrix4()
    const balance = () => {
      pose.multiplyMatrices(rider.matrix, a.b[face.slot]).multiply(rest)
      pose.decompose(bird.position, bird.quaternion, bird.scale)
      bird.scale.setScalar(size)
      bird.updateWorldMatrix(false, false)
    }
    balance()
    const act = a.update
    a.update = (actor, t, eye, d) => {
      act(actor, t, eye, d)
      balance()
    }
  }
}
const inner = [
  { name: 'Единорог с серебряной гривой', finish: ivorySteed, react: neigh, ahead: front, behind: back },
  {
    name: 'Гнедая со звездой',
    finish: bay,
    react: huff,
    ahead: bearer,
    offering: carryFish(tench, 'tench', 14.2, 3.736),
  },
  {
    name: 'Светлый осёл с крестом на спине',
    finish: dun,
    react: bray,
    ahead: fowler,
    offering: perch(ivoryBird, 0.552),
  },
  { name: 'Олень с белой проточиной', finish: hart, react: call, ahead: reed },
  { name: 'Рыжая с льняной гривой', finish: sorrel, react: whinny, ahead: cherry },
  { name: 'Секач с серебристой щетиной', finish: tusker, react: grunt, ahead: mallow, behind: sloe },
  {
    name: 'Серый в яблоках',
    finish: pearl,
    react: thunder,
    ahead: keeper,
    offering: perch(peacock, 0.7),
  },
  { name: 'Козерог с серой бородой', finish: ibex, react: bleat, ahead: bramble },
  {
    name: 'Вороная с белым чулком',
    finish: charcoal,
    react: neighLow,
    ahead: silk,
    offering: carryFish(pike, 'pike', 17.6, 8.8),
  },
  { name: 'Рыжий с мучнистой мордой', finish: meal, react: blow, ahead: tawny },
  {
    name: 'Пятнистая лань с лопатообразными рогами',
    finish: fallow,
    react: answer,
    ahead: fawn,
    behind: hazel,
    offering: perch(halcyon, 0.62),
  },
  { name: 'Розовый единорог', finish: spiral, react: flare, ahead: blossom },
  { name: 'Соловый конь со звездой', finish: flax, react: shy, ahead: petrel },
  { name: 'Серый ослик с пёстрыми ушами', finish: slate, react: flick, ahead: fig },
  { name: 'Рыжий самец косули', finish: roe, react: bark, ahead: lass, offering: perch(roller, 0.622) },
  {
    name: 'Чалая лошадь',
    finish: roan,
    react: roanReact,
    ahead: russet,
    behind: topaz,
    passengerKind: 3,
  },
  { name: 'Чёрный кабан', finish: razor, react: razorReact, ahead: damson },
  { name: 'Рыжая лошадь с проточиной', finish: clay, react: clayReact, ahead: pome },
  { name: 'Светлый козёл', finish: crag, react: cragReact, ahead: bent },
  { name: 'Серая лошадь со склонённой головой', finish: chalk, react: chalkReact, ahead: sway },
  {
    name: 'Светлогривая рыжая лошадь',
    finish: copper,
    react: copperReact,
    ahead: branch,
    behind: listener,
    passengerKind: 1,
  },
  {
    name: 'Олень с тонкими ветвистыми рогами',
    finish: fork,
    react: forkReact,
    ahead: stoop,
    order: 22,
    riderKind: 0,
  },
  {
    name: 'Белая лошадь под красным цветком',
    kind: 'horse',
    order: 23,
    finish: milk,
    react: milkReact,
    ahead: petal,
    behind: bud,
    riderKind: 0,
    passengerKind: 4,
    offering: flower,
  },
  {
    name: 'Зверь с головой хищной птицы',
    order: 21,
    finish: chimera,
    react: chimeraReact,
    ahead: loop,
    riderKind: 0,
    offering: trail,
  },
]
const outer = [
  {
    name: 'Золотистый лев с тёмной гривой',
    kind: 'horse',
    finish: lion,
    react: lionReact,
    ahead: fisher,
    riderKind: 0,
    offering: catchFish,
  },
  {
    name: 'Пятнистый зверь с длинными ушами',
    finish: spotted,
    react: spottedReact,
    ahead: arch,
    offering: banded,
    riderKind: 1,
  },
  {
    name: 'Розовый зверь с двумя аистами',
    kind: 'boar',
    finish: rosy,
    react: snuffle,
    perches: storks,
  },
  { name: 'Верблюд с синей оболочкой', kind: 'horse', finish: camel, react: camelReact, perches: pod },
  ...trio,
  ...four,
  {
    name: 'Тёмный медведь на повороте',
    kind: 'boar',
    formation: tread,
    side: 0,
    finish: bruin,
    react: pad,
    riderKind: 1,
    ahead: chalice,
    offering: carryBranches,
    contact: bareback,
    tint: 0x393735,
  },
]
export const train = [inner, outer]
