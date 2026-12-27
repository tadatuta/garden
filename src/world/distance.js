import { keyFor } from './reductions.js'
import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

await MeshoptSimplifier.ready

// Reuse vertex data and its pigment coordinates across all levels.
// Distances below are measured to the nearest surface, in metres.
export function distanceDetail(w, cache) {
  if (!MeshoptSimplifier.supported) return
  const entries = [],
    sources = new Map(),
    derived = new Set()
  const scale = new T.Vector3()
  w.scene.updateMatrixWorld()
  w.scene.traverse((object) => {
    const g = object.geometry
    if (
      !object.isMesh ||
      !g.index ||
      g === w.ground ||
      g.index.count < 1152 ||
      object.material.transparent
    )
      return
    scale.setFromMatrixScale(object.matrixWorld)
    const s = Math.max(scale.x, scale.y, scale.z, 0.001)
    if (!g.boundingSphere) g.computeBoundingSphere()
    const smallSubject = object.material === w.flesh || object.material === w.coat
    let levels = sources.get(g)
    if (!levels) {
      const { array: indices } = g.index
      let checked = false
      const reduce = (ratio, error) => {
        const key = cache && keyFor(g, s, ratio, error)
        let result = cache?.get(key)
        if (!result) {
          // A clipped triangle can refer to an excised vertex. Catch it
          // before passing the array into WASM, once per uncached mesh.
          if (!checked) {
            const count = g.attributes.position.count
            for (let i = 0; i < indices.length; ++i) {
              if (indices[i] >= count)
                throw new RangeError(
                  (object.name || g.uuid) +
                    ' triangle ' +
                    Math.floor(i / 3) +
                    ' references vertex ' +
                    indices[i]
                )
            }
            checked = true
          }
          result = MeshoptSimplifier.simplify(
            indices,
            g.attributes.position.array,
            3,
            3 * Math.floor((indices.length * ratio) / 3),
            error / s,
            ['ErrorAbsolute', 'Prune', 'Permissive']
          )[0]
          if (cache) cache.set(key, result)
        }
        if (!result.length || result.length > indices.length * 0.89) return g
        const small = new T.BufferGeometry()
        for (const [key, value] of Object.entries(g.attributes)) small.setAttribute(key, value)
        small.setIndex(new T.BufferAttribute(result, 1))
        small.boundingSphere = g.boundingSphere
        derived.add(small)
        return small
      }
      levels = smallSubject
        ? [g, reduce(0.096, 0.022), reduce(0.022, 0.068)]
        : [g, reduce(0.32, 0.027), reduce(0.084, 0.086)]
      sources.set(g, levels)
    }
    // Also bound the cost of rendering into the static depth atlas.
    object.geometry = levels[1]
    entries.push({ object, levels, smallSubject, r: g.boundingSphere.radius * s })
  })
  const centre = new T.Vector3(),
    previous = new T.Vector3(Infinity, 0, 0)
  let last = -Infinity
  w.detailAt = (eye, time) => {
    if (previous.distanceToSquared(eye) < 0.64 && time - last < 0.81) return
    previous.copy(eye)
    last = time
    w.scene.updateMatrixWorld()
    for (const { object, levels, smallSubject, r } of entries) {
      centre.copy(levels[0].boundingSphere.center).applyMatrix4(object.matrixWorld)
      const d = centre.distanceTo(eye) - r
      object.geometry = levels[d < (smallSubject ? 7 : 19) ? 0 : d < (smallSubject ? 25 : 51) ? 1 : 2]
    }
  }
  const dispose = w.dispose
  w.dispose = () => {
    for (const { object, levels } of entries) object.geometry = levels[0]
    for (const g of derived) g.dispose()
    dispose()
  }
}
