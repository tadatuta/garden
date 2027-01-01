import * as T from 'three'
import { rig } from './soma.js'
import { tableau, layout } from './poses.js'
import { likeness } from './likeness.js'
import { varnish } from './incarnate.js'
import { vestment } from './vestment.js'

export function pigment(role, points, joints) {
  const colors = new Float32Array(points.length)
  const tint = new T.Color(role === 'creator' ? 0xc99a7b : role === 'eve' ? 0xfff8e7 : 0xf3e7c7)
  const wash = new T.Color(),
    rose = new T.Color(0xb86541)
  const bell = (n, r) => Math.exp((-n * n) / (r * r))
  const point = new T.Vector3(),
    closest = new T.Vector3()
  const sections = ['Arm', 'ForeArm', 'Hand', 'Leg', 'Shin', 'Foot']
  const lines = Object.fromEntries(
    ['Right', 'Left'].map((side) => [
      side,
      sections.map((n, k) =>
        k % 3 === 2 ? null : new T.Line3(joints[side + n].rest, joints[side + sections[k + 1]].rest)
      ),
    ])
  )
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      a = Math.abs(x),
      y = points[i + 1],
      z = points[i + 2]
    const fingers = T.MathUtils.smoothstep(a, 51, 59)
    const heel = 1 - T.MathUtils.smoothstep(y, 2, 6)
    const toes = heel * T.MathUtils.smoothstep(z, 3, 9)
    const jointsWarmth = bell(y - 96, 1.6) * fingers + bell(y - 5, 2.5) * bell(a - 16, 4)
    const flex = bell(y - 48, 5) + bell(y - 8, 5) + (a > 29 ? bell(y - 118, 4) + bell(y - 100, 6) : 0)
    const front = T.MathUtils.smoothstep(z, -1, 4)
    const fold = bell(y - 82 - a * 0.78, 1.95) * bell(a - 4, 7) * front
    const hollow = bell(a, 1.85) * bell(y - 103, 1.45) * front
    const shadow = bell(y - 148, 5) + bell(y - 90, 7) * bell(a, 6) + bell(y - 129, 9) * bell(a - 15, 4)
    wash
      .copy(tint)
      .lerp(
        rose,
        0.095 * fingers +
          0.09 * jointsWarmth +
          0.13 * toes +
          0.05 * heel +
          0.24 * flex +
          0.15 * shadow +
          0.24 * fold +
          0.25 * hollow
      )
      .multiplyScalar(1 - 0.2 * fold - 0.16 * hollow - 0.07 * heel - 0.08 * jointsWarmth)
      .toArray(colors, i)
    if (role === 'creator' || y > 151) continue
    const line = lines[x < 0 ? 'Right' : 'Left']
    const limb = y < 92 ? (y < 48 ? 4 : 3) : a > 14 && y > 96 ? (y < 118 ? 1 : 0) : -1
    if (limb >= 0) {
      point.fromArray(points, i)
      line[limb].closestPointToPoint(point, true, closest)
      const strength =
        limb < 2
          ? T.MathUtils.smoothstep(a, 14, 21) *
            T.MathUtils.smoothstep(y, 96, 102) *
            (1 - T.MathUtils.smoothstep(a, 46, 53))
          : (1 - T.MathUtils.smoothstep(y, 74, 92)) *
            T.MathUtils.smoothstep(y, 8, 18) *
            T.MathUtils.smoothstep(a, 0, 5)
      point.lerp(closest, strength * (role === 'eve' ? 0.14 : 0.115)).toArray(points, i)
    }
    if (a > 22) continue
    const center = bell(a, 16) * (1 - T.MathUtils.smoothstep(a, 14, 22))
    const waist = bell(y - 111, 13) * center
    const hip = bell(y - 94, 11) * center
    points[i] *=
      1 -
      0.085 * bell(y - 128, 13) * center -
      (role === 'eve' ? 0.17 : 0.085) * waist +
      (role === 'eve' ? 0.07 : -0.06) * hip
    // A continuous transition from the lower abdomen to the adductors.
    // The contour turns into the thigh on either side of the pubic arch.
    const belly = bell(y - 94, 8) * bell(a, 8) * front
    const arch = bell(y - 85, 4.6) * bell(a, 4.6) * front
    points[i + 2] +=
      (role === 'eve' ? 1.65 : 1.15) * belly + 0.96 * arch - 0.5 * fold - 0.58 * hollow - waist * 0.55
    points[i + 1] -= 0.56 * arch
    if (role === 'eve' && z > 0) {
      const chest = bell(a - 7.6, 5.7) * bell(y - 128, 5.4) * T.MathUtils.smoothstep(z, 0, 4)
      points[i + 2] += chest * 4.1
      wash.lerp(rose, 0.28 * bell(a - 8, 1.35) * bell(y - 127, 1.2)).toArray(colors, i)
    }
  }
  return colors
}

function exposed(data) {
  const ids = []
  for (let i = 0; i < data.index.length; i += 3) {
    const a = data.index[i] * 3,
      b = data.index[i + 1] * 3,
      c = data.index[i + 2] * 3
    const p = data.points
    const x = Math.abs(p[a] + p[b] + p[c]) / 3,
      y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3
    if (y < 10 || x > 44 || (y > 141 && x < 12))
      ids.push(data.index[i], data.index[i + 1], data.index[i + 2])
  }
  return new Uint16Array(ids)
}

function portraits(group, table) {
  const layers = []
  group.traverse((mesh) => {
    if (!mesh.isMesh) return
    const attr = mesh.geometry.attributes.position
    layers.push({ attr, source: attr.array.slice(), mesh })
    mesh.frustumCulled = false
  })
  const p = new T.Vector3(),
    second = new T.Vector3()
  function follow(n, point) {
    const joint = table[n]
    return point.sub(joint.rest).applyQuaternion(joint.delta).add(joint.point)
  }
  return () => {
    for (const { attr, source, mesh } of layers) {
      const head = table.Head
      if (!mesh.userData.drape) {
        mesh.quaternion.copy(head.delta)
        follow('Head', mesh.position.setScalar(0))
        continue
      }
      for (let i = 0; i < source.length; i += 3) {
        const y = source[i + 1]
        const [a, b, t] =
          y > 141
            ? ['Chest', 'Head', T.MathUtils.smoothstep(y, 141, 156)]
            : ['Hips', 'Chest', T.MathUtils.smoothstep(y, 99, 141)]
        follow(a, p.fromArray(source, i))
          .lerp(follow(b, second.fromArray(source, i)), t)
          .toArray(attr.array, i)
      }
      attr.needsUpdate = true
      mesh.geometry.computeVertexNormals()
    }
  }
}

// Relax compression folds after dual-quaternion skinning. Restrict the
// stencil to the hip crease in bind space, excluding the hands and abdomen.
function hipCrease(points, index) {
  const neighbours = new Map()
  for (let i = 0; i < points.length; i += 3) {
    const weight =
      T.MathUtils.smoothstep(points[i + 1], 74, 81) * (1 - T.MathUtils.smoothstep(points[i + 1], 90, 98))
    if (weight) neighbours.set(i, { i, weight, ring: new Set() })
  }
  for (let k = 0; k < index.length; k += 3) {
    for (let j = 0; j < 3; j++)
      neighbours
        .get(3 * index[k + j])
        ?.ring.add(3 * index[k + ((j + 1) % 3)])
        .add(3 * index[k + ((j + 2) % 3)])
  }
  const rows = Array.from(neighbours.values(), ({ i, weight, ring }) => ({ i, weight, ring: [...ring] }))
  const tmp = new Float32Array(points.length)
  return (out) => {
    for (let step = 0; step < 4; step++) {
      for (const { i, weight, ring } of rows) {
        for (let k = i; k < i + 3; k++) {
          let sum = 0
          for (const n of ring) sum += out[n + k - i]
          tmp[k] = out[k] + 0.48 * weight * (sum / ring.length - out[k])
        }
      }
      for (const { i } of rows) for (let k = i; k < i + 3; k++) out[k] = tmp[k]
    }
  }
}

export function createGroup(data, lite = false) {
  const group = new T.Group()
  const robe = vestment(lite)
  group.add(robe)
  const actors = Object.entries(layout).map(([role, [x, y, z, scale]]) => {
    const body = new T.Group()
    body.name = role
    const skeleton = rig(data)
    const points = data.points.slice(),
      colors = pigment(role, points, skeleton.table)
    const soften = role === 'creator' ? null : hipCrease(points, data.index)
    const hair = likeness(role, points, colors, data.index)
    const follow = portraits(hair, skeleton.table)
    const geometry = new T.BufferGeometry()
    const attr = new T.BufferAttribute(points.slice(), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometry.setIndex(new T.BufferAttribute(role === 'creator' ? exposed(data) : data.index, 1))
    const skin = new T.Mesh(geometry, varnish(geometry, points, skeleton.table))
    skin.frustumCulled = false
    const root = skeleton.skeleton.bones[0]
    const helper = new T.SkeletonHelper(root)
    helper.visible = false
    helper.renderOrder = 50
    helper.material.depthTest = false
    body.add(skin, hair, helper)
    group.add(body)
    body.position.set(x, -y, z).addScaledVector(skeleton.table.Hips.rest, -scale)
    body.scale.setScalar(scale)
    const pose = (t) => {
      const beat = tableau(role, skeleton, t)
      skeleton.deform(points, attr.array)
      soften?.(attr.array)
      attr.needsUpdate = true
      geometry.computeVertexNormals()
      follow()
      hair.userData.update(t, beat)
    }
    pose(0)
    return { pose, body, skin, helper, skeleton }
  })
  // The landscape composer processes display-space pigments. Encode Three's
  // physically lit materials once, in both the screen and offscreen passes.
  const materials = new Set()
  group.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    materials.add(o.material)
  })
  for (const material of materials) {
    const compile = material.onBeforeCompile.bind(material)
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-pigment'
    material.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        'gl_FragColor = sRGBTransferOETF(gl_FragColor);'
      )
    }
  }
  group.userData.actors = actors
  group.userData.update = (t) => {
    for (const a of actors) a.pose(t)
    robe.userData.update(t)
  }
  return group
}

export function lights(scene) {
  const sky = new T.HemisphereLight(0xfff3de, 0xdec593, 1.85)
  const sun = new T.DirectionalLight(0xfff2d8, 2.15)
  sun.position.set(-4, 7, 4)
  const fill = new T.DirectionalLight(0xe3efff, 0.55)
  fill.position.set(3, 1, 4)
  scene.add(sky, sun, fill)
  return sun
}
