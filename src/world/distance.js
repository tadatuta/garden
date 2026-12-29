import { compact } from './compact.js'
import { keyFor } from './reductions.js'
import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

await MeshoptSimplifier.ready

// Meshes that share geometry must also share the simplified buffers.
function eligible(w, object) {
  const g = object.geometry
  return (
    object.isMesh && g.index && g !== w.ground && g.index.count >= 1152 && !object.material.transparent
  )
}

function makeLevels(w, object, s, cache, keepOriginal = false) {
  const g = object.geometry
  const smallSubject = object.material === w.flesh || object.material === w.coat
  if (!g.boundingSphere) g.computeBoundingSphere()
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
    return !result.length || result.length > indices.length * 0.89 ? indices : result
  }
  let mid = smallSubject ? reduce(0.096, 0.022) : reduce(0.32, 0.027)
  // Replace complete, detached components before mobile vertex compaction.
  // Both levels still use the original vertex numbers. Leave the cache intact.
  if (g.userData.keepMidJointPair && mid !== indices) {
    const [root, tip] = g.userData.keepMidJointPair
    const joints = g.attributes.joints
    const keep = (v) => joints.getX(v) === root && joints.getY(v) === tip
    const result = []
    const copy = (list, protectedPart) => {
      for (let i = 0; i < list.length; i += 3) {
        if (keep(list[i]) === protectedPart) result.push(list[i], list[i + 1], list[i + 2])
      }
    }
    copy(mid, false)
    copy(indices, true)
    mid = new indices.constructor(result)
  }
  const far = smallSubject ? reduce(0.022, 0.068) : reduce(0.084, 0.086)
  let lists = [indices, mid, far]
  if (w.handheld) {
    // Shared human templates give many close portraits for the cost
    // of a single mesh. Keep their full near level, even on a phone.
    const detailed = keepOriginal || indices.length < 4800
    const near = detailed ? indices : mid
    // Only after an interrupted launch, drop one more level. Keep the
    // shared portraits at medium detail and all CPU deformations intact.
    const reduced = detailed ? mid : far
    lists = compact(g, w.recovery ? [reduced, reduced, far] : [near, mid, far]) ?? lists
  }
  const levels = new Map([[lists[0], g]])
  if (lists[0] !== indices) g.setIndex(new T.BufferAttribute(lists[0], 1))
  return lists.map((ids) => {
    if (!levels.has(ids)) {
      const small = new T.BufferGeometry()
      for (const [key, value] of Object.entries(g.attributes)) small.setAttribute(key, value)
      small.setIndex(new T.BufferAttribute(ids, 1))
      small.boundingSphere = g.boundingSphere
      levels.set(ids, small)
    }
    return levels.get(ids)
  })
}

// Compact each completed district while there is still room for the
// next one. Shared sitters are copied and repainted by later workshops.
export function mobileLevels(w, cache) {
  if (!w.handheld || !MeshoptSimplifier.supported) return
  const ready = new WeakMap(),
    scale = new T.Vector3()
  function shared() {
    return new Set(Array.from(w.poses?.values() ?? [], (o) => o.geometry))
  }
  return {
    collect() {
      const pending = shared()
      w.scene.updateMatrixWorld()
      w.scene.traverse((o) => {
        if (!eligible(w, o) || ready.has(o.geometry) || pending.has(o.geometry)) return
        scale.setFromMatrixScale(o.matrixWorld)
        ready.set(o.geometry, makeLevels(w, o, Math.max(scale.x, scale.y, scale.z, 0.001), cache))
      })
    },
    ready,
    shared,
  }
}

export function distanceDetail(w, cache, mobile) {
  if (!MeshoptSimplifier.supported) return
  const entries = [],
    sources = new Map(),
    derived = new Set()
  const scale = new T.Vector3()
  const shared = mobile?.shared()
  w.scene.updateMatrixWorld()
  w.scene.traverse((object) => {
    if (!eligible(w, object) && !mobile?.ready.has(object.geometry)) return
    const g = object.geometry
    scale.setFromMatrixScale(object.matrixWorld)
    const s = Math.max(scale.x, scale.y, scale.z, 0.001)
    const smallSubject = object.material === w.flesh || object.material === w.coat
    let levels = sources.get(g)
    if (!levels) {
      levels = mobile?.ready.get(g) ?? makeLevels(w, object, s, cache, shared?.has(g))
      for (const level of levels) if (level !== g) derived.add(level)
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
