export default {
  name: 'Гранатовый глаз',
  shade: 0xbba476,
  wig: 0x37281e,
  skin: 0x895737,
  length: 0.32,
  beard: true,
  profile: 0,
  voice: ['sigh', 7.4, 0.081, 32, 0.76, 'silk'],
  at: 9,
  lip: 0.51,
  shock: 0.69,
  glance: [-0.94, 0.58],
  ornament(m) {
    // A garnet set in an almond-shaped clasp on the exposed temple.
    for (const side of [-1, 1]) {
      m.curl(
        [
          [1.21, 0.44, 0.749],
          [1.245 + side * 0.069, 0.32, 0.75],
          [1.25 + side * 0.09, 0.23, 0.75],
          [1.269 + side * 0.063, 0.14, 0.75],
          [1.29, 0.02, 0.736],
        ],
        [0.012, 0.021, 0.024, 0.021, 0.012],
        0xc38c39,
        12,
        6
      )
    }
    m.oval([1.255, 0.23, 0.755], [0.081, 0.129, 0.052], 0x7a251c, [0, 0, 0.18], 12)
    m.oval([1.238, 0.283, 0.799], [0.018, 0.024, 0.009], 0xf0be7b, [], 8)
  },
}
