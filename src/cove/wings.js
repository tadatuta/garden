import { pulse, random } from '../world/rig.js'
import { Studio } from './studio.js'

// Split complete feather tracts BEFORE merging the breast. Every covert,
// shaft and sampled brush coordinate remains in its original drawing space.
export function wing(studio, start, side, pivot, strength = 1, front = false) {
  const part = new Studio(
    studio.world,
    studio.name.split(' · ')[0] + (side < 0 ? ' · левое крыло' : ' · правое крыло')
  )
  part.shapes = studio.shapes.splice(start)
  const mesh = part.finish(pivot)
  mesh.userData.wing = side
  const wings = (studio.wings ??= [])
  wings.push({ mesh, side, strength, front })
}

export function articulate(studio, body, id) {
  const { wings } = studio
  if (!wings?.length) return
  body.userData.coveBird = true
  for (const { mesh } of wings) {
    mesh.position.sub(body.position)
    body.add(mesh)
  }
  const period = 5.43 + 2.915 * random(id, 34),
    phase = period * random(id, 12)
  const rate = 8.375 + 4.74 * random(id, 17)
  studio.world.animate.push((t) => {
    const time = (t + phase) % period
    // Heavy birds rarely spread their wings all the way on the water.
    // A slow stretch has a second, much shorter feather shake on recovery.
    for (const { mesh, side: d, strength, front } of wings) {
      const extend = pulse(time, 0.6, 1.69, 2.07, 3.194)
      const flutter = pulse(time, 2.06, 2.335, 2.87, 3.49)
      const beat = rate * time + d * 0.113
      const fan =
        strength *
        (0.013 +
          0.012 * Math.sin(1.693 * t + phase) +
          0.104 * extend +
          flutter * (0.059 + 0.057 * Math.sin(beat)))
      const lift = strength * (0.061 * extend + 0.034 * flutter * Math.cos(beat))
      if (front) mesh.rotation.set(-0.31 * lift, -0.41 * d * fan, d * fan)
      else mesh.rotation.set(-d * fan, d * fan, -lift)
    }
  })
}
