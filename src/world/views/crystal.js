export default function ({ vantage, portraitView }) {
  return {
    main: vantage('Розовая башня', 741, 438, 599, 311, 0.345),
    close: {
      palace: portraitView('Чаша и стеклянные трубы', 713.75, 575, 610, 322, 19.98, -0.264, 610, 322),
      gallery: portraitView('Над входом во дворец', 610, 388, 610, 323, 9.28, -0.115, 610, 322),
      balance: portraitView('На колючей дуге', 590, 341, 577, 322, 22.76, -0.138, 610, 322),
      facade: vantage('Галерея дворца', 555, 413, 610, 322, 0.495),
    },
  }
}
