// Local drawing coordinates are pixels in a 2250-wide study, not world units.
// The optical axis points slightly down from a rise north of the main lake.
export const sheet = [2250, 1800],
  cx = 943,
  cy = 671,
  focal = 1660
export const perch = { x: 0, z: -25.5, y: 2.85, pitch: -0.111, yaw: 0 }
export const viewAngle = (aspect) =>
  (2 * Math.atan(Math.max(1280, 2000 / Math.max(0.88, aspect)) / (2 * focal)) * 180) / Math.PI

// Each view is a position on the playable floor. Looking around and walking
// never depend on a rail or path. Home returns to the selected starting point.
function bank(x, z, pitch, tx, tz) {
  return { x, z, pitch, yaw: Math.atan2(x - tx, z - tz) }
}
export const glimpses = {
  finch: bank(1.59, -32.58, 0.18, 0.21, -34.65),
  kingfisher: bank(-4.43, -33.58, 0.25, -2.22, -32.38),
  hoopoe: bank(-4.72, -32.22, 0.445, -3.46, -35.15),
  channel: bank(-3.85, -33.54, 0.227, -1.94, -33.91),
  owl: bank(-3.35, -28.88, -0.33, -2.19, -30.48),
}
