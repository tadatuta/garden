export default function ({ vantage, study }) {
  return {
    main: vantage('Янтарный дом', 1099, 856, 1074, 742, 0.297),
    close: {
      openings: study(47, 'Оба проёма', 1084, 836, 1075, 767, 5, -0.004, 1077, 745),
      pendant: study(40, 'Капля на золотой петле', 1120, 796, 1099.5, 772, 4.88, -0.105, 1077, 745),
    },
  }
}
