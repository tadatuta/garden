// An adult stands about 1.72 m in the neutral pose. Perspective is
// handled by the camera. Preserve individual build, not distance on
// the panel. Do this before fitting clothes, reach, props and footing.
export function stature(sample, min, max) {
  return 0.945 + (0.11 * (sample - min)) / (max - min)
}

export const throneScale = 0.46
export const harpScale = 0.46
export const reedScale = 0.414
export const wheelScale = 0.635
export const luteScale = 0.45
