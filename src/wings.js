import * as T from 'three'
import {Forms,radial} from './forms.js'
import {height,blade} from './land.js'
import {airFish,finch,lilies} from './life.js'
import {color,TAU} from './paint.js'

const rose=0xe8817b,blush=0xffc9ad,red=0xc15959,ivory=0xf3dfb6,black=0x17141a,gold=0xdd9c39
const zero=[0,0,0]
function owl(f,x,y,z,s){
  const p=(a,b,c)=>[x+a*s,y+b*s,z+c*s]
  const oval=(a,b,c,w,h,d,t,angle=0)=>f.oval(p(a,b,c),[w*s,h*s,d*s],t,[0,0,angle])
  oval(0,0,0,.59,.9,.5,0x927a56)
  oval(0,-.01,.21,.464,.7,.36,0xbb9d70)
  oval(0,.68,0,.719,.605,.57,0x6e553b)
  for(const i of [-1,1]){
    oval(.47*i,.99,0,.143,.459,.156,0x604a33,-i*.54)
    oval(.485*i,-.01,.065,.231,.77,.384,0x6c5439,.11*i)
    oval(.277*i,.71,.463,.309,.314,.14,0xe0c89a)
    oval(.277*i,.71,.594,.185,.187,.055,gold)
    oval(.277*i,.71,.648,.128,.14,.054,black)
    oval(.277*i+.039,.765,.69,.043,.043,.014,ivory)
    oval(.245*i,-.789,.223,.166,.092,.16,gold)
  }
  f.rod(p(0,.659,.58),p(0,.29,.68),s*.116,.001,0xda853a)
}
function spring(world){
  const {scene,paint,r,block}=world
  const f=new Forms()
  for(let i=0;i<98;i++){
    const a=r(0,TAU),d=r(0,5),w=r(.18,1.15)
    f.oval([Math.sin(a)*d,.16+(5-d)*.19,Math.cos(a)*d],[w,w*.85,w],i%3?0x304656:0x253244,[0,a,.28],7)
  }
  f.oval([0,3.79,0],[2.57,2.6,2.57],rose,[],36)
  f.oval([0,3.91,2.429],[.916,.92,.093],black,[],24)
  f.ring([0,3.91,2.473],.905,.063,red,[0,0,0])
  owl(f,0,3.65,2.569,.64)
  f.lathe(zero,[[0,5.57],[3.82,5.9],[3.99,6.05],[3.97,6.25],[1.56,6.42],[1.03,7.1],[.55,10],[.45,16.75],[.01,23.57]],rose,36)
  radial(10,(x,z,a,i)=>{
    const p=(d,h)=>[x*d,h,z*d]
    f.curl([p(3.91,6.08),p(3.16,6.9),p(2.48,8.62),p(2.58,10.07)],[.36,.42,.153,.013],blush,14)
    f.curl([p(2.51,8.93),p(1.34,11),p(.91,14.71),p(.71,15.99)],[.34,.23,.101,.029],i%2?rose:blush,22)
    f.curl([p(.12,10.43),p(1.88,12.89),p(1.47,15.82),p(.26,18.42)],[.129,.172,.113,.03],red)
    f.oval(p(2.52,10.12),[.16,.32,.16],gold)
    f.oval(p(1.45,15.69),[.173,.22,.173],blush)
    f.curl([p(.28,16),p(1.073,17.55),p(1.53,18.02)],[.191,.131,.011],rose)
    f.curl([p(1.82,5.26),p(3.06,4.74),p(3.97,4.96),p(4.31,5.72)],[.15,.14,.084,.016],red)
    if(i%3===1)f.curl([p(3.86,6.12),p(4.41,5.78),p(4.83,4),p(5.29,0)],[.128,.111,.16,.25],0xb8dae1)
  })
  for(const [h,r] of [[5.94,4],[6.38,2.72],[10.7,1.86],[15.23,1.63],[18.21,.65],[21.51,.29]])f.ring([0,h,0],r,.066,blush)
  const mesh=f.mesh(paint)
  mesh.position.z=-10;scene.add(mesh);block(0,-10,3.2)
}
function giraffe(world,x,z,s){
  const f=new Forms(),coat=0xeeca81
  f.oval([0,2.72,0],[1.51,.9,.666],coat,[0,0,.16],24)
  f.curl([[.789,2.8,0],[1.44,3.55,0],[2.02,5.42,0],[2.21,6.32,0]],[.581,.498,.339,.203],coat,23,11)
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      const p=(u,h)=>[u*i,h,.402*j]
      f.curl([p(.94,2.83),p(1.038,1.65),p(.88,1.35),p(1.04,.043)],[.33,.141,.116,.075],coat,12)
      f.oval(p(1.04,.038),[.158,.126,.126],black)
    }
    for(let k=0;k<16;k++){
      const h=k*.177+3.22
      f.oval([1.341+k*.063+(k%2?.128:-.087),h,i*(.49-.017*k)],[.12,.11,.041],0xab6c36,[0,0,h],7)
    }
  }
  f.curl([[-1.22,2.96,0],[-1.63,2.311,0],[-1.706,1.243,.08]],[.061,.054,.026],coat)
  f.oval([-1.717,1.16,.086],[.077,.244,.095],black)
  const group=new T.Group(),skull=new Forms()
  skull.oval([.25,0,0],[.66,.319,.31],coat,[0,0,-.23])
  skull.oval([.75,-.15,0],[.31,.212,.29],0xad7543)
  for(const i of [-1,1]){
    skull.rod([0,.1,i*.15],[-.04,.451,i*.17],.069,.046,coat)
    skull.oval([-.04,.48,i*.17],[.086,.091,.084],0x4f3423)
    skull.oval([-.19,.14,i*.252],[.212,.147,.076],coat,[0,i*.641,-.59])
    skull.oval([.273,.043,i*.308],[.075,.089,.041],black)
  }
  const head=skull.mesh(world.paint);head.position.set(2.15,6.21,0)
  group.position.set(x,height(x,z),z);group.scale.setScalar(s);group.rotation.y=2.52
  group.add(f.mesh(world.paint),head);world.scene.add(group);world.block(x,z,1.15*s)
  world.animate.push(t=>{head.rotation.y=Math.sin(t*.633)*.54;head.rotation.z=.12*Math.cos(t*1.13)})
}
export function paradise(world){
  spring(world)
  giraffe(world,10,3.7,1.31)
  giraffe(world,13,1.1,.84)
  finch(world,-7.1,11,1.32,-.39)
  airFish(world,.64,.66)
  lilies(world)
  const f=new Forms()
  for(const [x,z,s] of [[-16,-8,1.6],[18,18,1.31],[-6,-26,1],[6,24,1.1]]){
    const y=height(x,z)
    f.curl([[x,y-.57,z],[x+.27,y+2*s,z],[x,y+4*s,z]],[s*.41,s*.36,s*.47],0x836032,14,11)
    radial(20,(dx,dz,a,i)=>{
      blade(f,x,y+4*s,z,a,world.r(-.93,2.53)*s,s*.5,world.r(1.31,2.7)*s,i%2?0x637633:0xabb949,.055)
      if(i%2===0)f.oval([x+dx*s*.57,y+s*3.86,z+dz*s*.57],[.3,.43,.29],gold)
    })
    world.block(x,z,.46*s)
  }
  world.scene.add(f.mesh(world.paint))
}

function treeMan(world){
  const f=new Forms(),ash=0xc4ae8f
  for(const i of [-1,1]){
    const p=(x,y,z=0)=>[i*x,y,z]
    f.curl([p(4,0),p(3.37,4),p(3.77,6),p(3.16,9),p(2.95,12)],[.57,.83,.56,.48,.1],ivory,24,14)
    f.oval(p(4,.12),[2.51,.55,1.28],0x533726,[0,.25*i,0])
    for(let k=0;k<4;k++){
      f.curl([p(3.67,k+3),p(4.82,k+3.26),p(5.53,k+3.94),p(6.37,k+4.1)],[.193,.152,.083,.001],ash)
    }
  }
  f.oval([0,8.12,0],[4.3,3.44,3.48],ivory,[0,0,-.15],35)
  f.oval([-.8,7.87,2.52],[3.41,2.33,.959],0x291e1d,[0,0,-.06],29)
  f.box([-.72,6.19,3.12],[5.11,.16,1.13],0x86502b)
  for(let j=0;j<7;j++){
    const x=-2.47+j*.59
    f.rod([x,6.24,3.24],[x,6.98,3.24],.072,.057,gold)
    f.oval([x,7.13,3.24],[.067,.164,.064],0xff8c24)
  }
  // Porcelain face under the disc, turned to one side of the hollow trunk.
  f.oval([2.89,9.7,2.09],[1.56,2.21,1.51],ash,[0,0,-.22],24)
  f.oval([3.3,9.61,2.91],[1.393,1.852,1.327],ivory,[0,0,-.22],26)
  for(const i of [-1,1]){
    f.oval([3.38+i*.51,9.95,4.105],[.31,.139,.08],0x5d4339,[0,0,.11])
    f.oval([3.38+i*.51,9.94,4.16],[.229,.084,.056],ivory)
    f.oval([3.29+i*.51,9.94,4.2],[.086,.09,.05],black)
    f.oval([3.34+i*.51,10.19,4.11],[.297,.072,.051],0x4b3126,[0,0,-i*.2])
  }
  f.oval([3.28,9.64,4.17],[.183,.53,.31],ash)
  f.oval([3.25,8.96,4.124],[.391,.062,.06],0x74382c)
  f.rod([1,11.39,0],[1,11.72,0],6.61,6.51,ivory,48)
  f.ring([1,11.7,0],6.55,.091,gold)
  f.oval([1,13.49,0],[1.754,2.31,1.74],rose,[0,0,.24])
  f.curl([[1.76,14.72,0],[1.04,16.66,0],[-.217,17.44,0],[-1.85,15.782,.112]],[.81,.54,.171,.117],rose)
  f.rod([-1.73,15.84,.12],[-3.58,11.39,3.37],.171,.441,0x68452c)
  const body=f.mesh(world.paint)
  body.position.z=-9;world.scene.add(body)
  for(const i of [-1,1])world.block(4*i,-9,1.46)
}
function harp(world,x,z,s){
  const f=new Forms()
  f.curl([[-2,0,0],[-2.316,3,0],[-2.138,8,0],[-.44,7.85,0],[1.96,9.2,0],[2.68,9.71,0]],[.45,.39,.286,.25,.26,.037],gold,34,10)
  f.curl([[-2,0,0],[.242,1.974,0],[2.46,8.96,0]],[.871,.602,.241],0x99571f,22,10)
  for(let i=0;i<18;i++){
    const dx=-1.9+i*.22
    f.rod([dx,.11+i*.224+Math.max(0,i-9)*.431,0],[dx,7.84+Math.max(0,i-7)*.12,0],.02,.02,ivory,5)
  }
  const mesh=f.mesh(world.paint)
  mesh.position.set(x,height(x,z),z);mesh.scale.setScalar(s);mesh.rotation.y=.35
  world.scene.add(mesh);world.block(x,z,1.84*s)
}
function fires(world){
  const {scene,animate,r}=world
  const f=new Forms(),fire=new Forms(),plumes=[]
  radial(42,(x,z,a,i)=>{
    const d=r(32,48),h=r(5,21)
    f.box([x*d,h/2-1,z*d],[5,h,4],i%2?0x27232a:0x321e14,[0,a,0])
    f.rod([x*d,h-1,z*d],[x*d,h+r(2,10),z*d],3.441,.047,black,4)
    for(let j=0;j<6;j++){
      f.box([x*(d-2.08),h*j/7,z*(d-2.08)],[.361,1,.08],0xff9534,[0,a,0])
    }
    if(i%2)plumes.push([x*d,h-1,z*d])
  })
  for(const [x,z] of [[-9,3],[11,12],[1,-13],[-17,-16],[21,0],[-3,26],[14,-15]])plumes.push([x,.35,z])
  for(const [x,y,z] of plumes){
    for(let j=0;j<8;j++){
      const h=r(1,7),dx=x+r(-1.61,1.61),dz=z+r(-1.23,1.23)
      fire.curl([[dx,y-.7,dz],[dx+.443,y+h*.61,dz],[dx-.41,y+h,dz]],[.62,.264,.002],j%2?0xff5a0c:0xffad32,7,5,.16)
    }
  }
  const glow=new T.ShaderMaterial({
    uniforms:world.uniforms,vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`uniform float t;varying vec3 tint;varying vec3 wp;
      void main(){vec3 p=position;p.x+=.32*sin(3.*p.y+4.*t+p.z);p.y+=.4*cos(t*4.3+p.z);
        wp=p;tint=color;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float t;uniform sampler2D grain;varying vec3 tint,wp;
      void main(){float heat=texture2D(grain,vec2(wp.x*.11,wp.y*.06-t*.151)).b;
        gl_FragColor=vec4(tint,pow(heat,3.)*1.111);}`
  })
  scene.add(f.mesh(world.paint))
  world.after.push(()=>scene.add(fire.mesh(glow)))
}
export function inferno(world){
  treeMan(world);harp(world,-13,2.5,1.45);fires(world)
  const f=new Forms()
  owl(f,7.3,3.12,5.81,2.78)
  f.oval([7.3,.35,5.81],[2.55,.576,1.891],0x544252)
  world.block(7.3,5.81,2.15)
  for(const side of [-1,1]){
    f.curl([[7.3+side*1.36,2.1,6.2],[7.3+side*2.13,1.83,7.42],[7.3+side*3.43,3.82,8]],[.214,.164,.079],red)
  }
  world.scene.add(f.mesh(world.paint))
}
