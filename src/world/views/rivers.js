export default function ({ vantage, portraitView, roadside }) {
  // The arches and the sphere are measured from the waterline. Moving
  // a sandbank under a pier must not change the framing of its crown.
  const aboveWater = (name, u, v, to, at, y, pitch) => ({
    ...vantage(name, u, v, to, at, pitch),
    flight: true,
    y,
  })
  return {
    main: vantage('Четыре реки', 951, 417, 907, 313, 0.462),
    close: {
      plate: {
        ...aboveWater('Как на картине', 899, 740, 899, 313, 35.5, -0.456),
        panoramaAngle: 71.2,
        architecturalPitch: -0.076,
      },
      berry: { ...aboveWater('Круг у земляники', 731, 316, 731, 274, 2.85, -0.292), panoramaAngle: 51 },
      gesture: roadside(40, 'Жест в кругу', 703, 298, 721, 284, -0.32),
      deer: roadside(35, 'Зверь над спящим', 768, 264, 757, 244, -0.322),
      hill: roadside(29, 'За дальней рощей', 704, 249, 701, 228, -0.411),
      basin: { ...aboveWater('Люди у фонтана', 895, 387, 895, 313, 9.32, -0.768), panoramaAngle: 94 },
      ledge: { ...aboveWater('Акробаты над водой', 907, 378, 907, 313, 4.43, -0.411), panoramaAngle: 82 },
      vault: { ...aboveWater('Ступни акробатов', 901, 365, 901, 313, 4.21, -0.377), portraitAngle: 61 },
      reach: { ...aboveWater('Три ладони', 954, 365, 932, 341, 3.63, -0.516), portraitAngle: 49 },
      wake: { ...aboveWater('В отражении сферы', 907, 378, 903, 346, 5.68, -0.855), panoramaAngle: 56 },
      shell: {
        ...aboveWater('У разлома белой скорлупы', 796, 381, 796, 301, 4.41, -0.36),
        panoramaAngle: 43,
      },
      crescent: {
        ...aboveWater('В лодке-полумесяце', 1000, 369, 997, 319, 3.83, -0.424),
        panoramaAngle: 43,
      },
      tail: {
        ...aboveWater('У раздвоенного хвоста', 845, 304, 821, 264, 2.99, -0.423),
        portraitAngle: 28,
      },
      shoal: { ...aboveWater('Головы над водой', 1029, 326, 1009, 286, 2.94, -0.493), panoramaAngle: 66 },
      niche: roadside(48, 'В проёме синей сферы', 903, 354, 907, 336, -0.412),
      climbers: aboveWater('На стеклянных дугах', 757, 258, 757, 187, 14.74, -0.066),
      moon: aboveWater('Дворец с месяцем', 1059, 365, 1059, 185, 9.05, 0.003),
      channel: vantage('Под розовым сводом', 1046, 252, 1046, 185, 0.044),
      thorns: aboveWater('Сфера с шипами', 1206, 541, 1206, 313, 10.6, 0.004),
      east: {
        ...aboveWater('Янтарный плод и морской рыцарь', 1312, 336, 1308, 308, 3.42, -0.672),
        panoramaAngle: 90,
      },
      eastbank: {
        ...aboveWater('Беседа на откосе', 1337, 282, 1337, 262, 3.305, -0.689),
        panoramaAngle: 54,
      },
      hoop: aboveWater('Кольцо над розовой ладьёй', 1165.5, 372.4, 1174.5, 339.1, 17.62, -0.133),
      bud: aboveWater('Лазурный бутон', 757, 364, 757, 187, 10.91, -0.025),
      budpass: vantage('Под лазурной скалой', 801.25, 239.5, 801.25, 187, 0.004),
      well: vantage('У истока под скалой', 787, 151, 786, 125, -0.15),
      facade: portraitView('Синяя сфера', 970, 372, 907, 313, 4.98, 0.087, 907, 313),
      spire: portraitView('Три шпиля над водой', 907, 488, 907, 313, 11.27, 0.002, 907, 313),
      outlet: portraitView('У правого излива', 970, 357, 949, 313, 9.19, 0.02, 907, 313),
    },
  }
}
