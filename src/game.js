import * as T from 'three'
import {paints,randomSeed} from './paint.js'
import {landscape} from './land.js'
import {berry,fountain,roseHouse} from './towers.js'
import {detail} from './forms.js'
import {airFish,flock,finch,lilies,pollen} from './life.js'
import {walker,ready} from './walker.js'

function createScene(renderer,zone,cpu){
  detail(cpu)
  const scene=new T.Scene(),paint=paints(zone===2,cpu,zone===0),blocks=[]
  const world={scene,...paint,blocks,cpu,dark:zone===2,r:randomSeed(15735),animate:[],zone,
    block:(x,z,r)=>blocks.push([x,z,r])}
  landscape(world)
  fountain(world)
  roseHouse(world,-19,-12,1.13)
  roseHouse(world,19,-16,1.25)
  roseHouse(world,-12,-30,1.52,true)
  roseHouse(world,19,27,1.2,true)
  berry(world,-4.4,14.6,1.55)
  finch(world,5.48,11.95,.97)
  lilies(world)
  airFish(world,-.865,.87)
  flock(world)
  berry(world,-10,-26,1.65)
  paint.bake(scene,renderer)
  pollen(world)
  return world
}
export async function game(canvas,zone,input){
  await ready
  const gl=canvas.getContext('webgl2',{powerPreference:'high-performance'})
  if(!gl)throw new Error('WebGL 2 недоступен. Включите аппаратное ускорение в браузере.')
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.04,320)
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const cpu=debug&&/swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.fov=camera.aspect<1?79:64
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(cpu?.68:1.5,devicePixelRatio))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize();window.addEventListener('resize',resize)
  const world=createScene(renderer,zone,cpu)
  if(cpu){
    // Avoid repeating the full reflection pass on software renderers.
    const reflect=world.water.onBeforeRender
    let lastPose=null
    world.water.onBeforeRender=function(...args){
      if(!lastPose||!lastPose.equals(camera.matrixWorld)){
        reflect.apply(this,args)
        lastPose=camera.matrixWorld.clone()
      }
    }
  }
  const player=walker(world,camera)
  input.bind(player);world.step=input.sound.step
  let elapsed=0,last=0,playing=true
  function frame(now){
    if(!playing)return
    const dt=Math.max(0,Math.min(.125,(now-last)/1000))
    elapsed+=dt;last=now
    player.tick(dt)
    input.sound.mix(camera,zone)
    world.uniforms.t.value=elapsed
    for(const fn of world.animate)fn(elapsed)
    renderer.render(world.scene,camera)
  }
  if(!location.search.includes("still"))renderer.setAnimationLoop(frame)
  frame(performance.now());canvas.dataset.loaded="true"
  return {player,camera,world,renderer,set playing(value){playing=value;player.clear()}}
}
