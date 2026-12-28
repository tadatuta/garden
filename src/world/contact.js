import { arrivalFragment, arrivalVertex } from './abyss/arrival.js'
import * as T from 'three'
import { individualVertex } from './individuality.js'
import { creationSlots, skin, vertexRig } from './rig.js'

// A second, texel-aligned shadow frustum around the viewer. It tracks the
// skin matrices in the colour pass, including blinks, turns and strides.
// Only the far, unchanging silhouettes are left in the large baked atlas.
export function localSun(w) {
  const { cpu, uniforms: u } = w
  const size = w.handheld ? 512 : cpu ? 1024 : 2048,
    radius = 11
  const near = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  u.nearShadow = { value: near.depthTexture }
  u.localMatrix = { value: new T.Matrix4() }
  const sun = u.sun.value
  const light = new T.OrthographicCamera(-radius, radius, radius, -radius, 0.1, 72)
  light.position.copy(sun).multiplyScalar(47)
  light.lookAt(0, 0, 0)
  const inv = light.quaternion.clone().invert(),
    anchor = new T.Vector3()
  const make = () =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { time: u.time, arrival: u.arrival, soulSeat: u.soulSeat },
      colorWrite: false,
      vertexShader:
        vertexRig +
        arrivalVertex +
        individualVertex +
        `
      attribute float wind;
      uniform float time, soulSeat;
      void main(){
        #ifdef FEAST
          markOffering();
        #endif
        vec4 p=vec4(position,1.);
        #ifdef ARTICULATED
          p.xyz=individualShape(p.xyz);
          p=deformation()*p;
        #endif
        p=modelMatrix*p;
        #ifdef SOUL
          p.y=min(p.y,soulSeat);
        #endif
        p.x+=wind*(.68*sin(time*1.4+p.x*.64+p.z*.33)+.32*cos(time*2.18+p.z));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:
        arrivalFragment +
        `void main(){
      #ifdef FEAST
        cinder();
      #endif
      gl_FragColor=vec4(1.); }`,
    })
  const solid = make(),
    flexible = skin(make()),
    creation = skin(make(), creationSlots),
    feast = skin(make()),
    soul = skin(make())
  feast.defines.FEAST = 1
  feast.defaultAttributeValues.wind = [0]
  soul.defines.SOUL = 1
  soul.defaultAttributeValues.wind = [0]
  solid.defaultAttributeValues.wind = [0]
  flexible.defaultAttributeValues.wind = [0]
  creation.defaultAttributeValues.wind = [0]
  const depthScene = new T.Scene()
  const proxies = []
  let frameTime = -1
  const previous = new T.Vector3(Infinity, 0, 0)
  const cache = () => {
    w.scene.traverse((o) => {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        o.material.transparent ||
        o.material.depthWrite === false ||
        o === w.water ||
        o.geometry === w.ground ||
        !o.geometry.index
      )
        return
      const flexibleBody = o.material.defines?.ARTICULATED && o.geometry.hasAttribute('joints')
      const surface = flexibleBody
        ? o.material.defines.CREATION
          ? creation
          : o.material.defines.SOUL
            ? soul
            : o.material.defines.FEAST
              ? feast
              : flexible
        : solid
      const proxy = new T.Mesh(o.geometry, surface)
      if (o.boundingSphere) proxy.boundingSphere = o.boundingSphere
      proxy.matrixWorldAutoUpdate = false
      proxy.matrixAutoUpdate = false
      proxy.matrixWorld = o.matrixWorld
      if (flexibleBody) proxy.onBeforeRender = o.onBeforeRender
      depthScene.add(proxy)
      proxies.push([o, proxy])
    })
  }
  w.updateSun = (renderer, eye) => {
    const t = u.time.value
    // A moving skeleton cannot share an earlier pose's shadow. At walking
    // speed the old 230ms interval left an entire shoulder in stale shade.
    if (t === frameTime && previous.equals(eye)) return
    const nearActor = w.cast?.some((a) => {
      if (a.last !== t) return false
      const p = a.o.matrixWorld.elements
      return (p[12] - eye.x) ** 2 + (p[14] - eye.z) ** 2 + (p[13] - eye.y) ** 2 < 18 ** 2
    })
    if (
      !nearActor &&
      t - frameTime >= 0 &&
      t - frameTime < (cpu ? 0.12 : 0.034) &&
      eye.distanceToSquared(previous) < 0.09
    )
      return
    if (!proxies.length) cache()
    frameTime = t
    previous.copy(eye)
    anchor.copy(eye).applyQuaternion(inv)
    const grid = (2 * radius) / size
    anchor.x = Math.round(anchor.x / grid) * grid
    anchor.y = Math.round(anchor.y / grid) * grid
    anchor.applyQuaternion(light.quaternion)
    light.position.copy(anchor).addScaledVector(sun, 47)
    light.updateMatrixWorld()
    u.localMatrix.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    for (const [obj, proxy] of proxies) {
      let parent = obj
      while (parent?.visible) parent = parent.parent
      proxy.visible = !parent
      proxy.geometry = obj.geometry
    }
    renderer.setRenderTarget(near)
    renderer.render(depthScene, light)
    renderer.setRenderTarget(null)
  }
  return () => {
    near.dispose()
    solid.dispose()
    flexible.dispose()
    creation.dispose()
    soul.dispose()
    depthScene.clear()
    proxies.length = 0
  }
}
