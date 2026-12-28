export default function ({ vantage, portraitView }) {
  return {
    main: vantage('Синие скалы', 236, 313, 293, 164, 0.17),
    close: {
      gold: portraitView('В золотом кольце', 94, 285, 100, 202, 8.76, 0.036, 100, 202),
      pass: portraitView('Между вершинами', 237, 310, 315, 187, 11.28, 0.157, 315, 187),
      flock: vantage('У птичьего вихря', 186, 264, 102, 205, 0.63),
      hills: vantage('На склоне', 98, 848, -11, 737, 0.118),
    },
  }
}
