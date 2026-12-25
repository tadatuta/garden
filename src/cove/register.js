// Local drawing coordinates are pixels in a 2250-wide study, not world units.
// The optical axis points slightly down from a rise north of the main lake.
export const sheet = [2250, 1800],
  cx = 943,
  cy = 671,
  focal = 1660
export const perch = { x: 0, z: -25.5, y: 2.85, pitch: -0.111, yaw: 0 }
export const viewAngle = (aspect) =>
  (2 * Math.atan(Math.max(1280, 2000 / Math.max(0.88, aspect)) / (2 * focal)) * 180) / Math.PI
