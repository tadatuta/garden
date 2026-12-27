import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three'
import { accents } from '../chorus.js'
import { random } from '../rig.js'

// The red slash against the hanging hips has a dark trailing edge and
// separate flecks above it. Release them into the pole frame so the
// rising smoke does not turn upside down with the captive.
export function sparks(w, prisoner) {
  const g = new BufferGeometry()
  const seeds = []
  for (const [j, mark] of [2.31, 2.49, 9.72, 11.84].entries()) {
    for (let i = 0; i < (w.cpu ? 36 : 56); i++) {
      const id = i + j * 57
      seeds.push(mark + 0.17 * random(id, 137), random(id, 28), i % 3 === 0 ? 1 : 0)
    }
  }
  g.setAttribute('position', new Float32BufferAttribute(seeds, 3))
  g.computeBoundingSphere()
  g.boundingSphere.center.set(0, 0.3, 0)
  g.boundingSphere.radius = 1.25
  const beat = { value: 0 }
  const height = { value: 600 }
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { beat, height },
    vertexShader: `
      uniform float beat, height;
      varying vec3 mark;
      void main(){
        float age=mod(12.+beat-position.x,12.);
        float spark=position.z, seed=position.y;
        float life=age/mix(1.27+.39*seed,.29+.34*seed,spark);
        float spin=seed*37.;
        float wind=mix(.66,1.,step(position.x,3.));
        vec3 p=vec3(wind*age*(.46+.17*cos(spin)+spark*.59),
                    age*(.23+.31*seed+spark*(.51-1.49*age))+.17*age*age,
                    age*(.14+.19*sin(spin+age)));
        p.x+=.053*sin(spin+age*7.)*life*(1.-spark);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float r=mix(.088+.344*life,.032+.065*seed,spark);
        gl_PointSize=clamp(r*height*projectionMatrix[1][1]/max(.001,-2.*eye.z),1.,124.);
        if(life>=1.)gl_Position=vec4(2.,2.,2.,1.);
        mark=vec3(life,spark,spin);
      }`,
    fragmentShader: `
      varying vec3 mark;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        p.x+=.127*sin(6.*p.y+mark.z);
        float life=mark.x;
        // The short incandescent marks break into cooler, thin strokes.
        p.y = mix(p.y, (p.y+.46*p.x)*2.85,mark.y);
        float edge=1.-smoothstep(.04,1.,dot(p,p));
        float a=edge*smoothstep(.0,.068,life)*(1.-smoothstep(.16,1.,life));
        vec3 soot=mix(vec3(.96,.242,.036),vec3(.057,.033,.024),smoothstep(.018,.131,life));
        vec3 gold=mix(vec3(1.,.915,.624),vec3(.85,.21,.048),life);
        gl_FragColor=vec4(mix(soot,gold,mark.y),a*mix(.254,.99,mark.y));
      }`,
  })
  const trail = new Points(g, material)
  trail.name = 'Искры под древком'
  trail.onBeforeRender = (renderer) => {
    height.value = renderer.domElement.height
  }
  prisoner.parent.add(trail)
  const singe = accents(w, 'singe', trail, 12, [2.31, 11.84])
  const update = (t) => {
    beat.value = t % 12
    prisoner.updateMatrix()
    trail.position.copy(prisoner.userData.sacrum).applyMatrix4(prisoner.matrix)
    trail.visible = beat.value < 4.34 || beat.value >= 9.72
    singe(t)
  }
  update(0)
  w.animate.push(update)
}
