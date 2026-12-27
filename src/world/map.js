import { clamp, fb } from '../paint.js'
// Positions are registered on the 1800 × 1024 atlas. Ground distances are
// stretched along the direction of travel to unfold the painted perspective.
export const X = (u) => (u - 900) * 0.08,
  Z = (v) => (v - 590) * 0.12
export const U = (x) => x / 0.08 + 900,
  V = (z) => z / 0.12 + 590
export const pond = [
  [208, 535, 157, 81],
  [54, 425, 57, 78],
  [303, 957, 140, 52],
  [886, 313, 472, 34],
  [909, 278, 92, 53],
  [831, 233, 18, 58],
  [1011, 235, 23, 69],
  [913, 449, 134, 27],
  [601, 659, 190, 71],
  [711, 635, 188, 39],
  [540, 750, 114, 53],
  [1603, 552, 248, 74],
  [1547, 231, 191, 34],
]
export function height(x, z) {
  const u = U(x),
    v = V(z)
  const rough = fb(x * 0.104, z * 0.104)
  let bank = 8
  for (const [a, b, w, d] of pond) {
    if (Math.abs(v - b) > d + 52 || Math.abs(u - a) > w + 67) continue
    // Wide, shallow basins must not end in an abrupt rectangular step.
    const margin = Math.min((w + 67 - Math.abs(u - a)) / 42, (d + 52 - Math.abs(v - b)) / 30)
    const weight = clamp(margin)
    const shore = (Math.hypot((u - a) / w, (v - b) / d) - 1) * Math.min(w * 0.08, d * 0.12)
    bank = Math.min(bank, shore + 3.55 * (1 - weight) ** 2 * (1 + 2 * weight))
  }
  const hill = clamp((z - 50) / 57)
  const edge = clamp((Math.abs(x) - 70) / 15)
  const rise = clamp((-z - 43) / 21)
  const h =
    0.87 + 0.81 * rough + 0.22 * fb(x * 0.32, z * 0.32) + rise * (4.1 + fb(x * 0.067, z * 0.052) * 3)
  const ridge = clamp((12 - Math.abs(x + 23)) * 0.26) * clamp((4 - z) * 0.21) * clamp((z + 9) * 0.21)
  const bankShelf =
    clamp((10 - Math.abs(x + 26)) * 0.4) * clamp((z - 10.8) * 0.25) * clamp((21 - z) * 0.26)
  // Two raised banks support the seated and kneeling figures.
  const dais = clamp((4.5 - Math.abs(z - 28.8)) * 0.39)
  const seat =
    1.71 * Math.exp(-(((x + 57.45) / 1.91) ** 2)) + 1.4 * Math.exp(-(((x + 50.12) / 1.04) ** 2))
  const floor =
    seat * dais +
    2.92 * ridge +
    1.04 * bankShelf -
    0.48 +
    (0.48 + h) * clamp((bank + 1.25 + rough * 0.74) / 3.55) +
    hill * 41.3 +
    edge * 6
  // Flat lip at the foot of the descent, above the southern pond.
  const lip = clamp((3.6 - Math.abs(z - 49.9)) * 0.68)
  return floor + (1.24 - floor) * lip
}
export const base = (u, v) => height(X(u), Z(v))
export const bounds = { xmin: -73, xmax: 73, zmin: -58, zmax: 106 }
export const local = (u, v) => [X(u), base(u, v), Z(v)]
export const views = {}
function vantage(name, u, v, to, at, pitch = 0.09) {
  return { name, u, v, x: X(u), z: Z(v), yaw: Math.atan2(X(u) - X(to), Z(v) - Z(at)), pitch }
}
export function view(key, ...args) {
  views[key] = vantage(...args)
}
// At walking height the painted faces are several metres overhead.
// These optional portrait views open in flight at the sitter's eye level.
function portraitView(name, u, v, to, at, elevation, pitch, anchorU = 230, anchorV = 830) {
  return { ...vantage(name, u, v, to, at, pitch), flight: true, y: base(anchorU, anchorV) + elevation }
}
export const closeUps = {
  fire: {
    watch: vantage('У двух копейщиков', 1710, 339, 1728, 328, -0.154),
    scribe: vantage('В отблесках костра', 1751, 288, 1770, 271, -0.236),
    bridge: portraitView('Процессия на мосту', 1499, 266, 1515, 225, 3.41, -0.145, 1518, 225),
    ensign: portraitView('Под чёрным знаменем', 1536, 239, 1550, 225, 3.03, 0.045, 1518, 225),
  },
  circle: {
    lion: portraitView('Лев под синей рыбой', 959, 557, 950, 534, 3.03, -0.493, 948, 534),
    spotted: portraitView('У пятнистого зверя', 994, 556, 984, 531, 3.02, -0.467, 990, 531),
    storks: portraitView('Аисты на розовой спине', 1040, 549, 1031, 526, 3.0, -0.529, 1031, 526),
    camel: portraitView('Синяя оболочка на верблюде', 1082, 546, 1070, 519, 3.43, -0.512, 1070, 519),
    trio: portraitView('Трое под большой рыбой', 1123, 524, 1148, 499, 3.42, -0.44, 1143, 493),
    bough: portraitView('Белый зверь на дыбах', 1129, 431, 1157, 407, 3.54, -0.591, 1144, 414),
    bear: portraitView('Медведь и пять птиц', 1076, 400, 1059, 378, 2.88, -0.471, 1062, 380),
    ivory: portraitView('Двое на единороге', 951, 490, 939, 516, 3.54, -0.279, 937, 516),
    fish: portraitView('Тёмная рыба на венке', 993, 491, 982, 514, 3.43, -0.102, 980, 513),
    jay: portraitView('Белая птица на плетёнке', 1024, 484, 1032, 507, 2.86, -0.283, 1024, 507),
    hart: portraitView('Олень с белой проточиной', 1072, 473, 1069, 499, 3.04, -0.342, 1065, 499),
    cherry: portraitView('Вишня на шёлковом валике', 1095, 461, 1107, 483, 3.38, -0.196, 1105, 485),
    tusks: portraitView('Двое на кабане', 1096, 459, 1134, 462, 3.17, -0.222, 1134, 463),
    peacock: portraitView('Павлин и всадник', 1097, 430, 1134, 434, 3.07, -0.196, 1134, 436),
    ibex: portraitView('Козерог и синяя ежевика', 1080, 435, 1101, 414, 3.18, -0.27, 1102, 414),
    pike: portraitView('Серебряная щука', 1053, 425, 1063, 401, 3.14, -0.246, 1064, 401),
    amber: portraitView('Раскрытая ладонь', 1003, 414, 1019, 392, 3.15, -0.322, 1021, 392),
    fallow: portraitView('Зимородок и ветка орешника', 959, 410, 976, 387, 3.14, -0.297, 978, 387),
    blossom: portraitView('Розовый единорог', 911, 407, 931, 384, 3.12, -0.322, 933, 384),
    fig: portraitView('Смоква на листьях', 829, 409, 844, 387, 3.14, -0.315, 845, 387),
    roller: portraitView('Сизоворонка на колосьях', 789, 414, 800, 393, 3.12, -0.254, 802, 393),
    roan: portraitView('Двое на чалой лошади', 772, 422, 758, 402, 3.29, -0.263, 759, 402),
    goat: portraitView('Светлый козёл', 723, 454, 695, 465, 3.04, -0.311, 693, 465),
    copper: portraitView('Над светлой гривой', 777, 479, 762, 499, 3.19, -0.538, 762, 499),
    griffin: portraitView('Хвост в ладони', 805, 528, 804, 508, 3.15, -0.647, 805, 508),
    flower: portraitView('В красном цветке', 904, 493, 892, 516, 3.27, -0.514, 892, 516),
    passing: vantage('У внутренней дорожки', 924, 495, 952, 516, 0.204),
  },
  dice: {
    shield: vantage('Синий щит', 1484, 992, 1498, 947, 0.059),
    hand: vantage('Нож в доске', 1448, 959, 1470, 940, -0.181),
    seal: vantage('Гонец в розовом', 1776, 962, 1753, 938, 0.265),
    hunter: vantage('Рог зайца', 1560, 952, 1540, 901, 0.107),
    quarry: vantage('Под древком', 1477, 918, 1513, 910, 0.03),
    wager: vantage('По ту сторону стола', 1492, 878, 1445, 866, -0.14),
    cast: vantage('Между двумя бросками', 1583, 982, 1538, 948, 0.162),
    cheat: vantage('Свинец в кости', 1608, 939, 1580, 931, -0.135),
    charter: vantage('Грамота с двумя печатями', 1711, 990, 1713, 948, -0.017),
    ink: vantage('Шлем с чернильницей', 1667, 966, 1685, 943, -0.175),
    debtor: vantage('Перо в копытце', 1707, 968, 1724, 949, 0.217),
  },
  throne: {
    court: vantage('Свидетели за троном', 1641, 818, 1646, 789, -0.168),
    guard: vantage('У занавеса', 1736, 797, 1774, 792, -0.117),
    bill: portraitView('Глаз Птицеголового', 1681, 872, 1700, 835, 10.908, -0.051, 1718, 835),
    kettle: portraitView('Блик на котелке', 1707, 862, 1714, 836, 11.82, -0.08, 1718, 835),
    catch: portraitView('Падающий пленник', 1658, 899, 1683, 835, 10.63, -0.022, 1718, 835),
    flock: portraitView('Чёрные птицы у клюва', 1657, 882, 1676, 837, 11.94, -0.218, 1718, 835),
    mirror: vantage('Медное зеркало', 1684, 873, 1676, 843, -0.171),
    curtain: portraitView('За красным пологом', 1759, 868, 1751, 829, 4.14, -0.092, 1718, 835),
    grasp: portraitView('Две руки в синей оболочке', 1712, 869, 1718, 837, 4.986, -0.004, 1718, 835),
    brow: vantage('Ладонь на лбу', 1724, 856, 1740, 836, -0.373),
    coins: vantage('Последний дукат', 1712, 856, 1697, 835, -0.5),
    shell: vantage('Под троном', 1718, 886, 1718, 835, 0.233),
    pit: vantage('У края ямы', 1719, 863, 1718, 835, -0.303),
  },
  treeman: {
    archer: portraitView('Лучник на коньках', 1708, 631, 1698, 603, 3.48, -0.451, 1551, 524),
    skaters: vantage('На тонком льду', 1768, 594, 1752, 566, -0.107),
    runners: portraitView('След конька', 1430, 603, 1431, 572, 3.96, -0.58, 1551, 524),
    face: portraitView('Взгляд Человека-дерева', 1591, 595, 1596, 549, 10.16, -0.012, 1551, 524),
    profile: portraitView('В тени блюда', 1639, 564, 1596, 549, 9.02, 0.158, 1551, 524),
    torch: portraitView('Ибис с факелом', 1589, 590, 1565, 573, 12.89, -0.038, 1551, 524),
    platter: portraitView('Хоровод у волынки', 1541, 658, 1561, 519, 17.02, -0.306, 1551, 524),
    hood: portraitView('Певчая в капюшоне', 1466, 554, 1492, 528, 12.89, -0.132, 1551, 524),
    duet: portraitView('Кисть ибиса', 1556, 604, 1556, 572, 12.82, -0.041, 1551, 524),
    train: portraitView('Следом за шлейфом', 1669, 518, 1634, 523, 12.83, -0.123, 1551, 524),
    lantern: portraitView('Фонарь сипухи', 1568, 456, 1592, 479, 12.79, -0.108, 1551, 524),
    bell: portraitView('За волынкой', 1506, 464, 1531, 481, 12.78, -0.088, 1551, 524),
    inn: portraitView('Внутри скорлупы', 1543, 579, 1543, 556, 8.19, -0.225, 1551, 524),
    cask: portraitView('У дубовой бочки', 1500, 572, 1497, 552, 8.22, -0.355, 1551, 524),
    breach: portraitView('Вся таверна', 1536, 606, 1536, 555, 8.28, -0.153, 1551, 524),
    ledge: portraitView('На краю скорлупы', 1551, 584, 1542, 570, 7.09, -0.248, 1551, 524),
    beak: portraitView('В тёмном проломе', 1593, 571, 1581, 554, 8.74, -0.213, 1551, 524),
    floe: vantage('В чёрной полынье', 1542, 607, 1539, 591, -0.425),
    yoke: vantage('Руки на тягах', 1663, 608, 1665, 589, -0.028),
    ice: vantage('У конька на льду', 1651, 623, 1669, 589, -0.128),
  },
  music: {
    cantor: vantage('Розовый запевала', 1479, 822, 1493, 791, 0.077),
    response: vantage('Два певчих за арфой', 1496, 727, 1504, 714, -0.245),
    bass: vantage('В ожидании взмаха', 1463, 785, 1485, 777, -0.2),
    echo: vantage('У обода барабана', 1587, 734, 1554, 745, -0.39),
    lastrow: vantage('В последнем ряду', 1437, 674, 1450, 663, -0.255),
    voices: vantage('Среди певчих', 1474, 705, 1493, 685, -0.065),
    drum: portraitView('Внутри барабана', 1586, 787, 1591, 763, 3.374, -0.284, 1594, 759),
    triangle: portraitView('Звон колец', 1542, 802, 1541, 766, 7.652, -0.235, 1540, 758),
    bowl: portraitView('Чаша над лирой', 1552, 795, 1542, 758, 11.931, -0.129, 1540, 758),
    strings: portraitView('У золотых струн', 1487, 758, 1464, 733, 7.531, -0.138, 1459, 729),
    tension: portraitView('С оборотной стороны арфы', 1447, 700, 1464, 723, 7.327, -0.103, 1459, 729),
    reed: portraitView('Над раструбом шалмея', 1661, 780, 1651, 749, 10.366, -0.39, 1594, 759),
    book: vantage('Книга у лютни', 1417, 800, 1414, 778, -0.217),
  },
  crystal: {
    balance: portraitView('На колючей дуге', 590, 341, 577, 322, 22.76, -0.138, 610, 322),
    facade: vantage('Галерея дворца', 555, 413, 610, 322, 0.495),
  },
  rivers: { facade: vantage('Синяя сфера', 970, 372, 907, 313, 0.517) },
  source: {
    shallows: vantage('Белые птицы на отмели', 44, 489, 42, 456, -0.193),
    scoop: vantage('Чёрная ложечка', 31, 480, 35, 468, -0.424),
    sedge: vantage('Среди камыша', 80, 500, 87, 482, -0.426),
    spur: portraitView('На розовом отроге', 302, 594, 281.5, 554.6, 5.72, -0.13, 282, 555),
    crystalBird: vantage('На грани кристалла', 273, 586, 255.8, 569, 0.504),
    duck: vantage('Селезень на воде', 132, 548, 124, 534, -0.52),
    swan: vantage('У лебедя', 332, 508, 312, 494, -0.35),
    owl: vantage('У неясыти', 216, 586, 216, 546, 0.768),
    facade: vantage('У источника', 198, 618, 216, 546, 0.574),
  },
  animals: {
    unicorn: vantage('Белый единорог', 57, 397, 75, 379, 0.143),
    stag: vantage('Олень у воды', 130, 424, 115, 416, 0.017),
    feet: vantage('С тропы за слоном', 84, 356, 148, 333, 0.081),
    quills: vantage('На гребне холма', 358, 324, 331, 308, -0.35),
    litter: vantage('Выводок на склоне', 391, 331, 399, 290, -0.2),
    macaque: portraitView('На спине слона', 160, 356, 144, 333.6, 5.87, -0.21, 148, 333),
    elephant: vantage('В роще слона', 236, 359, 173, 331, 0.174),
  },
  strawberry: {
    portrait: vantage('В тени земляники', 1013, 956, 1021.6, 947.9, 0.055),
    behind: vantage('За земляникой', 1091, 942, 1061, 936, 0.104),
  },
  cave: { portrait: vantage('Под сводом грота', 1302, 966, 1295, 958, 0.21) },
  horizon: {
    flock: vantage('У птичьего вихря', 186, 264, 102, 205, 0.63),
    hills: vantage('На склоне', 98, 848, -11, 737, 0.118),
  },
  creation: {
    adam: portraitView('Адам внимает', 206, 851, 175.55, 831.25, 5.02, -0.103),
    creator: portraitView('Благословение', 238, 862, 228.35, 832, 7.34, -0.11),
    eve: portraitView('Взгляд Евы', 244, 851, 275.65, 831.62, 6.4, -0.108),
    heads: portraitView('Три головы', 275, 934, 259, 891, 3.74, -0.359, 259, 891),
    fork: vantage('Два рулевых пера', 348, 911, 337, 895, -0.182),
    hunter: vantage('Зубастая птица', 377, 903, 389, 890, -0.31),
    fan: vantage('Золотой веер', 111, 997, 120, 981, -0.46),
    crescent: vantage('Серповидный клюв', 42, 1001, 51, 981, -0.28),
    reader: vantage('Читатель в заводи', 364, 969, 374.3, 947, -0.14),
    silver: vantage('Серебряная рыба', 296, 973, 318, 959, -0.217),
    plume: vantage('Полосатое перо', 175, 997, 166, 986, -0.64),
    rabbits: vantage('У кроличьей норы', 400, 824, 385, 797, -0.351),
    cat: vantage('Охота у воды', 44, 877, 58, 864, -0.47),
    tree: vantage('Под драконовым деревом', 134, 901, 78, 814, 0.423),
    portrait: vantage('У подножия', 250, 871, 231, 827, 0.59),
  },
}
export function entrance(start, angle) {
  const variants = closeUps[start]
  return variants && Object.hasOwn(variants, angle) ? variants[angle] : views[start]
}
view('world', 'Три створки', 900, 1455, 900, 460, -0.37)
view('rivers', 'Четыре реки', 951, 417, 907, 313, 0.462)
view('crystal', 'Розовая башня', 741, 438, 599, 311, 0.345)
view('source', 'Источник жизни', 147, 704, 218, 539, 0.389)
view('horizon', 'Синие скалы', 236, 313, 293, 164, 0.17)
view('fire', 'Горящий город', 1585, 330, 1544, 153, 0.254)
view('creation', 'Сотворение Евы', 221, 891, 229, 830, 0.343)
view('animals', 'Единорог и слон', 122, 462, 157, 325, 0.135)
view('treeman', 'Человек-дерево', 1581, 679, 1551, 524, 0.332)
view('music', 'Музыкальный ад', 1495, 880, 1510, 733, 0.192)
view('throne', 'Птицеголовый князь', 1674, 933, 1713, 835, 0.29)
view('dice', 'Игральные кости', 1536, 1017, 1510, 912, 0.064)
view('circle', 'Круг всадников', 945, 495, 899, 442, 0.046)
view('spiral', 'Раковина на плечах', 1204, 521, 1230, 447, 0.163)
view('mussel', 'Чёрная мидия', 700, 807, 734, 731, 0.17)
view('egg', 'Расколотое яйцо', 858, 773, 896, 685, 0.141)
view('dew', 'Стеклянная сфера', 594, 858, 553, 768, 0.208)
view('rookery', 'Бухта в общем мире', 573, 728, 573, 651, -0.059)
view('fruit', 'Плод в воде', 761, 711, 758, 643, 0.026)
view('amber', 'Янтарный дом', 1099, 856, 1074, 742, 0.297)
view('nightbird', 'Сова на ветвях', 1255, 814, 1261, 746, 0.28)
view('strawberry', 'Земляника', 985, 998, 1026, 928, 0.021)
view('cave', 'Зелёный грот', 1345, 1016, 1304, 941, 0.064)
view('blue', 'Синий плод', 830, 944, 853, 871, 0.151)
