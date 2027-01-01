import { Group } from 'three'
import { ensemble, night, ready } from '../inferno/cast.js'
import { distanceDetail } from '../world/distance.js'
import { riders } from './ring.js'
import { bath } from './bath.js'
import { procession } from './procession.js'
import { banks } from './banks.js'
import { foreground } from './foreground.js'
import { waters } from './waters.js'

export async function delights(w, data, notify = () => {}) {
  await ready
  const root = new Group()
  root.name = 'Сад земных наслаждений'
  w.scene.add(root)
  const existing = new Set(w.scene.children)
  const cast = ensemble(w, root, data, { garden: true })
  cast.view('garden', 'Сад земных наслаждений', [1, 17.8, 24], [0.31, 1.71, -12])
  cast.views.garden.fov = 55
  const groups = [riders, bath, procession, banks, waters, foreground]
  for (const [i, create] of groups.entries()) {
    await notify(i / groups.length)
    create(cast)
  }
  for (const o of [...w.scene.children]) if (!existing.has(o)) root.add(o)
  const props = { scene: root, cpu: w.cpu }
  distanceDetail(props)
  root.traverse((o) => {
    if (o.isMesh) for (const material of [o.material].flat()) night(material, true)
  })
  w.animate.push((t, eye) => {
    w.followHerd()
    cast.update(t, eye, cast.camera, cast.paused)
    props.detailAt(eye, t)
  })
  return cast
}
