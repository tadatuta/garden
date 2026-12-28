import { Group } from 'three'
import { X, Z, base } from '../map.js'
import { throneScale as s } from '../stature.js'
import { prince } from '../prince.js'

// The original working model uses a ~4 m captive. Keep its articulation,
// falls, coin trajectories and sound score in one local coordinate system.
// The pool, shadows and event emitters have to follow the same similarity.
export function dais(w, u, v) {
  const cx = X(u),
    cz = Z(v),
    floor = base(u, v)
  const x = (a) => cx + s * (a - cx),
    z = (a) => cz + s * (a - cz),
    y = (a) => floor + s * (a - floor)
  const scene = new Group()
  scene.name = 'Князь и яма'
  scene.scale.setScalar(s)
  scene.position.set(cx, floor, cz).multiplyScalar(1 - s)
  w.scene.add(scene)
  // The native throne shares the world triangles. For other workshop
  // scales expose the inverse transform without cloning the landscape.
  const {
    parameters,
    attributes: { position: p },
  } = w.ground
  const ground =
    s === 1
      ? w.ground
      : {
          parameters: { ...parameters, width: parameters.width / s, height: parameters.height / s },
          attributes: {
            position: {
              getX: (i) => cx + (p.getX(i) - cx) / s,
              getY: (i) => floor + (p.getY(i) - floor) / s,
              getZ: (i) => cz + (p.getZ(i) - cz) / s,
            },
          },
        }
  const local = Object.create(w)
  Object.assign(local, {
    scene,
    ground,
    cast: (w.cast ??= []),
    block: (a, b, r) => w.block(x(a), z(b), s * r),
    pitSound: (a, b, kind, h) => w.pitSound?.(x(a), z(b), kind, y(h)),
    chime: (a, b, k, h, flat) => w.chime?.(x(a), z(b), k, y(h), flat),
    uniforms: { ...w.uniforms, soulSeat: { value: 0 }, soulHem: { value: 0 } },
  })
  prince(local, u, v)
  w.judgement = local.judgement
  w.additionalActors = local.additionalActors ?? 0
  w.uniforms.sink.value.z *= s
  w.uniforms.soulSeat.value = y(local.uniforms.soulSeat.value)
  const fit = () => {
    w.uniforms.soulHem.value = y(local.uniforms.soulHem.value + 3.19) - 3.19
  }
  fit()
  w.animate.push(fit)
  return scene
}
