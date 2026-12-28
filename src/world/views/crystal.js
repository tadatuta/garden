export default function ({ vantage, portraitView }) {
  return {
    main: vantage('Розовая башня', 741, 438, 599, 311, 0.345),
    close: {
      balance: portraitView('На колючей дуге', 590, 341, 577, 322, 22.76, -0.138, 610, 322),
      facade: vantage('Галерея дворца', 555, 413, 610, 322, 0.495),
    },
  }
}
