import * as T from 'three'
import {color,clamp,mix,fb,TAU} from './paint.js'
import {Forms,radial} from './forms.js'

function shore(x,z){
  return Math.hypot(x*.775,z+8)+.6*fb(x*.16,z*.16)-14
}
function trail(x,z){
  return Math.min(Math.abs(z-9-1.1*Math.sin(x*.36)),Math.abs(x+Math.sin(z*.48)*.75)*(z<8?1000:1),Math.abs(shore(x,z)-3))
}
export function height(x,z){
  const d=shore(x,z),h=clamp((d+2)/6)
  const hills=clamp((Math.hypot(x,z)-18)/26)
  return -.54+h*(1.12+.48*fb(x*.11,z*.11)+hills*(2.8+4.6*fb(x*.047,z*.047)))
}
function ground(world){
  const {paint,scene,dark}=world
  const n=world.cpu?94:158
  const g=new T.PlaneGeometry(136,136,n,n).rotateX(-Math.PI/2)
  const p=g.attributes.position,colors=new Float32Array(p.count*3)
  const grass=color(dark?0x473d35:world.zone===0?0x326c38:0x76832d),warm=color(dark?0x9b6244:world.zone===0?0x9cb960:0xc1bf54)
  const path=color(dark?0xbd8862:0xdbc17b)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    p.setY(i,height(x,z))
    const hue=.6+.53*fb(x*.18,z*.18)
    const edge=clamp((1.44-trail(x,z)+fb(x,z)*.28)*1.4)
    grass.clone().lerp(warm,hue).lerp(path,edge*.84)
      .multiplyScalar(1+.116*fb(x*1.75,z*1.75)).toArray(colors,i*3)
  }
  g.computeVertexNormals()
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('wind',new T.BufferAttribute(new Float32Array(p.count),1))
  world.ground=g
  scene.add(new T.Mesh(g,paint))
}
// Leaves consist of a raised midrib, two gently cupped edges and a curled tip.
export function blade(f,x,y,z,a,h,width,spread,c,w=.06){
  const g=new T.PlaneGeometry(1,1,2,4),p=g.attributes.position
  const dx=Math.sin(a),dz=Math.cos(a)
  for(let k=0;k<5;k++){
    const t=k/4
    for(let j=-1;j<=1;j++){
      const u=(.02+Math.sin(t*Math.PI)**.75)*width*j,v=spread*t**1.25
      p.setXYZ(k*3+j+1,x+dx*v+dz*u,y+t*h+.38*spread*Math.sin(t*3)-Math.abs(u)*.38,z+dz*v-dx*u)
    }
  }
  g.computeVertexNormals()
  f.ink(g,(_x,_y,_z,i)=>color(c).multiplyScalar((i%3===1?1.14:.96)*(.69+.38*i/15)),py=>(py-y)*w)
}

function meadow(world){
  const {r,scene,paint}=world
  // Short grass in patches, bent in the vertex shader.
  const verts=[],cols=[],winds=[],indices=[]
  for(let i=0;i<(world.cpu?4100:25000);i++){
    const x=r(-36,36),z=r(-34,36),y=height(x,z)
    if(y<.05||trail(x,z)<r(.67,1.25))continue
    const shade=color(r()<.42?0xd4c85c:0x93a636).multiplyScalar(r(.73,1.04))
    for(let j=-1;j<2;j++){
      const idx=winds.length,h=r(.08,.34)*(1+j*.13)
      const a=r(0,TAU),dx=Math.sin(a)*.035,dz=Math.cos(a)*.035
      verts.push(x-dx,y-.045,z-dz,x+dx,y-.045,z+dz,x+j*.106,y+h,z+dz*2)
      indices.push(idx,idx+1,idx+2);winds.push(0,0,h*.31)
      cols.push(.26,.32,.084,.27,.33,.07,shade.r,shade.g,shade.b)
    }
  }
  const grass=new T.BufferGeometry()
  grass.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  grass.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  grass.setAttribute('wind',new T.Float32BufferAttribute(winds,1))
  grass.setIndex(indices);grass.computeVertexNormals()
  scene.add(new T.Mesh(grass,paint))
  for(let j=0;j<(world.cpu?2:5);j++){
    const f=new Forms()
    for(let i=0;i<(world.cpu?40:92);i++){
      const x=r(-26,26),z=r(-28,31),y=height(x,z)-.04
      if(y<-.15||trail(x,z)<1)continue
      const h=r(.18,.73)*(y<.18?1.9:1)
      radial(7,(dx,dz,a)=>blade(f,x,y,z,a,r(.24,1)*h,h*.095,r(.24,.8)*h,r()<.45?0x95a231:0x626f25,.14))
      if(r()<.63){
        const shade=[0xe55b39,0xfff2c4,0x95cadd,0xffc140][i%4],py=y+h*1.35
        f.rod([x,y,z],[x,py,z],.015,.008,0x4c6623,4)
        radial(5,(dx,dz,a)=>f.oval([x+dx*.07,py,z+dz*.07],[.047,.024,.089],shade,[-.27,a,0],6))
        f.oval([x,py+.012,z],[.048,.047,.048],0xffb31e,[],6)
      }
    }
    scene.add(f.mesh(paint))
  }
}

function treeTemplate(r,paint,dark,far=false,cpu=false){
  const f=new Forms(),oak=0x5e422a
  f.curl([[0,-.5,0],[.1,1.8,0],[-.24,3.4,.1],[.04,5.8,.31]],[.39,.215,.17,.035],oak,12)
  if(cpu&&far){
    if(!dark)f.oval([0,4.22,0],[2.56,2.91,2.51],0x627839,[],14)
    return f.mesh(paint)
  }
  radial(far?5:8,(x,z,a,i)=>{
    const y=r(1.7,4.2),d=r(.8,1.75)
    f.curl([[0,y,0],[x*.67,y+.32,z*.64],[x*d,y+1.18,z*d],[x*d*1.18,y+2,z*d*1.16]],[.14,.085,.065,.01],0x513e2b,9,5)
    f.curl([[0,.6,0],[.24*x,.17,.24*z],[x,-.1,z]],[.14,.15,.02],oak,6,5)
    if(dark)return
    const p=[x*d,y+1.7,z*d],c=color(i%2?0x5b7126:0x788431)
    f.oval(p,[1.44,1.77,1.36],(px,py,pz)=>c.clone().multiplyScalar(r(.79,1.11)+.185*(py-p[1])),[0,a,.18],12,.04)
    if(far) return
    for(let j=0;j<(cpu?7:49);j++){
      const u=r(0,TAU),v=r(-1.32,1.42),s=r(.065,.235)
      const center=[p[0]+Math.sin(u)*Math.cos(v)*1.41,p[1]+Math.sin(v)*1.75,p[2]+Math.cos(u)*Math.cos(v)*1.41]
      f.oval(center,[s*.8,s*.57,s],v<-.44?0x657128:(j%4?0x899434:0xb1aa45),[r(-.6,.8),u,0],5,.054)
    }
  })
  return f.mesh(paint)
}
export function landscape(world){
  const {r,scene,paint,dark,block}=world
  ground(world)
  if(!dark)meadow(world)
  const f=new Forms()
  radial(67,(dx,dz,a,i)=>{
    const dist=r(61,102),h=r(5,22),s=r(7,25)
    f.oval([dx*dist,-2,dz*dist],[s,h,s*.87],dark?0x31242a:(i%3?0x2f6372:0x638983),[0,a,r(-.37,.37)],14)
    if(i%3===0)f.curl([[dx*dist,0,dz*dist],[dx*dist+1,h*.86,dz*dist],[dx*dist+4,h*1.46,dz*dist+1]], [s*.6,4,.02],dark?0x2d272a:0x2c5a75,9,9)
  })
  const peaks=f.mesh(world.solid)
  peaks.renderOrder=4
  scene.add(peaks)
  const tree=treeTemplate(r,world.solid,dark,false,world.cpu),distant=treeTemplate(r,world.solid,dark,true,world.cpu)
  function plant(x,z,s){
    const mesh=(Math.hypot(x,z)>27?distant:tree).clone()
    mesh.rotation.y=r(0,TAU);mesh.position.set(x,height(x,z),z)
    mesh.scale.setScalar(s);scene.add(mesh);block(x,z,.31*s)
  }
  for(let i=0;i<(world.cpu?37:60);i++){
    const a=i*TAU/(world.cpu?37:60),d=r(29,44)
    if(Math.abs(Math.sin(a)*d-9)>2.4 && Math.abs(Math.sin(a)*d-21)>1.7)plant(Math.cos(a)*d,Math.sin(a)*d,r(.54,1.27))
  }
  for(const [x,z,s] of [[-8,16,1.38],[10,15,1.18],[9,16,1.1],[12,14,.92],[-13,13,.8],[-15,14,.9],[6,25,.74],[-6,23,1.15],[15,21,.74],[26,7,1.1],[-25,-2,1.34],[-25,-4,.84]])plant(x,z,s)
}
