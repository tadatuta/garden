export default function ({ vantage, portraitView }) {
  return {
    main: vantage('Четыре реки', 951, 417, 907, 313, 0.462),
    close: {
      moon: portraitView('Дворец с месяцем', 1024, 405, 1024, 213, 9.46, 0.003, 1024, 213),
      channel: vantage('Под розовым сводом', 1011, 280, 1011, 213, 0.044),
      facade: vantage('Синяя сфера', 970, 372, 907, 313, 0.517),
      spire: portraitView('Три шпиля над водой', 907, 488, 907, 313, 11.27, 0.002, 907, 313),
      outlet: portraitView('У правого излива', 970, 357, 949, 313, 9.19, 0.02, 907, 313),
    },
  }
}
