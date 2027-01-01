// The first frame is the panel. A single slow blessing, followed by stillness.
export const period = 20
export const sleeveCue = 1.25
export const birdsCue = 5.2
export function blessing(time) {
  const t = time % period
  if (t <= 1 || t >= 10) return 0
  const u = t < 5 ? (t - 1) / 4 : (10 - t) / 5
  return u * u * (3 - 2 * u)
}
