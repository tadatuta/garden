import * as T from 'three'
import { rig } from './soma.js'
import { tableau, layout } from './poses.js'
import { likeness } from './likeness.js'
import { vestment, weave } from './vestment.js'

function pigment(role, points, joints) {
  const colors = new Float32Array(points.length)
  const tint = new T.Color(role === 'creator' ? 0xc3967f : role === 'eve' ? 0xfbf6e3 : 0xefe5cb)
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
    const flex = bell(y - 48, 5) + bell(y - 8, 5) + (a > 29 ? bell(y - 118, 4) + bell(y - 100, 6) : 0)
    const shadow = bell(y - 148, 5) + bell(y - 90, 7) * bell(a, 6) + bell(y - 129, 9) * bell(a - 15, 4)
    wash
      .copy(tint)
      .lerp(rose, 0.18 * flex + 0.19 * shadow)
      .multiplyScalar(0.98 + 0.019 * Math.sin(x * 6 + z * 2) * Math.sin(y * 5))
      .toArray(colors, i)
    if (role === 'creator' || y > 151) continue
    const line = lines[x < 0 ? 'Right' : 'Left']
    const limb = y < 92 ? (y < 48 ? 4 : 3) : a > 14 ? (y < 118 ? 1 : 0) : -1
    if (limb >= 0) {
      point.fromArray(points, i)
      line[limb].closestPointToPoint(point, true, closest)
      const strength =
        limb < 2
          ? T.MathUtils.smoothstep(a, 14, 21) * (1 - T.MathUtils.smoothstep(a, 46, 53))
          : (1 - T.MathUtils.smoothstep(y, 74, 92)) * T.MathUtils.smoothstep(y, 8, 18)
      point.lerp(closest, strength * (role === 'eve' ? 0.14 : 0.115)).toArray(points, i)
    }
    if (a > 18) continue
    const center = bell(a, 16)
    const waist = bell(y - 111, 13) * center
    const hip = bell(y - 94, 11) * center
    points[i] *=
      1 -
      0.085 * bell(y - 128, 13) * center -
      (role === 'eve' ? 0.17 : 0.085) * waist +
      (role === 'eve' ? 0.07 : -0.06) * hip
    points[i + 2] -= waist * 0.78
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

// Keep the canvas grain attached to the original surface through every pose.
function varnish(geometry, points) {
  geometry.setAttribute('groundcoat', new T.BufferAttribute(points, 3))
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: weave() }
    shader.vertexShader =
      'attribute vec3 groundcoat; varying vec3 pigmentCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pigmentCoord=groundcoat/26.;
    `
      )
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec3 pigmentCoord;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 plane=abs(cross(dFdx(pigmentCoord),dFdy(pigmentCoord)));
      plane=plane/max(dot(plane,vec3(1.)),1e-10);
      float patina=dot(plane,vec3(texture2D(grain,pigmentCoord.yz).r,texture2D(grain,pigmentCoord.zx).r,texture2D(grain,pigmentCoord.xy).r));
      diffuseColor.rgb*=.05+patina;
    `
      )
  }
  return material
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
    const hair = likeness(role, points, colors, data.index)
    const follow = portraits(hair, skeleton.table)
    const geometry = new T.BufferGeometry()
    const attr = new T.BufferAttribute(points.slice(), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometry.setIndex(new T.BufferAttribute(role === 'creator' ? exposed(data) : data.index, 1))
    const skin = new T.Mesh(geometry, varnish(geometry, points))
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
      tableau(role, skeleton, t)
      skeleton.deform(points, attr.array)
      attr.needsUpdate = true
      geometry.computeVertexNormals()
      follow()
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
