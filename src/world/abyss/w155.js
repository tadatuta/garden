export default {
  name: 'Оловянная слеза',
  shade: 0x403429,
  wig: 0x291f1b,
  skin: 0xba885d,
  length: 0.29,
  beard: false,
  profile: 5,
  voice: ['sigh', 7.4, 0.098, 32, 1.09, 'silk'],
  at: 16.2,
  lip: 0.71,
  shock: 0.88,
  glance: [-0.87, -0.79],
  ornament(m) {
    // A pewter drop on the turned edge, held by two copper stitches.
    m.curl(
      [
        [1.25, 0.43, 0.746],
        [1.27, 0.33, 0.755],
        [1.3, 0.22, 0.75],
        [1.32, 0.14, 0.742],
        [1.33, 0.07, 0.72],
      ],
      [0.009, 0.037, 0.078, 0.089, 0.012],
      0x89999c,
      16,
      9
    )
    m.oval([1.265, 0.2, 0.819], [0.016, 0.038, 0.01], 0xebe3c8, [0, 0, 0.23], 8)
    for (const y of [0.34, 0.39])
      m.oval([1.265, y, 0.766], [0.076, 0.014, 0.018], 0xc7854b, [0, 0, 0.2], 9)
  },
}
