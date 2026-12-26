export default {
  name: 'Счётчица монет',
  shade: 0xecd9aa,
  wig: 0x513b2d,
  skin: 0xd3aa82,
  length: 0.41,
  beard: false,
  profile: 4,
  voice: ['sigh', 7.4, 0.089, 32, 0.97, 'silk'],
  at: 21.9,
  lip: 0.45,
  shock: 0.58,
  glance: [-0.79, -0.94],
  ornament(m) {
    // A worn silver penny with a long cross, stitched to the linen at the temple.
    m.oval([1.25, 0.24, 0.739], [0.127, 0.127, 0.039], 0x835b30, [], 18)
    m.oval([1.25, 0.24, 0.762], [0.109, 0.109, 0.024], 0xb8b8a4, [], 18)
    for (const angle of [0.24, 0.24 + Math.PI / 2]) {
      m.oval([1.25, 0.24, 0.783], [0.099, 0.014, 0.009], 0x565447, [0, 0, angle], 10)
    }
    for (const side of [-1, 1])
      m.oval(
        [1.25 - side * 0.029, 0.24 + side * 0.12, 0.756],
        [0.018, 0.053, 0.017],
        0xad5938,
        [0, 0, 0.24],
        9
      )
  },
}
