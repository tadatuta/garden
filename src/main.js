import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import './style.css'
import {initAtlas} from './atlas.js'
import {game} from './game.js'
const atlas=document.querySelector('#atlas'),view=document.querySelector('#view')
initAtlas()
const run=await game(view,1)
const p=run.player
window.onkeydown=e=>{
  if(e.code==='KeyM'||(e.code==='Escape'&&!atlas.hidden)){
    document.exitPointerLock?.()
    atlas.hidden=!atlas.hidden
    run.playing=atlas.hidden
  }else p.keys.add(e.code)
}
window.onkeyup=e=>p.keys.delete(e.code)
window.onblur=p.clear
view.onclick=()=>view.requestPointerLock?.()?.catch(()=>{})
window.onmousemove=e=>{
  if(document.pointerLockElement||e.buttons&&e.target===view)p.turn(e.movementX*.0025,e.movementY*.0025)
}
setTimeout(()=>document.querySelector('#help').hidden=true,6800)
