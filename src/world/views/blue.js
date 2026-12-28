export default function ({ vantage }) {
  return {
    main: vantage('Синий плод', 830, 944, 853, 871, 0.151),
    close: { tent: vantage('Красный шатёр', 990, 760, 994, 672, 0.2) },
  }
}
