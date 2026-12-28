import * as T from 'three'
import { undertow, drownedGold } from './abyss/undertow.js'
import { color, TAU } from '../paint.js'
import { random } from './rig.js'
import { flights, heaves, mouthAt, plunges, waterline } from './cycle.js'

// Surface waves carry both height and pigment. Plane clipped to the actual
// shaft, so the expanding crests end against the inside of the masonry.
function basin(w, origin, gold) {
  const waves = Array.from({ length: 16 }, () => new T.Vector4())
  const material = new T.ShaderMaterial({
    uniforms: {
      grain: w.uniforms.grain,
      oil: w.uniforms.oil,
      waves: { value: waves },
      ducats: { value: gold.centres },
      normalsBelow: { value: gold.axes },
      stampBelow: { value: gold.stamps },
      waveCount: { value: 0 },
      filmStart: { value: 0 },
    },
    vertexShader: `
      uniform vec4 waves[16];
      uniform int waveCount,filmStart;
      varying vec3 point;
      varying vec4 stain;
      varying vec2 slope;
      void main(){
        vec3 p=position;
        stain=vec4(0.);
        slope=vec2(0.);
        for(int i=0;i<waveCount;i++){
          vec4 hit=waves[i];
          float r=distance(p.xz, hit.xy);
          float age=hit.z;
          float size=abs(hit.w);
          float speed=.66+size*.24;
          float phase=r-age*speed;
          float trail=1.-smoothstep(.08,.32,abs(phase+.072));
          float envelope=size*trail*(1.-smoothstep(.08,2.26,age))*smoothstep(0.,.063,age);
          float frequency=32.-size*9.4;
          float wave=cos(phase*frequency);
          slope-=.076*envelope*frequency*sin(phase*frequency)*(p.xz-hit.xy)/max(r,.001);
          float bowl=(1.-smoothstep(.005,.137+.09*size,r))*(1.-smoothstep(0.,.46,age));
          p.y+=.085*envelope*wave-.057*size*bowl;
          stain.x+=envelope*max(.0,wave);
          stain.y+=hit.w<0.?size*(1.-smoothstep(.03,.32+age*.126,r))*(1.-smoothstep(.02,2.26,age)):0.;
          stain.z+=bowl*size;
          // The film leaves a spreading blue wash on the brown water.
          if(i>=filmStart){
            float ink=1.-smoothstep(.03,.24+.68*age,r);
            stain.w+=ink*size*(1.-smoothstep(.19,2.25,age))+.51*envelope;
          }
        }
        p.y*=1.-smoothstep(1.25,1.398,length(p.xz));
        point=p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform mat4 modelMatrix;
      ${drownedGold}
      varying vec3 point; varying vec4 stain;
      varying vec2 slope;
      uniform sampler2D grain,oil;
      void main(){
        float r=length(point.xz);
        if(r>1.423)discard;
        vec2 uv=point.xz;
        vec3 strokes=texture2D(oil,uv*vec2(.49,1.36)).rgb-.5;
        float tooth=texture2D(grain,uv*vec2(.82,2.25)).r-.5;
        vec3 N=normalize(vec3(-slope.x,1.,-slope.y)+.047*strokes);
        vec3 V=normalize(cameraPosition-(modelMatrix*vec4(point,1.)).xyz);
        vec3 light=reflect(-V,N);
        float glint=pow(max(0.,dot(light,normalize(vec3(-.31,.83,-.43)))),14.);
        float gold=exp(-abs(abs(uv.x+.43*N.x+.19*strokes.r)-.96)*16.);
        vec3 base=mix(vec3(.083,.042,.034),vec3(.247,.132,.066),.37+.68*strokes.g+.32*tooth);
        base+=vec3(.36,.235,.116)*gold*(.37+strokes.b);
        base+=vec3(.178,.196,.173)*glint*(.63+strokes.g);
        base=mix(base,vec3(.48,.226,.065),clamp(stain.y*(1.+strokes.g+tooth),0.,.71));
        base+=vec3(.9,.698,.392)*(.22+glint+.16*N.x)*stain.x;
        base=mix(base,vec3(.043,.141,.216)+.13*strokes+.12*glint,clamp(1.7*stain.w,0.,.91));
        base+=vec3(.87,.56,.193)*stain.z*(.4+.63*strokes.b);
        vec3 ray=refract(-V,N,.752);
        base=submerged(point,ray,base,strokes.g);
        base*=1.-.64*smoothstep(1.32,1.425,r);
        gl_FragColor=vec4(base,1.);
      }`,
  })
  const n = w.cpu ? 58 : 86
  const pool = new T.Mesh(new T.PlaneGeometry(2.85, 2.85, n, n).rotateX(-Math.PI / 2), material)
  pool.name = 'Тёмная вода под троном'
  pool.position.copy(origin)
  pool.position.y += waterline
  // Retain the regular wave grid, including in the distance.
  w.after.push(() => w.scene.add(pool))
  return pool
}

const gravity = 4.17
function streams(face) {
  const drops = [],
    impacts = [],
    sounds = []
  for (const [i, [start, duration, power]] of heaves.entries()) {
    const count = Math.round(49 * duration)
    for (let j = 0; j < count; j++) {
      const seed = 101 * i + j
      const side = j % 4 === 3 || random(seed, 6) < 0.165
      const phase = (j + 0.54 * random(seed)) / count
      const s = start + phase * duration
      const p = mouthAt(s, face)
      const force = power * (0.5 + 0.5 * Math.sin(Math.PI * phase))
      const spread = side ? 0.37 : 0.056
      const vx = -0.47 * force + spread * (random(seed, 1) - 0.5)
      const vy = -0.83 * force - 0.18 * random(seed, 2)
      const vz = 0.212 * force + spread * (random(seed, 3) - 0.5)
      const life = (vy + Math.sqrt(vy * vy + 2 * gravity * (p.y - waterline))) / gravity
      const r = (side ? 0.011 : 0.026) * force * (0.69 + 0.58 * random(seed, 4))
      const dye = color(side ? 0xdea660 : j % 3 ? 0x713a20 : 0x9e5532)
      drops.push({ s, p, vx, vy, vz, r, life, dye })
      // A wave train for the main pulses, not a new ripple for every bead.
      if (j % 10 === 0) {
        const hit = { t: s + life, x: p.x + vx * life, z: p.z + vz * life, force: -0.225 * power }
        impacts.push(hit)
        if (!j) {
          Object.assign(hit, { s, p, sound: 'pour' })
          sounds.push(hit)
        }
      }
    }
  }
  return { drops, impacts, sounds }
}

function spray(hits) {
  const result = []
  for (const [i, hit] of hits.entries()) {
    const strength = Math.abs(hit.force)
    const n = Math.round(4 + strength * 23)
    for (let j = 0; j < n; j++) {
      const seed = i * 83 + j
      const angle = (TAU * (j + random(seed))) / n
      const speed = (0.29 + 0.7 * random(seed, 2)) * Math.sqrt(strength)
      const vy = (0.74 + random(seed, 1) * 1.33) * Math.sqrt(strength)
      const r = (0.011 + random(seed, 5) * 0.024) * Math.sqrt(strength)
      result.push({
        s: hit.t + 0.04 * random(seed, 9),
        p: new T.Vector3(hit.x, waterline, hit.z),
        vx: speed * Math.cos(angle),
        vz: speed * Math.sin(angle),
        vy,
        r,
        life: (2 * vy) / gravity,
        dye: color(
          hit.vertex != null
            ? j % 3
              ? 0x466886
              : 0x90bcce
            : hit.force < 0
              ? 0x995824
              : j % 4
                ? 0x735032
                : 0xe7c576
        ),
      })
    }
  }
  return result
}

export function pitFlow(w, origin, face, wakes, film) {
  const gold = undertow()
  const pool = basin(w, origin, gold)
  const { drops, impacts, sounds } = streams(face)
  const hits = [...flights, ...impacts, ...plunges].sort((a, b) => a.t - b.t)
  // A single contact object supplies timing and position to the wave,
  // the spray and the spatial player. Only the leading impacts are heard.
  const contacts = [...hits, ...film]
  const audible = contacts.filter((hit) => hit.sound)
  const tracks = [...drops, ...spray(contacts)]
  // The two small ripples produce neither airborne drops nor another impact sound.
  const disturbances = [...hits, ...wakes]
  // One instanced draw for the interrupted stream, its satellites, and
  // the crowns kicked up as the discs and the prisoner enter the water.
  const jet = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.ShaderMaterial({
      vertexShader: `
        varying vec3 dye,n;
        void main(){
          mat3 axes=mat3(instanceMatrix);
          vec3 s=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
          n=normalize(axes*(normal/max(s,vec3(1.e-8))));
          dye=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 dye,n;
        void main(){
          float key=max(0.,dot(normalize(n),normalize(vec3(-.41,.69,.71))));
          vec3 wet=dye*(.53+.61*key)+vec3(.57,.46,.32)*pow(key,16.);
          gl_FragColor=vec4(wet,1.);
        }`,
    }),
    tracks.length
  )
  jet.position.copy(origin)
  jet.name = 'Струи и брызги в яме'
  jet.boundingSphere = new T.Sphere(new T.Vector3(), 2.13)
  jet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  jet.setColorAt(0, tracks[0].dye)
  jet.instanceColor.setUsage(T.DynamicDrawUsage)
  w.scene.add(jet)
  const velocity = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const bead = new T.Object3D()
  function update(t) {
    let count = 0
    for (const { s, p, vx, vy, vz, r, life, dye } of tracks) {
      const age = t - s
      if (age < 0 || age > life) continue
      bead.position.set(p.x + vx * age, p.y + age * (vy - 0.5 * gravity * age), p.z + vz * age)
      velocity.set(vx, vy - gravity * age, vz)
      const elongation = 1 + 0.58 * velocity.length()
      bead.quaternion.setFromUnitVectors(up, velocity.normalize())
      bead.scale.set(r / Math.sqrt(elongation), r * elongation, r / Math.sqrt(elongation))
      bead.updateMatrix()
      jet.setMatrixAt(count, bead.matrix)
      jet.setColorAt(count, dye)
      count++
    }
    jet.count = count
    jet.visible = count > 0
    if (count) jet.instanceMatrix.needsUpdate = jet.instanceColor.needsUpdate = true
    const { waves, waveCount, filmStart } = pool.material.uniforms
    waveCount.value = 0
    for (const hit of disturbances) {
      const age = t - hit.t
      if (age < 0 || age > 2.26) continue
      waves.value[waveCount.value++].set(hit.x, hit.z, age, hit.force)
    }
    filmStart.value = waveCount.value
    for (const hit of film) {
      const age = t - hit.t
      if (age >= 0 && age <= 2.26) waves.value[waveCount.value++].set(hit.x, hit.z, age, hit.force)
    }
  }
  return { pool, jet, tracks, hits, wakes, film, sounds, audible, update, gold }
}
