import {skinCage} from './anatomy.js'
import {torsoStudy} from './torso.js'
// Left of the tree-man, atlas 1380–1497 by 480–560. The three planes
// of the procession are unfolded onto the same sloping bank as the skull.
import * as T from 'three'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { portrait } from './portrait.js'
import { expression } from './acting.js'
import { digit, hand, foot } from './extremities.js'
import { assign, bind, attach, pivot, pulse, blink } from './rig.js'
import { rings, sweep, placeParts, surfaceSampler } from './sculpt.js'

const {sin,cos,PI} = Math
const { smoothstep,lerp } = T.MathUtils
const u=1417,v=405,origin=base(u,v),period=17.42
const ink=0x191f22, brass=0x987b48, chalk=0xf1dfbc, iron=0x676862
const linen=0x7299ac, lapis=0x265572, flesh=0xc5b293
const model=(w,name)=>new Model(w,u,v,name)
const ground=(w,x,z)=>terrainY(w.ground,X(u)+x,Z(v)+z)-origin
const bell=x=>Math.exp(-x*x)
const patina=(hex,gain=1)=>(x,y,z)=>color(hex).multiplyScalar(gain*(.94+.075*sin(33*x+25*y-16*z)+.04*sin(133*y+122*z)))
const band=(m,rows,tone,axis,n=16)=>sweep(m,rows,tone,m.world.cpu?Math.max(9,Math.round(.64*n)):n,axis)
function animate(m,voice,rate,gain,event,point,joint,pose){
  assign(m,0,0)
  const o=m.place(1,0,0,origin)
  o.material=m.world.flesh
  const masque={voice,rate,gain,origin:point,joint,cue:[period,event]}
  const a=attach(m.world,o,(a,time)=>pose(a.b,time%period),{additional:true,masque})
  pose(a.b,0)
  return a
}
// The hem follows actual terrain triangles, while the highlights and the
// small line at the edge follow the pleats rather than the camera.
function mantle(m,rows,shade,floor){
  const n=m.world.cpu?32:64
  const silk=color(shade)
  return rings(m,rows.length,n,(i,t)=>{
    const [x,y,z,r,d,fold=.045]=rows[i]
    const a=9*t+.7*sin(t*3+y)+.52*y
    const w=1+fold*(sin(a)+.31*cos(a*2.1-.9)+.22*sin(15*t))
    const px=x+r*sin(t)*w,pz=z+d*cos(t)*w
    const y0=floor?ground(m.world,px,pz):y
    const h=floor&&i<2?y0+.003+i*.032:floor?Math.max(y0+.036,y):y
    return [px,h,pz]
  },(x,y,z,i)=>{
    const t=i%n*2*PI/n,a=9*t+.7*sin(t*3+y)+.52*y
    return silk.clone().lerp(color(0xb5d3d7),.12*Math.max(0,sin(a))**5)
      .multiplyScalar((i<n*2?1.21:1)*(.83+.18*sin(a)+.054*cos(18*t-.7*y)+.025*sin(126*x+193*y)))
  })
}
function arm(m,a,b,c,r,dye){
  const row=(p,q,t,k)=>[...p.map((v,i)=>lerp(v,q[i],t)),r*k,r*k*.91]
  band(m,[row(a,b,-.064,.36),row(a,b,.05,1.04),row(a,b,.21,1.14),row(a,b,.6,.93),
    row(a,b,.89,.77),row(a,b,1,.79),row(b,c,.14,.86),row(b,c,.31,.8),row(b,c,.73,.56),row(b,c,1,.47)],dye,[0,0,1],18)
}
function tell(w){
  const m=model(w,'Колпица над книгой')
  mantle(m,[[-2.32,0,.91,.209,.28,.084],[-2.32,0,.91,.21,.28,.081],[-2.34,.55,.9,.19,.244],[-2.36,1.19,.88,.157,.19],
    [-2.33,1.58,.88,.201,.22],[-2.33,1.78,.88,.178,.219],[-2.29,1.91,.88,.115,.147],[-2.27,1.95,.88,.06,.07]],lapis,true)
  const cloak=patina(0x80a4b4)
  for(const d of [-1,1]){
    const z=.88+d*.148
    arm(m,[-2.3,1.74,z],[-2.271,1.447,z+d*.096],[-2.021,1.665,z+d*.053],.112,cloak)
    m.oval([-2.016,1.666,z+d*.053],[.053,.049,.044],0x39667a)
    const start=m.shapes.length
    if(d===1){
      for(let i=0;i<4;i++){
        const l=i? .07-.005*i:.172
        digit(m,t=>[-2.023+l*t,1.688-.016*i+.041*sin(2.86*t)-(i?.022:.01)*t,z+.068-.015*i],.0118,0x538498,[0,1,0])
      }
      digit(m,t=>[-2.038+.095*t,1.662-.034*sin(3*t),z+.018],.015,0x6595a9,[0,0,-1])
    }else{
      hand(m,[-2.27,1.447,z-.096],[-2.021,1.665,z-.053],-1,0x51849b,true)
    }
    assign(m,start,2)
  }
  const head=m.shapes.length
  // The base folds over the nape, then opens into a long oval spoon.
  band(m,[[-2.351,1.821,.88,.096],[-2.31,1.938,.88,.156],[-2.285,2.104,.88,.153],[-2.263,2.152,.88,.048],[-2.253,2.16,.88,.001]],cloak)
  band(m,[[-2.341,1.98,.88,.06],[-2.299,2.029,.88,.113],[-2.201,2.035,.88,.127],[-2.127,2.001,.88,.102],[-2.056,1.968,.88,.04],[-2.013,1.955,.88,.023]],patina(0xb6c3bc))
  for(const d of [-1,1]){
    m.curl([[-2.31,2.137,.88],[-2.281,2.07,.88+d*.142],[-2.24,1.97,.88+d*.139],[-2.201,1.897,.88+d*.079],[-2.17,1.896,.88]],[.006,.013,.016,.009,.005],0xa7c6d0,21,7)
    m.oval([-2.154,2.036,.88+.106*d],[.035,.036,.021],0x698088,[],15)
    m.oval([-2.151,2.041,.88+.119*d],[.027,.028,.018],ink,[],16)
    m.oval([-2.145,2.05,.88+.134*d],[.007,.007,.004],chalk)
  }
  for(const side of [1,-1]){
    const lower=side<0
    const rows=[[0,.048,.034],[.1,.032,.022],[.57,.024,.016],[.702,.038,.021],[.817,.076,.023],[.904,.096,.024],[.973,.064,.019],[1,.004,.003]]
    band(m,rows.map(([t,r,d])=>[-2.09+1.18*t,1.975-.394*t-.039*t*t+side*(d*.84+.0018),.88+.273*t,r,d]),(x,y,z)=>color(lower?0x8e8d78:0xaab1a3).multiplyScalar(.95+.077*cos(118*x)+.065*sin(218*z)),[0,1,0],24)
  }
  assign(m,head,1)
  return animate(m,'brush',1.28,.074,2.52,[-1.89,1.67,1.05],2,(b,t)=>{
    const cue=pulse(t,1.09,2.48,3.18,4.57)
    pivot(b[1],b[0],[-2.277,1.91,.88],0,-.047*cue,-.028*cue)
    pivot(b[2],b[0],[-2.021,1.665,1.081],0,0,-.19*cue)
  })
}
function captive(w){
  const m=model(w,'Живая скамья')
  const c=patina(0x9b896d),skin=0xae9879
  // Torso is horizontal under the reader. The centre of the back bears
  // on his seat, while the near elbow and the two knees take the load.
  band(m,[[-1.627,.676,.899,.02,.044],[-1.626,.695,.982,.12,.087],[-1.626,.704,1.068,.175,.132],
    [-1.632,.679,1.238,.131,.142],[-1.638,.667,1.385,.147,.156],[-1.656,.66,1.536,.169,.146],[-1.676,.678,1.616,.197,.131],
    [-1.708,.696,1.695,.128,.09],[-1.742,.735,1.787,.062,.066],[-1.755,.76,1.86,.045,.044]],c,[0,1,0],26)
  for(const d of [-1,1]){
    const x=-1.626+.087*d,y=ground(w,x,1.105)
    band(m,[[x,.715,1.065,.079,.09],[x,.657,1.07,.093,.097],[x,.539,1.102,.082,.091],[x,y+.123,1.104,.06,.071],
      [x,y+.078,1.095,.053,.062],[x,y+.065,1.037,.05,.053],[x,y+.085,.932,.057,.062],[x,y+.159,.731,.046,.049],[x,y+.189,.648,.032,.031],[x,y+.135,.589,.039,.037],[x,y+.039,.575,.035,.023],[x,y+.025,.571,.008,.008]],c,[1,0,0],16)
    m.oval([x,y+.066,1.092],[.054,.064,.056],skin)
    for(let i=0;i<5;i++)m.oval([x+.013*d*(i-2),y+.034+i*.004,.568],[.010,.019,.014],skin,[],9)
  }
  const right=[-1.935,ground(w,-1.935,1.826)+.048,1.826]
  arm(m,[-1.822,.662,1.581],right,[-1.947,.65,1.956],.059,c)
  const left=[-1.385,.414,1.813],palm=[-1.519,ground(w,-1.519,2.022)+.031,2.022]
  arm(m,[-1.49,.662,1.572],left,palm,.059,c)
  m.oval([-1.557,palm[1],2.053],[.062,.025,.046],skin,[0,-.67,0])
  for(let i=0;i<4;i++)digit(m,t=>{
    const x=-1.564-.105*t+.012*i,z=2.029+.083*t+.013*i
    return [x,ground(w,x,z)+.013+.014*(1-t),z]
  },.011,skin,[0,1,0])
  digit(m,t=>[-1.565-.078*t,palm[1]+.012,2.029-.022*t],.013,skin,[0,1,0])
  const head=[-1.834,.771,1.934]
  portrait(m,head,5,[-.27,.42,.34],{skin,wig:0x291e15,length:.43,sitter:true})
  m.oval([-1.944,.708,1.961],[.029,.075,.046],skin,[.1,.06,.05])
  for(let i=0;i<4;i++)digit(m,t=>[-1.947-.017*sin(2.8*t),.739+.095*t-.009*i,1.987-.018*i-.029*t],.011,skin,[-1,0,0])
  digit(m,t=>[-1.95+.047*t,.698+.047*t,1.976+.054*t],.014,skin,[0,0,1])
  return animate(m,'groan',.864,.092,4.027,[-1.789,.715,2.027],3,(b,t)=>{
    const turn=pulse(t,3,4,4.82,6.95)
    pivot(b[3],b[0],head,-.065*turn,.039*turn)
    expression(b,m.faces[0],blink(t,413),.43*turn,.63*turn,.56*turn,-.19*turn,.73*turn)
  })
}
// An open codex. The sewing line stays between both palms when a corner
// lifts. Rubrics and the double torn edge follow the page's curvature.
function codex(m){
  const point=(t,f,d,height=0)=>{
    const x=.222*t
    const h=.058*f-.018*sin(f*PI)+height
    return [-1.136+.856*x-.517*h,1.184+.517*x+.856*h,1.355+.161*d*f]
  }
  for(const d of [-1,1]){
    const start=m.shapes.length
    for(const [h,col] of [[-.025,0x512817],[-.019,brass],[-.015,0x927855],[-.01,0xcbb88c],[-.005,0xa28f6d],[0,0xe4d1a2]]){
      const g=new T.PlaneGeometry(1,1,5,10), p=g.attributes.position
      for(let j=0;j<11;j++)for(let i=0;i<6;i++)p.setXYZ(j*6+i,...point((d>0?i:5-i)/5,j/10,d,h))
      g.computeVertexNormals()
      m.ink(g,patina(col))
    }
    for(let l=0;l<9;l++)for(let k=0;k<4;k++){
      const f=.168+k*.169+.016*sin(l*3+k*4),t=.135+l*.084
      m.curl([point(t,f,d,.0015),point(t-.009,f+.043,d,.0016),point(t,f+.077+.048*sin(l*2+k),d,.0016)],[.0011,.0021,.0009],k===0&&l%3===1?0xae3926:0x725a40,5,4)
    }
    for(let i=0;i<6;i++)m.curl([0,.4,.75,1].map(t=>point(t,1,d,-.005*i)),[.0021,.0021],i===5?0x4c2714:0xd1bb81,8,5)
    assign(m,start,d>0?14:15)
  }
  m.rod(point(-.02,0,1,-.014),point(1.02,0,1,-.014),.015,.015,0x704522)
}
function reader(w){
  const m=model(w,'Чтец с открытой книгой')
  const x=-1.602,z=1.355,sleeve=patina(0x8bb1c6)
  // The saddle bridges the back, with separate knees and hanging skirts
  // on the two sides. The knee on the far side is further forward.
  mantle(m,[[x,.826,z,.11,.052],[x,.868,z,.17,.147],[x,.922,z,.177,.175],
    [x,.997,z,.144,.151],[x+.039,1.194,z,.155,.171],[x+.053,1.355,z,.133,.198],
    [x+.073,1.435,z,.123,.134],[x+.08,1.534,z,.092,.078]],0x457995,false)
  for(const d of [-1,1]){
    const k=z+d*.246, dx=d<0?.07:0
    const y=ground(w,-1+dx,k)
    mantle(m,[[-.978+dx,y,k,.16,.139,.137],[-.993+dx,y,k,.169,.142,.137],[-1.054+dx,y+.146,k,.158,.126,.096],
      [-1.146+dx,.557,k,.118,.111,.079],[-1.235+dx,.804,k,.123,.117],[-1.267+dx,.866,k,.127,.123],[-1.286+dx,.915,k,.085,.088]],lapis,true)
    band(m,[[x-.085,.921,z+.124*d,.067,.055],[x,.948,z+.161*d,.12,.106],
      [x+.092,.936,z+.203*d,.12,.109],[-1.296+dx,.856,k,.124,.108],
      [-1.216+dx,.828,k,.113,.097],[-1.161+dx,.791,k,.068,.069],[-1.149+dx,.762,k,.003,.004]],patina(0x326783),[0,1,0],24)
    const a=[-1.577,1.351,z+.137*d],b=[-1.503,1.055,z+.231*d],c=[-1.244,1.123,z+.15*d]
    arm(m,a,b,c,.098,sleeve)
    // The full blue sleeve hangs from the elbow almost to the knee.
    band(m,[[b[0],1.018,b[2],.088,.117],[-1.412,1.034,z+.212*d,.087,.125],
      [-1.355,1.076,z+.193*d,.077,.088],[-1.282,1.11,z+.167*d,.067,.066],c.concat(.05,.044)],sleeve,[0,1,0])
    m.oval([-1.209,1.137,z+d*.138],[.061,.022,.043],flesh,[0,0,.26],15)
    for(let i=0;i<4;i++)digit(m,t=>[-1.206+.111*t,1.134+.055*t-.014*sin(3*t),z+d*(.159-.017*i-.01*t)],.01,flesh,[0,-1,0])
    digit(m,t=>[-1.223+.056*t,1.145+.061*t,z+d*(.151+.024*sin(2.9*t))],.013,flesh,[0,.21,d])
  }
  codex(m)
  const head=[-1.431,1.566,z]
  portrait(m,head,4,[.605,1.53,-.03],{length:.39,skin:0xb59a69,wig:0x2e2519,sitter:true})
  const hood=m.shapes.length
  // The face is seen inside a forward-canted hood, open at the rim.
  const profile=[[-1.893,.002,.002,1.114],[-1.769,.098,.091,1.355],[-1.653,.191,.168,1.469],
    [-1.548,.213,.179,1.53],[-1.46,.178,.162,1.557],[-1.337,.148,.149,1.557],[-1.316,.141,.141,1.555],[-1.328,.133,.134,1.554],[-1.468,.129,.127,1.545]]
  const n=w.cpu?24:44
  rings(m,profile.length,n,(i,a)=>{
    const [cx,r,h,y]=profile[i]
    return [cx+.39*h*cos(a),y+h*cos(a),z-r*sin(a)]
  },(x,y,z,i)=>color(i>=n*7?0x163240:i>=n*6?0xa6bad0:0x50809d).multiplyScalar(.87+.117*sin(z*69+13*y)))
  assign(m,hood,3)
  const axis=new T.Vector3(.856,.517,0).normalize()
  const spine=new T.Vector3(-1.136,1.184,z),offset=new T.Vector3()
  return animate(m,'silk',1.137,.081,6.18,[-1.105,1.208,1.369],14,(b,t)=>{
    const tip=pulse(t,4.46,5.94,6.47,7.98)
    const page=pulse(t,5.86,6.22,6.27,7.1)
    pivot(b[3],b[0],head,0,.089*tip,-.087*tip)
    expression(b,m.faces[0],blink(t,352),.21*tip,-.33,.24*tip,0,.27*tip)
    for(const d of [-1,1]) {
      const mat=b[d>0?14:15]
      mat.makeRotationAxis(axis,-d*page*(d>0?.044:.025))
      mat.setPosition(offset.copy(spine).applyMatrix4(mat).negate().add(spine))
    }
  })
}
const fork=[-.16,2.22,1.16]
function marionette(w){
  const m=model(w,'Зверёк на раздвоенной нити')
  const [x,,z]=fork
  const dye=(x,y,z)=>color(0x73603d).lerp(color(0x292322),.35+.21*sin(51*x+3*sin(y*32))+.07*cos(189*z))
  const head=[x,1.383,z+.053]
  // The suspension, fingers and wrists rotate about one point. The four
  // finer stays have a fixed end and a mobile end at a limb.
  band(m,[[x,.958,z,.034,.044],[x,.987,z,.118,.111],[x,1.045,z,.156,.133],
    [x,1.131,z+.013,.182,.151],[x,1.243,z,.173,.127],[x,1.295,z,.19,.094],[x,1.334,z,.098,.072],[x,1.371,z,.06,.06]],dye,[0,0,1],24)
  m.oval([x,1.16,z+.074],[.128,.166,.083],patina(0x8b764c),[],18)
  m.curl([[x-.022,1.118,z+.157],[x,1.11,z+.159],[x+.019,1.119,z+.159]],[.001,.008,.001],0x44311c)
  const tail=m.shapes.length
  m.curl([[x,1.024,z-.068],[x+.061,.827,z-.08],[x+.03,.706,z],[x-.194,.558,z+.076],[x-.16,.437,z+.081],[x+.147,.476,z+.084],[x+.191,.417,z+.08],[x+.162,.401,z+.09]],[.035,.024,.016,.013,.012,.008,.005,.0007],0x736046,43,10)
  assign(m,tail,4)
  for(const d of [-1,1]){
    const wrist=[x+.211*d,1.693,z]
    m.rod(fork,wrist,.008,.006,0xbe9656,11)
    for(let i=0;i<3;i++)m.ring([wrist[0]-d*.007*i,1.701+.016*i,z],.014,.005,brass,[0,0,d*.38],13)
    arm(m,[x+.126*d,1.277,z],[x+.391*d,1.363,z-.026],wrist,.054,dye)
    m.oval(wrist,[.043,.051,.034],0x60472b)
    for(let i=0;i<4;i++)digit(m,t=>[wrist[0]+d*.032*cos(t*3.85),1.721-i*.015+.006*t,z+.034*sin(t*3.85)],.009,0x86683d,[0,1,0])
    digit(m,t=>[wrist[0]-.024*d+.034*d*t,1.655+.047*t,z+.019+.015*sin(PI*t)],.011,0x997e4b,[0,0,1])
    const k=[x+d*.327,1.114+.047*d,z+.138],ankle=[x+d*(d>0?.295:.179),d>0?.799:.853,z+.127]
    arm(m,[x+.079*d,1.011,z-.002],k,ankle,.077,dye)
    m.oval(ankle,[.044,.042,.051],0x806146)
    for(let i=0;i<4;i++){
      const t=i*.016
      m.curl([[ankle[0],ankle[1]+t-.02,ankle[2]],[ankle[0]+.089*d,ankle[1]+t+.024,ankle[2]+.086-t],[ankle[0]+.123*d,ankle[1]+t-.019,ankle[2]+.107-t]],[.012,.009,.001],0xa48760,12,6)
    }
    for(const [p,dy] of [[wrist,0],[k,-.174]]){
      const far=d===1?(dy?[.792,.791,.928]:[.803,1.565,.955]):(dy?[-1.019,.578,1.123]:[-.976,1.348,1.194])
      const g=m.curl([p,[lerp(p[0],far[0],.4),p[1]+dy-.119,z+.011],far],[.0038,.0029,.003],0x9b8357,16,5)
      bind(g,1,0,(a)=>clamp((a-p[0])/(far[0]-p[0])))
    }
  }
  assign(m,0,1)
  const root=m.shapes.length
  m.oval(head,[.123,.108,.109],dye,[],23)
  m.oval([x,1.359,z+.138],[.089,.066,.054],0x5d4e3a)
  for(const d of [-1,1]){
    m.oval([x+.126*d,1.401,z+.022],[.055,.054,.025],dye)
    m.oval([x+.131*d,1.408,z+.045],[.033,.041,.009],0x32231b)
    m.oval([x+.044*d,1.411,z+.153],[.029,.023,.013],0x0c0805)
    m.oval([x+.041*d,1.419,z+.165],[.006,.005,.003],chalk)
    m.oval([x+.014*d,1.377,z+.19],[.011,.008,.006],ink)
  }
  m.curl([[x-.043,1.341,z+.181],[x,1.33,z+.191],[x+.043,1.341,z+.181]],[.001,.009,.001],0x2e1c16)
  assign(m,root,3)
  return animate(m,'creak',1.27,.093,7.65,[-.371,1.693,1.16],1,(b,t)=>{
    const release=pulse(t,7.16,7.68,8.487,13.89)
    const swing=.075*sin((t-7.35)*3.268)*release*Math.exp(-.26*Math.max(0,t-7.68))
    pivot(b[1],b[0],fork,.33*swing,0,swing)
    pivot(b[3],b[1],head,-.16*release,.28*release,-.093*release)
    pivot(b[4],b[1],[x,1.024,z-.068],0,0,-2.23*swing)
  })
}
function officiant(w){
  const m=model(w,'Синяя мантия с диском и серпом')
  const blue=0x184267, x=1.147,z=.84
  mantle(m,[[1.038,0,z,.36,.289,.094],[1.029,0,z,.35,.29,.104],[1.089,.31,z,.312,.292,.087],
    [1.131,.741,z,.218,.207],[x,1.14,z,.164,.181],[x,1.425,z,.161,.19],[x,1.54,z,.149,.198],
    [x,1.608,z,.093,.108],[x,1.66,z,.049,.073]],blue,true)
  // The train tapers over the slope all the way to the little weight.
  const n=w.cpu?18:33
  rings(m,n,21,(i,t)=>{
    const s=i/(n-1)
    const a=-.625+1.72*s,b=.722+.112*s+.196*sin(t)*s
    const h=.01+.021*s+.39*s**7
    return [a,ground(w,a,b)+.004+h*(1+.92*cos(t)),b]
  },patina(0x1b4162))
  // A long tapering tongue, with bright knots, descending from the
  // horizontal pin. The little stay lines from the animal meet it.
  m.curl([[.682,1.979,.955],[.803,1.967,.955],[1.098,1.925,.955],[1.228,1.904,.955]],[.003,.014,.025,.035],0xaca580)
  const shade=patina(iron)
  m.rod([.803,1.965,.955],[.803,1.02,.955],.072,.009,shade,18)
  const beadY=ground(w,.398,.872)+.05
  m.curl([[.803,1.031,.955],[.766,.704,.922],[.659,.39,.883],[.398,beadY,.872]],[.009,.004],0xb8b08c)
  m.oval([.398,beadY,.872],[.044,.047,.042],0xb8b19a)
  for(const y of [1.69,1.565,1.326,.987,.791,.659,.477]){
    const a=.803-Math.max(0,1.02-y)**2*.31
    m.oval([a,y,.955-.128*Math.max(0,1-y)],[.018+.064*Math.max(0,y-1),.009,.013],0xd1c7a1,[],11)
  }
  band(m,[[x,1.571,z,.063],[x+.008,1.675,z,.061],[x+.015,1.718,z,.09],[x,1.81,z,.101],[x-.011,1.878,z,.084],[x-.011,1.906,z,.003]],patina(0x918456))
  m.curl([[1.195,1.828,.85],[1.289,1.809,.86],[1.364,1.769,.867],[1.353,1.748,.872]],[.031,.024,.013,.002],0xcfbd79)
  for(const d of [-1,1]){
    m.oval([1.223,1.809,z+d*.064],[.012,.013,.009],ink)
    m.oval([1.197,1.796,z+d*.076],[.015,.004,.009],0xcdbb80)
  }
  // Both faces of the foreshortened disk are circular.
  const hub=[1.045,1.892,.953]
  m.rod([.968,1.909,1.004],[1.018,1.892,.97],.207,.209,patina(0x989987),40)
  m.rod([.958,1.912,1.011],[1.028,1.889,.963],.183,.184,patina(0x737664),38)
  m.oval(hub,[.07,.055,.061],brass)
  const silk=patina(0x322329),handY=2.296
  arm(m,[x,1.504,z-.121],[1.236,1.863,.636],[1.281,2.178,.683],.081,silk)
  m.oval([1.29,2.23,.68],[.039,.111,.044],0x66594a)
  m.rod([1.261,2.126,.679],[1.267,2.165,.682],.065,.064,chalk)
  for(let i=0;i<4;i++)digit(m,t=>[1.289+.024*sin(t*4.3),handY+.021*sin(3*t)+.018*(i-1.5),.651+.06*t],.011,0xb7a583,[0,1,0])
  m.rod([1.168,handY,.678],[1.396,handY,.678],.018,.022,ink)
  band(m,[[1.216,handY,.678,.014,.036],[1.098,2.249,.681,.014,.044],[.928,2.156,.699,.011,.037],
    [.793,2.038,.707,.008,.025],[.701,1.895,.729,.002,.001]],patina(0xb2b19e),[0,1,0],14)
  const hinge=[1.399,2.136,.798]
  m.curl([[1.253,2.146,.675],hinge,[1.443,2.169,.825]],[.017,.012,.002],0xbdb094)
  const start=m.shapes.length
  const bellProfile=[[.004,-.165],[.071,-.17],[.09,-.17],[.087,-.152],[.054,-.112],[.042,-.038],[.029,-.017],[.012,0]]
  m.lathe(hinge,bellProfile,patina(0x635d50))
  m.ring([hinge[0],hinge[1]-.164,hinge[2]],.09,.006,0xaba081)
  m.rod(hinge,[1.399,1.941,.798],.007,.015,0x342e22)
  m.oval([1.399,1.947,.798],[.024,.029,.024],brass)
  assign(m,start,1)
  return animate(m,'chain',1.43,.083,9.57,hinge,1,(b,t)=>{
    const swing=pulse(t,8.88,9.28,9.86,11.75)*sin((t-9.331)*6.64)
    pivot(b[1],b[0],hinge,.093*swing,0,.288*swing)
  })
}
// The man's back turns towards us. The bird's three claws reach the
// nearer arm and its open bill stops short of the chin (atlas tile 141).
function penitent(w){
  const m=model(w,'Пленник перед ночной птицей')
  const x=1.448,z=1.588, y=ground(w,x,z)
  const pelvis=.813,theta=.264,c=cos(theta),s=sin(theta)
  const shade=(x,y,z)=>{
    const scapula=bell((Math.abs(x)-.09)/.062)*bell((y-1.292)/.094)
    const spine=bell(x/.014)*bell((y-1.137)/.228)
    return color(0xc0b292).multiplyScalar(.968+.11*scapula-.139*spine+.033*sin(187*x+23*z+80*y))
  }
  const shape={pose:'stand', hips:0,pelvis,theta,yaw:0,dip:0,feminine:false,arms:[]}
  m.body=shape
  const study=torsoStudy(shape,5,w.cpu,true)
  const point=(a,h,b)=>[a,pelvis+c*h-s*b,s*h+c*b]
  const rows=[[.036,.175,.133],[.092,.17,.121],[.146,.15,.117],[.211,.135,.111],
    [.269,.149,.115],[.319,.167,.12],[.383,.179,.115],[.426,.18,.117],[.45,.182,.11],
    [.478,.182,.105],[.489,.186,.097],[.501,.188,.095],[.516,.182,.087],[.527,.177,.084],
    [.542,.16,.083],[.554,.133,.08],[.567,.095,.073],[.598,.062,.068],[.662,.054,.062],[.712,.043,.05]]
  const torso=rings(m,rows.length,24,(i,t)=>{
    const [h,r,d]=rows[i]
    const a=sin(t)*r,back=Math.max(0,-cos(t))
    const arch=.014*bell((Math.abs(a)-.082)/.056)*bell((h-.43)/.094)
    const centre=.013*bell(a/.023)
    return point(a,h,d*cos(t)-back*(arch-centre+.027*bell(h/.114)))
  },shade)
  bind(torso,1)
  const limbs=[]
  const saddle=[[0,.115],[-.068,.096],[-.106,.033],[-.114,-.039],[-.055,-.111],[0,-.146]].map(([h,b])=>point(0,h,b))
  for(const d of [-1,1]){
    const ankle=[.096*d,.079,.143-.037*d]
    const high=d<0?.03:0
    const A=d*.091, F=.103*d
    const leg=band(m,[[A,.742,.066,.088,.096],[F,.667,.12,.094,.108],[F,.529,.246,.078,.083],
      [F,.486,.266,.067,.074],[F,.459,.282,.056,.068],[F,.424,.283,.054,.063],
      [F,.395,.26,.047,.053],[F,.349,.232,.058,.064],[F,.305,.224,.057,.061],
      [F,.219,.167-.021*d,.04,.043],[F,.158,.145-.033*d,.031,.034],[F,.118,.139-.035*d,.028,.03],
      ankle.concat(.031,.027)],shade,[0,0,1],24)
    const n=leg.attributes.position.count/13,slot=d<0?19:22
    bind(leg,slot)
    const start=m.shapes.length
    foot(m,ankle,false,d,0xc0ab87,false)
    for(const g of m.shapes.slice(start)){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const lift=ground(w,x+p.getZ(i),z-p.getX(i))-y
        p.setY(i,p.getY(i)+lift*(1-smoothstep(p.getY(i),.006,.11)))
      }
      bind(g,slot)
    }
    limbs.push({g:leg,n,cut:0,side:d,curve:saddle,foot:m.shapes[start]})
    const shoulder=[d*.168,1.303,.131]
    shape.arms.push({shoulder})
    const elbow=[d*.186,.997+high,.236]
    const wrist=[d*.052,1.046+high*3,.356]
    const arm=band(m,[[d*.2,1.243,.154,.061],[d*.211,1.166,.176,.057],[d*.206,1.116,.19,.053],
      [d*.193,1.046+high,.21,.046],elbow.concat(.041),[d*.161,1.012+high,.271,.043],
      [d*.126,1.019+high*2,.315,.04],wrist.concat(.026)],shade,[0,0,1],28)
    bind(arm,1)
    limbs.push({g:arm,n:arm.attributes.position.count/8,cut:0,port:d<0?0:1})
    const fingers=m.shapes.length
    m.oval([.026*d,wrist[1],.374],[.048,.029,.041],flesh)
    for(let i=0;i<4;i++)digit(m,t=>[d*(.022-.068*t),wrist[1]-.024+.015*i+.01*sin(3*t),.385+.021*sin(4*t)],.0095,flesh,[0,0,1])
    digit(m,t=>[d*(.05-.063*t),wrist[1]+.021+.011*sin(2*t),.373-.028*t],.011,flesh,[0,1,0])
    assign(m,fingers,1)
  }
  const skin=skinCage(m,torso,24,0,rows.length-1,[[15,8,6,7],[3,8,6,7]],limbs,study.model,[study.sharpen,study.crease])
  study.finish(skin)
  placeParts(m,0,[x,y,z],[0,PI/2,0])
  const head=[x+.224,y+1.547,z+.02]
  portrait(m,head,5,[.161,1.29,-.03],{skin:0xc4b594,wig:0x332d24,length:.486,sitter:true})
  return animate(m,'huff',.87,.117,12.27,[head[0]+.079,head[1]-.061,head[2]+.03],3,(b,t)=>{
    const fear=pulse(t,10.22,11.7,12.64,15.035)
    const inhale=pulse(t,11.4,12.192,12.34,13.41)
    pivot(b[1],b[0],[x,y+pelvis,z],.014*fear,0,.015*inhale)
    pivot(b[3],b[1],[head[0],head[1]-.109,z],-.028*fear,-.093*fear,.11*fear)
    expression(b,m.faces[0],blink(t,779),-.46*fear,.38*fear,.67*fear,-.41*inhale,.77*inhale)
  })
}
function mantleWing(m,d){
  const anchor=[2.396,1.279,1.625+d*.141],cols=m.world.cpu?44:64,rows=m.world.cpu?12:22
  // The two wings curve in opposite directions from the shoulders.
  // The vein ridges, pores and eyespots share those curved surfaces.
  const at=(s,t,h=0)=>{
    const spread=sin(PI*t)
    const edge=.053*sin(9*t*PI+.82)*spread**.72+.009*sin(t*44*PI)
    const l=.66-.086*s+.111*spread-s*edge-.197*s*bell((t-.458)/.043)
    const a=-.362+t*2.62
    const r=(.035+.965*s)*l
    const x=anchor[0]+r*cos(a)
    const y=anchor[1]-r*sin(a)
    const z=anchor[2]+d*(.28*s+.095*spread*sin(s*PI)+.006*sin(PI*t*24)*s+h)
    return [x,y,z]
  }
  const g=new T.PlaneGeometry(1,1,cols,rows),p=g.attributes.position
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)p.setXYZ(j*(cols+1)+i,...at(j/rows,i/cols))
  g.computeVertexNormals()
  m.ink(g,(x,y,z,k)=>{
    const s=Math.floor(k/(cols+1))/rows,t=k%(cols+1)/cols
    const eye=Math.min(Math.hypot((s-.761)*6,(t-.766)*9),Math.hypot((s-.784)*6,(t-.142)*9))
    const grain=sin(266*y+33*z)*sin(183*x+68*y)
    const dust=.12*grain+.036*sin(302*x-65*y)+.047*sin(60*t)
    return color(0x695f45).lerp(color(0xc4b879),.61*s+.2*bell((s-.65)/.223))
       .lerp(color(0xf5d16a),.68*bell((eye-.62)/.32)).lerp(color(0x1a1714),bell(eye/.4))
       .multiplyScalar(.88+dust+.136*bell((s-.96)/.034)+.21*bell((t-.06)/.03))
  })
  for(let i=0;i<14;i++){
    const t=.044+i*.071
    m.curl(Array.from({length:8},(_,j)=>at(j/7,t-.038*sin(PI*j/7),.002)),[.006,.003,.0008],0x726449,19,5)
  }
  m.curl(Array.from({length:65},(_,j)=>at(1,j/64)),[.006,.004,.003],0xd0be7d,99,6)
  for(let i=0;i<13;i++){
    const size=.008+.007*cos(i*2.3)
    m.oval(at(.371+.032*i,.193+.203*(.5+.5*sin(2.3*i))-.124,.007),[size,size*.87,.003],0xe5c464,[],8)
  }
  m.oval(at(.78,.14,.003),[.031,.023,.009],0x4a3827,[],12)
  m.oval(at(.778,.142,.012),[.009,.008,.003],chalk,[],8)
  m.oval(at(.758,.765,.005),[.046,.036,.009],0x423725,[],15)
  m.oval(at(.754,.761,.013),[.032,.026,.009],ink,[],12)
  m.oval(at(.746,.766,.024),[.01,.009,.003],chalk,[],8)
  return anchor
}
function moth(w,man){
  const m=model(w,'Ночная птица в поножах')
  const c=patina(0x454236)
  band(m,[[2.536,.564,1.616,.021],[2.582,.731,1.614,.12],[2.523,.901,1.609,.164,.151],
    [2.426,1.128,1.622,.186,.174],[2.389,1.235,1.624,.16,.154],[2.347,1.32,1.622,.103,.103],[2.296,1.383,1.628,.081]],c)
  const joints=[]
  for(const d of [-1,1]){
    const x=2.463+d*.18,z=1.559+d*.116
    const y=ground(w,x,z)
    band(m,[[2.468,.846,1.581+.074*d,.078],[x+.097,.697,z,.086],[x+.034,.523,z,.072],
      [x,.345,z,.056],[x-.014,y+.093,z,.032],[x-.011,y+.052,z,.021]],c)
    const steel=(x,y,z)=>color(0x888479).multiplyScalar(.68+.64*bell((sin(27*x+12*z)-.216)/.34))
    m.rod([x,.369,z],[x+.048,.708,z],.079,.106,steel,22)
    for(let j=0;j<3;j++)m.ring([x+.015*j,.359+.113*j,z],.08+.008*j,.008,0x3b372c,[PI/2,0,-.14])
    for(let i=0;i<11;i++){
      const a=i*2*PI/11
      m.oval([x+.106*sin(a)+.036,.641,z+.104*cos(a)],[.01,.01,.01],0xe4d5a6,[],8)
      for(let j=0;j<2;j++)m.ring([x+.073*sin(a),.316-.054*j,z+.073*cos(a)],.022,.004,0x8c8b75,[0,a+j*PI/2,0],9)
    }
    for(let i=-1;i<3;i++){
      const span=i===2?.136:-.216
      const points=[0,.326,.6,.91,1].map(t=>{
        const a=x-.014+span*t,b=z+.073*(i===2?0:i)*t
        return [a,ground(w,a,b)+.005+.056*(1-t)**2+.011*sin(PI*t),b]
      })
      m.curl(points,[.022,.015,.012,.008,.001],0xa88e54,14,6)
    }
    const start=m.shapes.length
    joints.push(mantleWing(m,d))
    assign(m,start,d<0?4:5)
  }
  band(m,[[2.487,1.132,1.543,.041],[2.69,.921,1.527,.056],[2.847,.586,1.55,.047],[3.031,.169,1.551,.002]],patina(0xb1963d),[0,0,1],12)
  m.rod([2.528,.949,1.556],[2.773,1.065,1.56],.016,.011,brass)
  // The thin foreclaw follows the upper-arm frame at its tips. Its
  // proximal knuckle stays on the bird throughout the short recoil.
  for(const d of [-1,1]){
    const mesh=man.o.geometry
    const shoulder=surfaceSampler(d>0?mesh:mesh.clone().scale(1,1,-1),1.16,1.4)
    const z=1.588+.211*d
    const g=m.curl([[2.376,1.215,1.627+d*.113],[2.189,1.109,1.62+d*.127],[2.039,1.277,z],[1.78,1.28,z]],[.038,.032,.022,.012],0x565548)
    const follow=(x)=>smoothstep(-x,-2.181,-1.824)
    bind(g,0,6,follow)
    for(let i=-1;i<2;i++){
      const x=1.626+.008*i,y=1.279+.083*i
      const tip=d*(shoulder(x,y,d*z+.056)+.001)
      bind(m.curl([[1.79,1.28,z],[1.707,1.284+.064*i,z+.042*d],[1.65,1.28+.079*i,z+.079*d],[x,y,tip]],[.014,.011,.008,.0005],0xb9af8f,14,6),6)
    }
  }
  const head=m.shapes.length,hinge=[2.281,1.409,1.63]
  band(m,[[2.398,1.334,1.63,.04],[2.342,1.423,1.63,.109],[2.244,1.449,1.63,.131],[2.143,1.458,1.63,.09],[2.085,1.454,1.63,.039]],c,[0,1,0],22)
  for(const d of [-1,1]){
    m.oval([2.195,1.467,1.63+.099*d],[.038,.036,.019],0xb5a46a)
    m.oval([2.192,1.47,1.63+.109*d],[.03,.03,.022],ink,[],17)
    m.oval([2.179,1.482,1.63+.129*d],[.009,.008,.004],chalk,[],9)
    m.curl([[2.309,1.519,1.63+.076*d],[2.47,1.667,1.63+.131*d],[2.512,1.851,1.63+.158*d],[2.488,1.898,1.63+.173*d]],[.012,.011,.006,.001],0xb1a375)
    m.curl([[2.498,1.774,1.63+.164*d],[2.554,1.815,1.63+.176*d],[2.612,1.808,1.63+.182*d]],[.009,.006,.001],0xb1a375)
  }
  band(m,[[2.179,1.477,1.63,.086,.055],[2.088,1.508,1.63,.044,.032],[1.97,1.555,1.63,.002,.002]],patina(0xb2a481),[0,1,0])
  assign(m,head,1)
  bind(band(m,[[2.213,1.391,1.63,.063,.037],[2.088,1.415,1.63,.037,.021],[1.992,1.449,1.63,.002,.002]],patina(0x9e936f),[0,1,0]),2)
  return animate(m,'croak',1.38,.096,11.07,[2.104,1.486,1.63],1,(b,t)=>{
    const call=pulse(t,10.77,11.145,11.323,11.83)
    const span=pulse(t,10.154,10.91,11.342,13.4)
    const flutter=.097*span*sin(t*17.28)
    pivot(b[1],b[0],hinge,0,0,-.109*call)
    pivot(b[2],b[1],[2.214,1.403,1.63],0,0,.21*call)
    for(const [i,d] of [[0,-1],[1,1]])pivot(b[i+4],b[0],joints[i],-d*(.122*span+flutter),.14*span,.083*d*span)
    b[6].copy(man.b[1])
  })
}
export function blueMass(w){
  const readerMount=captive(w),readerBody=reader(w)
  const spoon=tell(w),animal=marionette(w),robe=officiant(w)
  const man=penitent(w),bird=moth(w,man)
  for(const [x,z,r] of [[-2.29,.901,.305],[-1.632,1.188,.389],[-1.71,1.798,.348],[-1.143,1.431,.393],[-.16,1.16,.492],[1.13,.843,.336],[1.568,1.625,.34],[2.396,1.626,.424]])w.block(X(u)+x,Z(v)+z,r)
  return {readerMount,readerBody,spoon,animal,robe,man,bird}
}
