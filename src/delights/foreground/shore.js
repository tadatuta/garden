import { cherry } from './fruit.js'

function globe({ person: p, view }) {
  const seat = (x, y, z) => ({ xyz: [x, y, z], pelvis: true, block: false, motion: 0.14 })
  p('Пара в капле · у стекла', -26.56, 22.33, 3.39, -81, 'ground', {
    portrait: 'dew',
    ...seat(-26.56, 2.812, 22.33),
    female: true,
    lean: 7,
    tilt: 22,
    hair: 'gold',
    skin: 0xffefcf,
    look: [8, 11, -6],
    legL: [86, 1, 9, 2, 6],
    legR: [89, 1, 12, 2, 9],
    armL: [-14, 9, 6, 5, 0.14],
    armR: { target: [-27.64, 2.99, 21.94], pole: [-27.1, 2.57, 22.8], curl: 0.08 },
  })
  p('Пара в капле · в глубине', -27.22, 21.272, 3.35, -76, 'ground', {
    portrait: 'lover',
    ...seat(-27.22, 2.767, 21.272),
    hair: 'gray',
    lean: 9,
    tilt: -22,
    look: [65, -27, -5],
    twist: 38,
    legL: [112, 4, 58, 4, 7],
    legR: [117, 5, 57, 3, 8],
    armL: { target: [-26.37, 2.94, 21.88], pole: [-26, 2.19, 21.45], curl: 0.12 },
    armR: [18, 24, 58, 9],
  })
  view('droplet', 'Двое в капле', [-30.6, 4.56, 25.72], [-26.94, 3.92, 21.79])
}

function mussel({ person: p, view, w }) {
  // The lower valve weighs on the shoulder blades of the bent carrier.
  // The two occupants lie lengthwise, their legs beyond the unhinged end.
  const shell = w.scene.getObjectByName('Две створки мидии')
  const bearer = p('Несущий мидию', -12.92, 18.72, 4.76, -90, 'bent', {
    lean: 74,
    look: [50, -40, 8],
    twist: 4,
    motion: 0.078,
    hair: 'gold',
    legL: [46, 5, 29, 4, 0],
    legR: [31, 7, 71, 3, 37],
    armL: { target: [-15.14, 4.14, 20.02], pole: [-14.72, 2.83, 19.59], curl: 0.19 },
    armR: { target: [-15.32, 4.16, 17.54], pole: [-14.97, 2.83, 17.84], curl: 0.195 },
  })
  const y = bearer.userData.joint('Chest').y + 0.119
  if (shell) shell.position.y = y
  const berth = (x, z, extra = 0.009) => ({
    xyz: [x, y + 0.914 + extra, z],
    pelvis: true,
    motion: 0.081,
    block: false,
  })
  p('В мидии · у жемчужин', -12.82, 19.32, 4.04, 90, 'lie', {
    ...berth(-12.82, 19.32, 0.019),
    female: true,
    armL: [-1, 9, 35, 21],
    armR: [6, 9, 71, 12, 0.42],
    legL: [4, 4, 4, 7, 14],
    legR: [4, 2, 6, 5, 9],
    look: [-26, 6, 3],
  })
  p('В мидии · у шарнира', -13.36, 18.16, 4.09, 90, 'prone', {
    ...berth(-13.36, 18.16),
    pitch: -90,
    lean: 8,
    armL: [15, 14, 66, 16],
    armR: [11, 8, 91, 23],
    legL: [11, 4, 9, 2, 16],
    legR: [17, 6, 18, 5, 18],
    look: [32, 14, 5],
  })
  view('valves', 'Ноша из перламутра', [-9.33, 4.48, 26.38], [-13.62, y + 0.34, 18.81])
}

function egg({ person: p, view }) {
  p('Яйцо · с поднятой ладонью', -1.15, 12.17, 3.94, -9, 'ground', {
    xyz: [-1.15, 2.089, 12.17],
    pelvis: true,
    hair: 'auburn',
    armL: [76, 32, 68, 12],
    armR: [42, 14, 16, 8],
    lean: 24,
    look: [13, -21],
    legR: [98, 4, 28, 6, 17],
    legL: [93, 5, 22, 6, 3],
  })
  p('Яйцо · под осколком', 0.53, 15.94, 4.15, -31, 'kneel', {
    female: true,
    hair: 'dark',
    armR: [87, 31, 58, 14],
    armL: [3, 18, 31, 22],
    tilt: 19,
    lean: 13,
    look: [-9, 16, 9],
    legL: [5, 7, 91, 5, 33],
    legR: [11, 13, 112, 7, 43],
  })
  p('Яйцо · на траве', -1.95, 16.89, 4.07, -71, 'lie', {
    armL: [42, 65, 29, 15],
    armR: [21, 45, 11, 18],
    look: [-8, -8],
    hair: 'auburn',
    legL: [48, 11, 79, 9],
    legR: [66, 4, 99, 3],
  })
  view('eggshell', 'В треснувшей скорлупе', [-3.82, 4.13, 20.04], [-1.04, 3.08, 13.94])
}

function hall({ person: p }) {
  // The house has two floors. Seat the pair just behind the warm return
  // of the lower arch, and the clustered witnesses behind the curved screen.
  for (const [i, [x, z, yaw]] of [
    [12.59, 20.02, 9],
    [13.86, 20.3, -21],
  ].entries())
    p('В янтарной двери · ' + (i + 1), x, z, 3.74 - 0.16 * i, yaw, 'stand', {
      xyz: [x, 1.692, z],
      female: i === 1,
      block: false,
      look: [i ? -15 : 14, 18, 7],
      lean: 4,
      armL: [6, 8, 42, 27],
      armR: [5, 9, 22, 19],
    })
  for (const [i, [x, z, yaw]] of [
    [20.31, 18.36, -36],
    [21.71, 18.08, -27],
    [22.89, 17.64, -6],
    [24.23, 17.85, -22],
    [25.52, 17.97, 3],
    [26.85, 16.85, 15],
    [24.93, 16.35, -28],
    [21.91, 16.51, 11],
  ].entries())
    p('За хрустальной стеной · ' + (i + 1), x, z, 3.28 + 0.43 * Math.sin(3.43 * i) ** 2, yaw, 'stand', {
      female: i % 3 !== 1,
      hair: i % 3 ? 'gold' : 'dark',
      lean: 6 + (i % 3) * 4,
      look: [13 - i * 3, 11, 12 * Math.sin(i * 5)],
      armL: [0, 8, 29, 18],
      armR: [8, 7, 31, 19],
    })
}

function owl({ person: p, view }) {
  for (const d of [-1, 1]) {
    const g = p(
      'Под совой · ' + (d === 1 ? 'правый' : 'левый'),
      29.44 + d * 0.92,
      18.71,
      3.37,
      d * 71,
      'crouch',
      {
        legL: [d === 1 ? 103 : 24, 20, d === 1 ? 99 : 49, 8, 26],
        legR: [d === 1 ? 23 : 103, 21, d === 1 ? 53 : 99, 5, 29],
        lean: 6,
        armL: d === 1 ? [75, 11, 18, 12] : [124, 12, 42, 11, 0.59],
        armR: d === 1 ? [126, 26, 45, 14, 0.58] : [76, 12, 14, 8],
        motion: 0.11,
        look: [-d * 8, 18],
      }
    )
    cherry(g, d === 1 ? 'Right' : 'Left', 0.184)
  }
  const leaper = p('Свернувшийся с вишней', 34.02, 21.57, 3.86, 56, 'lie', {
    lean: 31,
    legR: [102, 14, 97, 5, 19],
    legL: [117, 12, 47, 4],
    armL: [84, 18, 19, 7],
    armR: [79, 24, 7, 18],
    look: [7, 22],
    hair: 'auburn',
  })
  cherry(leaper, 'Right', 0.22)
  view('owlcup', 'Четыре руки под совой', [29.86, 4.7, 26.45], [29.45, 3.58, 18.65])
}
export function shore(ctx) {
  globe(ctx)
  mussel(ctx)
  egg(ctx)
  hall(ctx)
  owl(ctx)
}
