import * as T from 'three'
import {Forms,radial} from './forms.js'
import {height,blade} from './land.js'
import {color,TAU} from './paint.js'

const black=0x1d2122,white=0xffedcc,amber=0xf5b72c,red=0xd53517

export function finch(world,x,z,s=1,angle=-2.75){
  const {scene,paint,animate,block}=world
  const bird=new T.Group(),body=new Forms(),face=new Forms()
  const feather=0x74513d,feet=0xb56a3d
  body.oval([0,1.83,0],[1.56,1,.925],0xf7d397,[0,0,.33],26)
  body.oval([-.11,2.16,0],[1.54,.93,.92],0xab7045,[0,0,.32],26)
  for(const side of [-1,1]){
    const h=side*.34
    body.rod([.08,.39,h],[.24,1.62,h],.058,.14,feet,8)
    body.rod([.08,.43,h],[.18,.08,h],.065,.045,feet,8)
    for(const j of [-1,0,1]){
      body.curl([[.16,.09,h],[.41,.1,h+.097*j],[.62,.01,h+.2*j]],[.052,.038,.013],feet,6)
    }
    body.oval([-.32,2.04,side*.716],[1.449,.616,.278],black,[0,0,.37],21)
    for(let j=0;j<8;j++){
      const y=1.48+j*.119
      body.oval([-.91,y,side*(.839-.012*j)],[1.17,.116,.081],j<2?black:0x333331,[0,0,.313+j*.033],10)
      body.oval([-1.846,y-.325-j*.022,side*(.842-.012*j)],[.127,.06,.082],white,[0,0,.32],8)
    }
    body.oval([-.733,1.971,side*.953],[.269,.51,.062],amber,[0,0,-.13])
    body.oval([.054,2.26,side*.931],[.722,.394,.158],feather,[0,0,.29])
    for(let j=0;j<5;j++){
      body.oval([-.29+j*.152,2.094+j*.03,side*1.05],[.154,.057,.053],0xd1a36a,[0,0,.59],8)
      body.oval([-1.92,1.28,side*(j*.099)],[1.18,.066,.104],j===4?white:black,[0,side*j*.035,.21],9)
    }
  }
  face.oval([0,0,0],[.768,.747,.74],black,[],26)
  face.oval([.18,-.048,0],[.662,.65,.763],white,[],24)
  face.oval([.49,.081,0],[.548,.545,.671],red,[],22)
  for(const side of [-1,1]){
    face.oval([.284,.135,side*.66],[.32,.142,.099],black,[0,0,.111])
    face.oval([.266,.154,side*.759],[.126,.128,.048],amber)
    face.oval([.266,.154,side*.784],[.107,.11,.053],0x030303)
    face.oval([.303,.197,side*.836],[.032,.032,.013],white,[],8)
  }
  face.rod([.793,.078,0],[1.693,-.022,0],.221,.01,0xf0c791,14)
  face.rod([.83,-.106,0],[1.652,-.035,0],.143,.005,0xb57c4d,14)
  face.rod([1.473,.001,0],[1.72,-.03,0],.062,.001,black)
  const head=face.mesh(paint)
  head.position.set(.885,2.865,0)
  bird.add(body.mesh(paint),head)
  bird.position.set(x,height(x,z),z)
  bird.scale.setScalar(s);bird.rotation.y=angle
  scene.add(bird);block(x,z,s*1.21)
  animate.push(t=>{
    head.rotation.y=.43*Math.sin(t*1.12)+.144*Math.sin(3*t)
    head.rotation.z=-.15-.28*Math.sin(t*.67)**9+.07*Math.cos(2.82*t)
    head.position.y=2.86+.038*Math.sin(t*3)
  })
}

function wing(material,c){
  const f=new Forms()
  f.curl([[0,0,0],[.41,.16,-.11],[1,.26,-.28],[1.39,.23,-.73]],[.115,.191,.122,.006],c,8,5)
  const mesh=f.mesh(material)
  mesh.scale.y=.29
  return mesh
}
export function flock(world){
  const {scene,r,paint,animate}=world
  const f=new Forms(),c=world.dark?black:0x303434
  f.oval([0,0,0],[.125,.129,.51],c,[],8)
  f.rod([0,.051,.42],[0,.041,.774],.088,.002,c,5)
  const torso=f.mesh(paint),pinion=wing(paint,c)
  for(let j=0;j<36;j++){
    const bird=new T.Group(),l=pinion.clone(),right=pinion.clone()
    l.scale.x=-1
    bird.add(torso.clone(),l,right);scene.add(bird)
    bird.scale.setScalar(r(.18,.48))
    const radius=r(12,18),h=r(11,16),a=r(-.81,.82)+j%2*3.141,phase=r(0,TAU)
    animate.push(t=>{
      const u=a+.162*t
      bird.position.set(radius*Math.sin(u)-5,h+1.25*Math.sin(phase+t*.65),radius*Math.cos(u)-11)
      bird.rotation.y=u+Math.PI/2
      bird.rotation.z=-.21
      right.rotation.z=.75*Math.sin(t*6.94+phase)*(.51+.49*Math.cos(t*1.25+phase))
      l.rotation.z=-right.rotation.z
    })
  }
}

export function airFish(world,phase,size=1){
  const {scene,animate,paint}=world
  const f=new Forms(),body=new T.Group()
  f.oval([0,0,0],[2.16,.81,.681],(x,y)=>color(y>0?0x588197:0xd2b38c),[],24)
  f.oval([1.26,0,0],[.75,.656,.601],0x89abb3)
  for(let j=0;j<8;j++){
    for(let k=0;k<5;k++){
      const x=.638-j*.262,y=.48-k*.225,z=Math.sqrt(Math.max(.02,1-(x/2.16)**2-(y/.81)**2))*.68
      for(const sign of [-1,1])f.oval([x,y,sign*z],[.163,.144,.042],(j+k)%2?0x86a595:0x729387,[0,0,.31],7)
    }
  }
  for(const sign of [-1,1]){
    f.oval([1.52,.175,sign*.519],[.179,.178,.065],amber)
    f.oval([1.56,.16,sign*.559],[.118,.118,.05],black)
    f.oval([-.19,-.48,sign*.608],[.62,.236,.085],red,[0,sign*.38,.68])
    f.oval([-2.13,sign*.384,0],[.946,.298,.07],0xe27945,[0,0,-sign*.64])
    f.curl([[.85,.66,0],[.88,1.4,.36*sign],[.13,1.922,.409*sign],[-.51,1.78,.3*sign]],[.111,.06,.04,.011],0xffb332)
    f.oval([-.52,1.596,.3*sign],[.168,.213,.169],red)
  }
  f.oval([2.032,-.08,0],[.18,.063,.2],0x874431)
  const l=wing(paint,white),right=wing(paint,white)
  l.position.y=right.position.y=.5;l.scale.x=-1
  body.add(f.mesh(paint),l,right)
  body.scale.setScalar(size);scene.add(body)
  animate.push(t=>{
    const a=t*.122+phase
    body.position.set(Math.sin(a)*18,7.4+Math.sin(a*4)*1.48,-8-Math.cos(a)*13)
    body.rotation.y=-a;body.rotation.z=.097*Math.sin(4*a)
    right.rotation.set(.1,Math.PI/2,.89+.54*Math.sin(t*4))
    l.rotation.set(.1,Math.PI/2,-right.rotation.z)
  })
}

export function lilies(world){
  const {scene,r,paint}=world
  const f=new Forms()
  for(let j=0;j<21;j++){
    const x=(j%2?1:-1)*r(1.78,4.06),z=r(14.1,18.4),y=height(x,z)-.12,h=r(.53,1.54)
    const c=j%3===0?0xe16857:0xe7bf75
    radial(6,(_,__,a)=>blade(f,x,y,z,a,h*r(.21,.81),.118,.53,0x748339))
    f.curl([[x,y,z],[x+.02,y+h*.66,z],[x+.163,y+h,z]],[.024,.018,.012],0x6e8434,6,4,.016)
    radial(6,(dx,dz,a,i)=>{
      blade(f,x+.163,y+h,z,a,.105+.06*(i%2),.075,.214,c,.106)
      f.oval([x+.163+dx*.063,y+h+.116,z+dz*.063],[.017,.094,.017],amber,[],5)
    })
  }
  scene.add(f.mesh(paint))
}
export function pollen(world){
  const {scene,r,animate,dark}=world
  const g=new T.BufferGeometry(),points=[]
  for(let i=0;i<1260;i++)points.push(r(-34,34),r(0,13),r(-34,34))
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:world.uniforms.t,night:{value:+dark}},
    vertexShader:`uniform float t,night;varying float v;
      void main(){vec3 p=position;
        p.x+=sin(t*.61+p.z);p.z+=.6*cos(t*.42+p.y);
        p.y=mod(p.y+t*(.065+.813*night),13.)+.27*cos(t+p.z);
        vec4 point=modelViewMatrix*vec4(p,1.);
        v=.19+.79*pow(sin(p.x*5.+t)*.5+.5,2.);
        gl_PointSize=clamp((40.+22.*night)/(-point.z),1.,12.);
        gl_Position=projectionMatrix*point;}`,
    fragmentShader:`uniform float night;varying float v;
      void main(){float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(1.,.72-.39*night,.31-.25*night,v*(1.-smoothstep(.0,.5,d)));}`
  })
  scene.add(new T.Points(g,m))
}
