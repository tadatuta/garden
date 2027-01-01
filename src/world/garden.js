import { greenGrotto } from './greenGrotto.js'
import { blueFruit } from './blueFruit.js'
import { roseShell, roseTube, roseThorn } from './roseShell.js'
import { roseCup, shoots } from './owlFruit.js'
import { nightOwl } from './nightOwl.js'
import { jarScreen } from './jarScreen.js'
import { orchardDome } from './orchardDome.js'
import { lawnFish } from './lawnFish.js'
import { mottledFruit, tornFruit } from './lawnFruit.js'
import { amberHouse } from './amberHouse.js'
import { fruitTree } from './grove.js'
import { Model, ink, blue, teal, coral, pink, gold, cream } from './art.js'
import { X, Z } from './map.js'
import { radial } from '../forms.js'
import { blade } from '../land.js'
import { bird } from './fauna.js'
import { tent } from './redTent.js'
import { berry } from './fruits.js'
export function citrine(w) {
  const m = new Model(w, 1077, 745, 'Янтарный дом')
  amberHouse(m)
  m.place(1, 0, 2.67)
  jarScreen(w)
}

export function owl(w) {
  nightOwl(w)
  roseCup(w)
  shoots(w)
}
function orchard(w) {
  const { r } = w
  orchardDome(w)
  for (const [x, z] of [
    [1170, 586],
    [1231, 600],
    [1340, 633],
    [1318, 596],
    [446, 823],
    [467, 791],
    [1356, 871],
  ]) {
    const m = new Model(w, x, z, 'Плодовое дерево')
    fruitTree(m, r)
    m.place(1, 0, 0.27)
  }
}
function pods(w) {
  blueFruit(w)
  roseShell(w)
  roseTube(w)
  roseThorn(w)
  mottledFruit(w, -10.36, 37.7, 0.46, 2.05)
  tornFruit(w, -11.865, 39.415, 0.33, 1.771)
  lawnFish(w)
  const b = new Model(w, 1026, 930, 'Земляника')
  berry(b, 0, 1.81, 0, 1.967, 269)
  b.place(1, 0.16, 1.63)
  const p = new Model(w, 1071, 963, 'Плод с длинными тычинками')
  p.oval([0, 1.09, 0], [1.51, 1.51, 1.48], pink)
  radial(13, (dx, dz, a, i) => {
    p.oval(
      [dx * 1.21, 1.27, dz * 1.21],
      [0.55, 1.41, 0.29],
      i % 3 ? coral : 0x893947,
      [0.46, a, 0.19],
      13
    )
    p.curl(
      [
        [0, 1.1, 0],
        [1 + dx * 0.517, 0.67, dz * 1.67],
        [2.1 + dx * 0.913, 0.23, dz * 1.789],
      ],
      [0.044, 0.027, 0.017],
      cream,
      10
    )
    p.oval([2.1 + dx * 0.913, 0.237, dz * 1.789], [0.109, 0.136, 0.109], blue, [], 8)
  })
  p.place(1, -0.12, 1.31)
}

const grottoU = 1305,
  grottoV = 939

// The eastern wall also borders the landing beneath the gaming table.
export function grottoWalls(w) {
  for (const j of [-1, 1]) w.block(X(grottoU) + j * 3.16, Z(grottoV), 1.91)
}

function cave(w) {
  grottoWalls(w)
  greenGrotto(w, grottoU, grottoV)
}
function gardenBirds(w) {
  for (const [u, v, s, yaw, c] of [
    [690, 887, 1.17, -1.61, teal],
    [949, 946, 2.22, 2.87, pink],
    [969, 961, 1.74, -1.46, cream],
    [474, 795, 1.67, 1.161, blue],
    [1299, 786, 1.37, 3.66, blue],
    [1168, 870, 0.91, 0.22, teal],
  ]) {
    const b = new Model(w, u, v, 'Садовые птицы')
    bird(b, c, ink, gold, s > 1.5 ? 'heron' : 'jay')
    b.place(s, yaw, 0.46)
  }
  const fern = new Model(w, 1176, 940, 'Венчик на лугу')
  radial(16, (x, z, a, i) => blade(fern, 0, 0, 0, a, 1.43, 0.26, 0.82, i % 2 ? teal : blue))
  fern.place()
}
export function garden(w) {
  tent(w)
  citrine(w)
  owl(w)
  orchard(w)
  pods(w)
  cave(w)
  gardenBirds(w)
}
