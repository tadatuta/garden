import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { detail } from '../../src/forms.js'
import { light, loadPanels } from '../../src/world/paint.js'
import { meeting } from '../../src/world/creation.js'
import { beginScene } from '../../src/world/identity.js'
import { terrain } from '../lib/terrain.mjs'

// Use the same world transforms, pigments and clock as the workshop. Only
// draw on interaction. Switching meshes keeps the orbit and phase intact.
export async function viewer(stage) {
  const renderer = new T.WebGLRenderer({ antialias: true })
  const canvas = renderer.domElement
  renderer.setClearColor(0x273730)
  const small = matchMedia('(max-width: 760px)').matches
  const w = {
    cpu: small,
    scene: new T.Scene(),
    ground: terrain(),
    animate: [],
    after: [],
    cast: [],
    block() {},
  }
  detail(w.cpu)
  beginScene(w, 'light')
  light(w, await loadPanels(small))
  const variants = {}
  for (const name of ['main', 'hf']) {
    const local = { ...w, cast: [], scene: new T.Scene() }
    beginScene(local, 'creation')
    meeting(local, name === 'main')
    variants[name] = local.cast[0]
    variants[name].o.updateMatrixWorld()
  }
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 110)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minZoom = 0.65
  orbit.maxZoom = 6
  const ratio = 1280 / 856
  let actor,
    time = 0
  function draw() {
    if (!actor || canvas.hidden) return
    actor.update(actor, time, camera.position)
    renderer.render(scene, camera)
  }
  orbit.addEventListener('change', draw)
  const resize = new ResizeObserver(() => {
    const width = Math.min(small ? 760 : 1440, Math.round(stage.clientWidth * devicePixelRatio))
    renderer.setSize(width, Math.round(width / ratio), false)
    draw()
  })
  resize.observe(stage)
  stage.append(canvas)
  return {
    canvas,
    frame([, u, v, height, yaw = 0, pitch = 0, t = 0]) {
      time = w.uniforms.time.value = t
      const { o } = variants.hf
      const half = (height * o.scale.x) / 2
      Object.assign(camera, {
        left: -half * ratio,
        right: half * ratio,
        top: half,
        bottom: -half,
        zoom: 1,
      })
      camera.updateProjectionMatrix()
      orbit.target.copy(o.localToWorld(new T.Vector3(u - 232, 835 - v, 0)))
      camera.position.setFromSphericalCoords(9, Math.PI / 2 - pitch, yaw).add(orbit.target)
      orbit.update()
      draw()
    },
    seek(t) {
      time = w.uniforms.time.value = t
      draw()
    },
    show(name) {
      actor = variants[name]
      scene.clear().add(actor.o)
      draw()
    },
  }
}
