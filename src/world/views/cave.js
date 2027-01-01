export default function ({ vantage, study }) {
  return {
    main: vantage('Зелёный грот', 1345, 1016, 1304, 941, 0.064),
    close: {
      shelter: study(47, 'Вход в зелёный грот', 1305, 1030, 1305, 940, 4.05, -0.12, 1305, 939),
    },
  }
}
