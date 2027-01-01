import { impulses } from './events.js'
import { distanceDetail } from '../world/distance.js'
import { Group } from 'three'
import { ensemble, ready, night } from './cast.js'
import { siege } from './siege.js'
import { tree } from './tree.js'
import { music } from './music.js'
import { throne } from './throne.js'

export async function populate(w, data, notify = () => {}) {
  await ready
  const root = new Group()
  root.name = 'Ад'
  w.scene.add(root)
  const landscape = new Set(w.scene.children)
  const cast = ensemble(w, root, data)
  cast.view('hell', 'Правая створка', [52, 18, 56], [55, 6.4, 22])
  cast.views.hell.fov = 52
  const zones = [music, throne, tree, siege]
  for (const [i, build] of zones.entries()) {
    await notify(i / zones.length)
    build(cast)
  }
  // Model.place adds sculptures directly to the scene. Keep the new props
  // in this wing so their distance levels and visibility follow the crowd.
  for (const child of [...w.scene.children]) if (!landscape.has(child)) root.add(child)
  const props = { scene: root, cpu: w.cpu }
  distanceDetail(props)
  root.traverse((o) => {
    if (!o.isMesh) return
    for (const m of [o.material].flat()) night(m)
  })
  w.animate.unshift((t) => impulses(w, t))
  w.animate.push((t, eye) => {
    root.visible = eye.x > 6 || eye.z > 60
    if (root.visible) {
      cast.update(t, eye, cast.camera, cast.paused)
      props.detailAt(eye, t)
    }
  })
  return cast
}
