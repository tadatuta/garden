import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { X, Z, height } from '../world/map.js'
import { terrainY } from '../world/grove.js'
import { rig } from '../genesis/soma.js'
import { pigment } from '../genesis/group.js'
import { likeness } from '../genesis/likeness.js'
import { varnish } from '../genesis/incarnate.js'
import { stance, turn, poses } from './stance.js'
import { study } from './portraits.js'
import { headdress, mantle } from './heads.js'

export const ready = MeshoptSimplifier.ready
const vec = (...a) => new T.Vector3(...a)
const paint = new T.Color()
const tones = [0xe4ba91, 0xdbc2a8, 0xbe8967, 0xce9d79, 0xe6cdaf, 0xc19474, 0xb47d55]
const compiled = new WeakSet()
export function night(material, daylight = false) {
  if (compiled.has(material) || material.isShaderMaterial) return
  compiled.add(material)
  const fn = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + (daylight ? '-orchard' : '-ember')
  material.onBeforeCompile = (shader, renderer) => {
    fn(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <colorspace_fragment>',
      daylight
        ? `
     gl_FragColor = sRGBTransferOETF(gl_FragColor);
     float mist=1.-exp(-0.010*max(gl_FragCoord.z/gl_FragCoord.w-10.,0.));
     gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.99,.985,.96),vec3(.55,.61,.60),mist);
   `
        : `
     gl_FragColor = sRGBTransferOETF(gl_FragColor);
     float mist=1.-exp(-0.014*max(gl_FragCoord.z/gl_FragCoord.w-7.,0.));
     float smoke=smoothstep(8.,30.,-cameraPosition.z);
     vec3 shade=gl_FragColor.rgb*mix(vec3(.86,.82,.81),vec3(.77,.56,.44),smoke);
     gl_FragColor.rgb=mix(shade,mix(vec3(.19,.135,.113),vec3(.22,.123,.071),smoke),mist);
   `
    )
  }
}
function topology(data, compact, mask) {
  const ids = []
  for (let k = 0; k < data.index.length; k += 3) {
    const i = data.index[k],
      j = data.index[k + 1],
      l = data.index[k + 2]
    const y = (data.points[3 * i + 1] + data.points[3 * j + 1] + data.points[3 * l + 1]) / 3
    if ((mask === 'bust' && y < 152.5) || (mask === 'neck' && y > 151)) continue
    ids.push(i, j, l)
  }
  let index = new Uint16Array(ids)
  if (compact)
    index = MeshoptSimplifier.simplify(
      index,
      data.points,
      3,
      (mask === 'bust' ? 1400 : 2450) * 3,
      0.06
    )[0]
  const order = new Map()
  for (const i of index) if (!order.has(i)) order.set(i, order.size)
  return {
    ids: [...order.keys()],
    index: new T.BufferAttribute(
      Uint16Array.from(index, (i) => order.get(i)),
      1
    ),
  }
}
function subset(list, source) {
  const out = new Float32Array(list.length * 3)
  let k = 0
  for (const id of list) {
    out[k++] = source[id * 3]
    out[k++] = source[id * 3 + 1]
    out[k++] = source[id * 3 + 2]
  }
  return new T.BufferAttribute(out, 3)
}
function dye(profile, list, spec) {
  const { colors, points, base } = profile
  const dye = new T.Color(spec.skin)
  dye.r /= base.r
  dye.g /= base.g
  dye.b /= base.b
  const out = subset(list, colors)
  for (let k = 0; k < list.length; k++) {
    const i = 3 * list[k],
      x = Math.abs(points[i]),
      y = points[i + 1],
      z = points[i + 2]
    paint.fromBufferAttribute(out, k).multiply(dye)
    const cloth = spec.cloth && y < 146 && y > 92 && x < 42
    const skirt = spec.skirt && x < 24 && y < 101 && y > 70 + 1.3 * Math.sin(x)
    if (skirt || cloth) {
      paint.setHex(skirt ? spec.skirt : spec.cloth)
      const seam = skirt ? y - 70 - 1.3 * Math.sin(x) : 146 - y
      paint.multiplyScalar(0.74 + 0.2 * Math.sin(x * 0.93 + z * 0.7 + y * 0.12) + 0.055 * Math.sin(y * 7))
      if (seam < 1.6) paint.lerp(new T.Color(0xc59242), 0.54)
    }
    out.setXYZ(k, paint.r, paint.g, paint.b)
  }
  return out
}

export function ensemble(w, root, data, { garden = false } = {}) {
  const actors = [],
    templates = new Map(),
    meshes = new Map()
  const ground = w.ground ? (x, z) => terrainY(w.ground, x, z) : height
  const small = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 })
  night(small, garden)
  const map = {}
  function view(key, name, at, to) {
    const [x, y, z] = at
    const dx = x - to[0],
      dz = z - to[2]
    map[key] = {
      name,
      x,
      y,
      z,
      yaw: Math.atan2(dx, dz),
      pitch: Math.atan2(to[1] - y, Math.hypot(dx, dz)),
      flight: true,
    }
  }
  function template(type, joints, portrait) {
    const key = type + '/' + (portrait?.name ?? '')
    if (!templates.has(key)) {
      const points = data.points.slice(),
        colors = pigment(type, points, joints)
      const role = portrait ? (portrait.closed ? 'eve' : 'adam') : type
      const face = likeness(role, points, colors, data.index, false, portrait).children[0]
      const skin = new T.BufferGeometry()
      const mat = varnish(skin, points, joints)
      night(mat, garden)
      night(face.material, garden)
      templates.set(key, {
        points,
        colors,
        face,
        skin,
        mat,
        base: new T.Color(type === 'eve' ? 0xfff8e7 : type === 'creator' ? 0xc99a7b : 0xf3e7c7),
      })
    }
    return templates.get(key)
  }
  function fig(input) {
    if (input.pose && !poses[input.pose]) throw Error('Unknown pose ' + input.pose)
    const id = actors.length
    const spec = { size: 2.45, ...poses[input.pose], ...input }
    if (garden) {
      spec.skin ??= [0xefcfaa, 0xf7e4c0, 0xc68d5f, 0xe6c29a, 0xf1d6b0, 0xf9eccf, 0xd4a47d][(id * 3) % 7]
      spec.hair ??= (
        spec.female ? ['gold', 'gold', 'auburn', 'dark'] : ['dark', 'auburn', 'gold', 'black', 'dark']
      )[id % (spec.female ? 4 : 5)]
      spec.portrait ??= spec.female
        ? ['sun', 'rest', 'sun', 'glance'][id % 4]
        : ['glance', 'turn', 'sun', 'rest', 'follow'][id % 5]
    }
    spec.skin ??= tones[(id * 11 + (spec.female ? 1 : 2)) % tones.length]
    const g = new T.Group()
    root.add(g)
    g.name = spec.name
    g.userData.height = spec.size
    const [x, y, z] = spec.xyz ?? [X(spec.at[0]), 0, Z(spec.at[1])]
    g.position.set(x, y, z)
    g.quaternion.copy(turn(spec.yaw, spec.pitch, spec.roll))
    const actor = rig(data)
    const j = actor.table,
      unit = spec.size / 175
    const origin = j[spec.headOnly ? 'Head' : 'Hips'].rest
    const type = spec.female
      ? 'eve'
      : !garden && !spec.demon && id % 5 === 2 && !spec.headOnly
        ? 'creator'
        : 'adam'
    const profile = template(type, j, study(spec, id, garden))
    const mask = spec.headOnly ? 'bust' : spec.customHead || spec.demon ? 'neck' : 'full'
    const inv = g.quaternion.clone().invert()
    const local = (a) =>
      vec(...a)
        .sub(g.position)
        .applyQuaternion(inv)
        .divideScalar(unit)
        .add(origin)
    const sample = (beat) => {
      stance(actor, spec, local, beat)
      const out = new Float32Array(data.points.length)
      actor.deform(profile.points, out)
      return out
    }
    let still = sample(0)
    if (!spec.pelvis && !spec.headOnly) {
      const p = vec()
      let bottom = -Infinity
      for (let i = 0; i < still.length; i += 3) {
        p.fromArray(still, i).sub(origin).applyQuaternion(g.quaternion).multiplyScalar(unit)
        if (p.y > 0) continue
        bottom = Math.max(bottom, (spec.xyz ? y : ground(x + p.x, z + p.z)) - p.y)
      }
      g.position.y = bottom + (spec.at?.[2] ?? 0)
      if (spec.armL?.target || spec.armR?.target) still = sample(0)
    }
    if (spec.block !== false && !spec.headOnly) w.block(x, z, spec.size * 0.122)
    const start = Object.fromEntries(
      Object.entries(j).map(([n, b]) => [
        n,
        { p: b.point.clone().sub(origin).multiplyScalar(unit), q: b.delta.clone() },
      ])
    )
    const sockets = []
    const attach = (bone, o) => {
      const node = new T.Group()
      const from = start[bone]
      node.position.copy(from.p)
      node.quaternion.copy(from.q)
      node.add(o)
      g.add(node)
      sockets.push({ node, from, to: j[bone] })
      return node
    }
    g.userData.attach = attach
    g.userData.joint = (bone) => g.localToWorld(start[bone].p.clone())
    if (!spec.customHead) {
      const hood = headdress(spec, id, garden)
      hood.scale.setScalar(unit)
      attach('Head', hood)
    }
    const face = profile.face.clone()
    face.position.copy(j.Head.rest).multiplyScalar(-unit)
    face.scale.setScalar(unit)
    if (mask !== 'neck') attach('Head', face)
    const end = sample(1)
    const hair = spec.tresses ? mantle(spec, unit, start, j, origin) : null
    if (hair) g.add(hair)
    function build(low, a, b) {
      const key = mask + low
      if (!meshes.has(key)) meshes.set(key, topology(data, low, mask))
      const { ids, index } = meshes.get(key)
      const geo = new T.BufferGeometry()
      geo.setIndex(index)
      geo.setAttribute('position', subset(ids, a))
      geo.setAttribute('color', dye(profile, ids, spec))
      geo.morphAttributes.position = [subset(ids, b)]
      if (!low)
        for (const n of ['groundcoat', 'nail'])
          geo.setAttribute(n, subset(ids, profile.skin.getAttribute(n).array))
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      return geo
    }
    const low = build(true, still, end)
    // Distant processions use the same vertices, colours and animated
    // endpoints. Share one coarser index across all the distant figures.
    const reduced = meshes.get(mask + true)
    if (garden && !reduced.far) {
      reduced.far = new T.BufferAttribute(
        MeshoptSimplifier.simplify(
          low.index.array,
          subset(reduced.ids, data.points).array,
          3,
          540 * 3,
          0.08
        )[0],
        1
      )
    }
    still = null
    const body = new T.Mesh(low, small)
    body.position.copy(origin).multiplyScalar(-unit)
    body.scale.setScalar(unit)
    g.add(body)
    const high = () => build(false, sample(0), sample(1))
    const rank = {
      hair,
      indices: reduced,
      actor,
      spec,
      g,
      face,
      body,
      low,
      profile,
      high,
      origin,
      unit,
      sockets,
      id,
    }
    actors.push(rank)
    return g
  }
  const p = vec()
  const projection = new T.Matrix4(),
    frustum = new T.Frustum(),
    volume = new T.Sphere()
  function update(t, eye, camera, paused = false) {
    // A 12-degree crop can fill the screen with an otherwise distant head.
    // Promote only subjects in the zoomed frustum, including on pause.
    const zoom =
      camera && camera.fov < 64
        ? Math.tan((camera.fov * Math.PI) / 360) / Math.tan((32 * Math.PI) / 180)
        : 1
    if (camera && (garden || zoom < 1)) {
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      )
    }
    // Spend the first upload on the largest subject in the new view.
    // Paused views get one draw, so finish all visible upgrades together.
    let budget = paused ? Infinity : w.cpu ? 1 : 2
    const nearest = actors.map((a) => {
      const size = a.spec.size
      a.g.getWorldPosition(volume.center)
      volume.radius = size * (a.spec.headOnly ? 0.1 : 0.64)
      const range = volume.center.distanceTo(eye) / size
      const onScreen = camera && (garden || zoom < 1) && frustum.intersectsSphere(volume)
      return { a, range: onScreen ? range * zoom : garden && camera ? Math.max(7, range) : range }
    })
    nearest.sort((a, b) => a.range - b.range)
    for (const { a, range } of nearest) {
      const { spec, body, face, profile, low, origin, sockets, unit, id } = a
      const near = spec.headOnly || range < (w.cpu ? 3.2 : 5)
      if (near && body.geometry === low && budget > 0) {
        budget--
        body.geometry = a.high()
        body.material = profile.mat
        body.updateMorphTargets()
      } else if (!near && range > (w.cpu ? 4.6 : 6.2) && body.geometry !== low) {
        body.geometry.dispose()
        body.geometry = low
        body.material = small
        body.updateMorphTargets()
      }
      if (garden && body.geometry === low) {
        low.setIndex(range > 17 ? a.indices.far : a.indices.index)
      }
      face.visible = body.geometry !== low
      if (range > 19 && !spec.headOnly) continue
      const b = 0.5 - 0.5 * Math.cos(t * (1.16 + 0.26 * Math.sin(4.3 * id)) + 2.4 * id)
      body.morphTargetInfluences[0] = b
      if (a.hair) a.hair.morphTargetInfluences[0] = b
      for (const { from, to, node } of sockets) {
        node.position.lerpVectors(from.p, p.copy(to.point).sub(origin).multiplyScalar(unit), b)
        node.quaternion.slerpQuaternions(from.q, to.delta, b)
      }
    }
  }
  return { w, view, root, actors, fig, views: map, update }
}
