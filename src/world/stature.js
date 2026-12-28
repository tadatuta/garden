// An adult stands about 1.72 m in the neutral pose. Perspective is
// handled by the camera. Preserve individual build, not distance on
// the panel. Do this before fitting clothes, reach, props and footing.
export function stature(sample, min, max) {
  return 0.945 + (0.11 * (sample - min)) / (max - min)
}
