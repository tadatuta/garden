export default function ({ vantage, portraitView }) {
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
      ledge: { ...aboveWater('Акробаты над водой', 907, 373, 907, 313, 4.67, -0.39), panoramaAngle: 88 },
      niche: vantage('В проёме синей сферы', 907, 351, 907, 313, -0.51),
      climbers: aboveWater('На стеклянных дугах', 757, 258, 757, 187, 14.74, -0.066),
      moon: aboveWater('Дворец с месяцем', 1059, 365, 1059, 185, 9.05, 0.003),
      channel: vantage('Под розовым сводом', 1046, 252, 1046, 185, 0.044),
      thorns: aboveWater('Сфера с шипами', 1206, 541, 1206, 313, 11.88, 0.004),
      hoop: aboveWater('Кольцо над розовой ладьёй', 1165.5, 372.4, 1174.5, 339.1, 18.9, -0.133),
      bud: aboveWater('Лазурный бутон', 757, 364, 757, 187, 10.91, -0.025),
      budpass: vantage('Под лазурной скалой', 801.25, 239.5, 801.25, 187, 0.004),
      well: vantage('У истока под скалой', 787, 151, 786, 125, -0.15),
      facade: portraitView('Синяя сфера', 970, 372, 907, 313, 4.98, 0.087, 907, 313),
      spire: portraitView('Три шпиля над водой', 907, 488, 907, 313, 11.27, 0.002, 907, 313),
      outlet: portraitView('У правого излива', 970, 357, 949, 313, 9.19, 0.02, 907, 313),
    },
  }
}
