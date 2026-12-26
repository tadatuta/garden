export default {
  name: 'Златорогий',
  shade: 0x897039,
  wig: 0x35281d,
  skin: 0x98643f,
  length: 0.26,
  beard: false,
  profile: 3,
  voice: ['groan', 7.4, 0.088, 32, 0.71, 'silk'],
  at: 6.04,
  lip: 0.33,
  shock: 0.43,
  glance: [-0.88, 0.77],
  ornament(m) {
    // A small gilt crescent on the rolled brow echoes the horns above it.
    m.curl(
      [
        [-0.26, 1.69, 1.045],
        [-0.17, 1.56, 1.063],
        [0, 1.51, 1.054],
        [0.17, 1.56, 1.063],
        [0.26, 1.69, 1.045],
      ],
      [0.006, 0.025, 0.039, 0.025, 0.006],
      0xd3a74f,
      18,
      7
    )
    m.oval([0, 1.605, 1.069], [0.064, 0.077, 0.035], 0xf4d480, [], 12)
  },
}
