export default function ({ vantage }) {
  return {
    main: vantage('Земляника', 985, 998, 1026, 928, 0.021),
    close: {
      portrait: vantage('В тени земляники', 1013, 956, 1021.6, 947.9, 0.055),
      behind: vantage('За земляникой', 1091, 942, 1061, 936, 0.104),
    },
  }
}
