export default {
  name: 'Плакальщица',
  shade: 0xe3cea0,
  wig: 0x523323,
  skin: 0xc4906e,
  length: 0.38,
  beard: false,
  profile: 2,
  voice: ['sigh', 7.4, 0.094, 32, 1.08, 'silk'],
  at: 14.5,
  lip: 0.62,
  shock: 0.78,
  glance: [-0.89, 0.48],
  ornament(m) {
    // Two blue glass tears pinned to the linen roll, one for each soul.
    for (const x of [1.19, 1.31]) {
      const y = x < 1.25 ? 0.19 : 0.26
      m.curl(
        [
          [x - 0.034, y + 0.16, 0.73],
          [x - 0.018, y + 0.08, 0.746],
          [x, y, 0.744],
          [x, y - 0.059, 0.731],
        ],
        [0.009, 0.03, 0.055, 0.004],
        0x285463,
        12,
        7
      )
      m.oval([x - 0.017, y + 0.02, 0.793], [0.012, 0.02, 0.009], 0xf6e8bd, [], 8)
    }
  },
}
