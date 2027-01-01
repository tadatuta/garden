import { cueOffset } from '../world/events.js'

// Seconds on the same clock as the hands, the thrown die and the falling body.
// Positions on moving instruments are resolved at playback, after animation.
export const strikes = [
  ['triangle', 'chains', 2.4, 0, 0.069, 1.98, 9],
  ['drum', 'skin', 2.4, 0.86, 0.28, 0.91, 24],
  ['harp', 'wire', 9.6, 1.72, 0.32, 0.78, 26],
  ['lute', 'wood', 9.6, 5.51, 0.25, 0.67, 22],
  ['wheel', 'grind', 9.6, 3.98, 0.18, 0.73, 19],
  ['cantor', 'groan', 7.2, 0.25, 0.23, 0.82, 16],
  ['cantor', 'sigh', 7.2, 2.73, 0.19, 1.1, 14],
  ['cantor', 'groan', 7.2, 5.03, 0.16, 1.14, 14],
  ['horn', 'horn', 12, 2.3, 0.19, 0.77, 19],
  ['dice', 'dice', 10.8, 3.4, 0.41, 0.97, 18],
  [[65.68, 11, 28.32], 'crow', 16, 2.6, 0.35, 0.58, 27],
  [[65.68, 1, 28.32], 'chains', 16, 8.2, 0.32, 0.71, 19],
  [[66, 2, 45], 'sleeve', 11, 3, 0.32, 0.76, 11],
  [[52, 7, -5], 'timber', 14.6, 0.2, 0.46, 0.72, 34],
  [[54, 10, -5], 'groan', 14.6, 5.2, 0.26, 0.59, 21],
  [[57, 1, 0], 'timber', 9.7, 3.8, 0.19, 1.27, 16],
  [[44, 9, -22], 'chains', 6.61, 1.66, 0.21, 0.94, 19],
  [[49, 2, -44], 'huff', 6.7, 1.12, 0.38, 0.9, 14],
  [[62, 2, -35], 'chains', 5.2, 1.92, 0.26, 1.25, 19],
]
export function impulses(w, t) {
  for (const source of Object.values(w.resonators)) source.vibration = 0
  for (const [key, , period, at] of strikes) {
    if (typeof key !== 'string' || t < at) continue
    const elapsed = cueOffset(t, [period, at])
    const source = w.resonators[key]
    if (elapsed < 1.4) source.vibration = Math.max(source.vibration, Math.exp(-elapsed * 3.2))
  }
}
