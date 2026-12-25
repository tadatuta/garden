import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, mix } from '../paint.js'

import { sheet, cx, cy, focal, perch } from './register.js'
export { viewAngle, perch, sheet } from './register.js'
const S = Math.sin(perch.pitch),
  C = Math.cos(perch.pitch)
export function point(u, v, d) {
  const h = ((cy - v) * d) / focal
  return new T.Vector3(((u - cx) * d) / focal, perch.y + d * S + h * C, perch.z - d * C + h * S)
}
export function project(p) {
  const h = p.y - perch.y,
    z = perch.z - p.z,
    d = h * S + z * C
  return [cx + (focal * p.x) / d, cy - (focal * (h * C - z * S)) / d, d]
}
export const waterline = (v) => perch.y / (((v - cy) * C) / focal - S)
let panel, strokeMap
export async function loadPlumage() {
  if (!panel) {
    const loader = new T.TextureLoader()
    ;[panel, strokeMap] = await Promise.all(
      ['plumage', 'brushwork'].map((file) => loader.loadAsync('./' + file + '.webp'))
    )
    strokeMap.wrapS = strokeMap.wrapT = T.RepeatWrapping
    strokeMap.anisotropy = 2
    panel.anisotropy = 4
  }
  return panel
}
export function varnish(world) {
  return new T.ShaderMaterial({
    uniforms: {
      approach: { value: 1 },
      hazeRange: { value: world.bounds ? 4.27 : 1 },
      scan: { value: panel },
      strokes: { value: strokeMap },
      grain: world.uniforms.grain,
      t: world.uniforms.t,
    },
    side: T.DoubleSide,
    defines: world.cpu ? { LIGHTWEIGHT: 1 } : {},
    vertexShader: `
      attribute vec4 dye,brush;
      varying vec4 pigment,materialUV;
      varying vec2 paintUV;
      varying vec3 wn,wp;
      void main(){
        pigment=dye;materialUV=brush;
        paintUV=uv;
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;
        wn=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec4 pigment,materialUV;
      varying vec2 paintUV;
      varying vec3 wp,wn;
      uniform sampler2D scan,grain,strokes;
      uniform float approach,hazeRange;
      void main(){
        #ifndef LIGHTWEIGHT
        if(approach<1.&&fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.56984)))>approach)discard;
        #endif
        vec3 n=normalize(wn);
        vec3 view=normalize(cameraPosition-wp);
        if(dot(view,n)<0.)n=-n;
        vec3 original=texture2D(scan,paintUV).rgb;
        vec2 p=vec2(wp.x+wp.z*.67,wp.y-wp.z*.68);
        vec3 patina=texture2D(grain,p*.67).rgb-.5;
        #ifdef LIGHTWEIGHT
        float detail=1.+.14*patina.g;
        #else
        vec2 fissure=vec2(.482,.546)+vec2(.016,.031)*(abs(fract(p*.93)*2.-1.)-.5);
        vec3 crack=texture2D(scan,fissure).rgb;
        float detail=clamp(dot(crack,vec3(.353,.46,.106))+.44,.95,1.05);
        #endif
        float coverage=abs(pigment.a);
        vec3 c=mix(pigment.rgb*detail,original,coverage);
        if(materialUV.z>4.5){
          vec3 pat=texture2D(strokes,materialUV.xy).rgb-.5;
          c+=(.18+c)*(.54*pat.b+.17*pat.g+.069*pat.r)*(1.-.62*coverage);
          // Facial marks follow the cranial surface on the occluded side.
          // Keep the portrait in the original paint where the scan is readable.
          if(materialUV.z>5.5){
            vec2 angle=(materialUV.xy-.5)*vec2(6.2831853,3.13531);
            float x=abs(sin(angle.x)*cos(angle.y)), y=sin(angle.y);
            float brow=length(vec2((x-.369)*4.05,(y+.185-.53*(x-.36)*(x-.36))*23.));
            float lid=length(vec2((x-.37)*5.56,(y+.038-.86*(x-.37)*(x-.37))*23.));
            float nose=length(vec2((x-.103)*15.,(y-.237)*36.));
            float lip=length(vec2(x*4.1,(y-.443+.46*x*x+.021*cos(x*23.))*32.));
            float under=length(vec2((x-.362)*5.,(y-.069)*12.));
            float ink=.56*exp(-lid*lid)+.33*exp(-brow*brow)+.37*exp(-nose*nose)+.15*exp(-under*under);
            float bare=(1.-smoothstep(.05,.84,coverage))*smoothstep(.09,.39,cos(angle.x));
            c*=1.-bare*ink;
            c*=1.-vec3(.19,.48,.42)*exp(-lip*lip)*bare;
          }
        }else if(materialUV.z>3.5){
          vec2 st=materialUV.xy;
          float part=st.x+.012*sin(11.*st.y+23.*st.x);
          vec3 fibre=texture2D(strokes,vec2(part*.67,st.y*.71)).rgb-.5;
          float locks=sin(part*183.+fibre.g*.67);
          float glint=pow(max(.0,locks),6.);
          c+=(.23+c)*(.77*fibre.g+.12*locks+.138*fibre.b)*(1.-.62*coverage);
          c+=vec3(.099,.067,.034)*glint*smoothstep(.14,.76,st.y);
        }else if(materialUV.z>2.5){
          float q=materialUV.x,phase=materialUV.y+.135*abs(q)+.045*q*q;
          float root=materialUV.w;
          vec3 stroke=texture2D(strokes,vec2(phase*.43+root,q*.141+root)).rgb-.5;
          float barb=stroke.g*1.36+stroke.b*.55;
          float rib=1.-smoothstep(.013,.056,abs(q));
          float edge=smoothstep(.79,1.,abs(q));
          c*=root*(1.01-.24*edge-.12*materialUV.y+.17*barb);
          c+=vec3(.94,.83,.64)*(.101*rib+.043*barb+.017*q);
          c+=.068*vec3(.12,.49,.56)*smoothstep(.04,.29,c.b-c.r)*max(0.,n.y+.47);
        }else if(materialUV.z>.5){
          vec2 st=materialUV.xy;
          vec3 pigmentDetail=texture2D(strokes,st).rgb-.5;
          float wear=texture2D(strokes,st*2.43).b-.5;
          float feather=materialUV.z<1.5 ? pigmentDetail.r : .22*pigmentDetail.r;
          float hair=materialUV.z<1.5 ? pigmentDetail.g : texture2D(strokes,st*vec2(.33,1.)).g-.5;
          float relief=materialUV.w*(feather*.93+hair*.96+.82*wear+.59*pigmentDetail.b);
          c+= (c+.13)*relief*(1.-coverage*.60);
          c+=vec3(.04,.033,.02)*smoothstep(.16,.28,hair+feather*.45);
        }
        vec3 light=normalize(vec3(.54,.73,.52));
        float diffuse=dot(n,light);
        float edge=abs(dot(n,view));
        float shadow=1.-smoothstep(-.04,.084,wp.y);
        float glint=pow(max(.0,dot(n,normalize(view+light))),42.);
        if(pigment.a<0.){
          vec2 tile=vec2(.42,.765)+vec2(.041,.038)*(abs(fract(p*1.58)*2.-1.)-.5);
          float speck=texture2D(scan,tile).g;
          c *= .68+.83*speck;
          c += vec3(.16,.138,.025)*smoothstep(.37,.48,speck);
          c *= .7+.3*smoothstep(.1,.8,n.y+.48);
          c += vec3(.075,.08,.025)*smoothstep(.37,.45,speck);
        }
        c*= (1.+dot(patina,vec3(.12,.147,.09))*(1.-coverage*.57));
        c*=mix(.79+.42*diffuse, .97+.14*diffuse,coverage);
        c*=.73+.27*smoothstep(0.,.32,edge);
        c+=vec3(.98,.77,.46)*(.064*glint+.14*pow(1.-edge,3.)*max(0.,diffuse));
        c*=1.-.23*shadow;
        c+=.034*(texture2D(grain,gl_FragCoord.xy/512.).r-.5);
        float far=smoothstep(16.,46.,length(cameraPosition-wp)/hazeRange);
        #ifdef LIGHTWEIGHT
        far=max(far,1.-approach);
        #endif
        gl_FragColor=vec4(mix(c,vec3(.86,.7,.47),far*.72),1.);
      }`,
  })
}

// Shape-preserving Hermite interpolation keeps neighbouring contours from
// overshooting one another at feathers, thin bills, and joints.
function sample(rows, u) {
  let i = 0
  while (i < rows.length - 2 && u > rows[i + 1][0]) i++
  const a = rows[i],
    b = rows[i + 1],
    before = rows[i - 1],
    after = rows[i + 2]
  const dx = b[0] - a[0],
    t = clamp((u - a[0]) / dx)
  return a.map((start, k) => {
    const end = b[k],
      s = (end - start) / dx
    const slope = (l) => (l * s > 0 ? (2 * l * s) / (l + s) : 0)
    const m = before ? slope((start - before[k]) / (a[0] - before[0])) : s
    const n = after ? slope((after[k] - end) / (after[0] - b[0])) : s
    return mix(start, end, t * t * (3 - 2 * t)) + dx * t * (1 - t) * ((1 - t) * m - t * n)
  })
}
const pale = color(0xd5c19a)
function tint(c) {
  if (c == null) return [...pale.toArray(), 1]
  if (Array.isArray(c)) return [...color(c[0]).toArray(), c[1]]
  return [...color(c).toArray(), 0]
}
export class Studio {
  constructor(world, name) {
    this.world = world
    this.name = name
    this.shapes = []
  }
  apply(g, c, uv) {
    const p = g.attributes.position
    const dye = new Float32Array(p.count * 4),
      tc = new Float32Array(p.count * 2)
    const constant = typeof c !== 'function' && tint(c)
    const pt = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i)
      const [u, v, d] = project(pt)
      const [a, b] = uv ? uv(i, u, v, d) : [u, v]
      tc[i * 2] = a / sheet[0]
      tc[i * 2 + 1] = 1 - b / sheet[1]
      dye.set(constant || tint(c(u, v, d, i)), i * 4)
    }
    g.setAttribute('brush', new T.BufferAttribute(new Float32Array(p.count * 4), 4))
    g.setAttribute('uv', new T.BufferAttribute(tc, 2))
    g.setAttribute('dye', new T.BufferAttribute(dye, 4))
    this.shapes.push(g)
    return g
  }
  // Each station describes an elliptical volume. The last two optional values
  // move the texture seam around a region hidden by another figure in the scan.
  // [axis, near edge, far edge, centre depth in m, half thickness in px, uv0, uv1]
  loft(axis, stations, c = null, segments = 20, remap = null) {
    const alongX = axis === 'x'
    const rows = stations.map(([a, b, h, d, r, l = b, j = h]) => [a, b, h, d, r, l, j])
    const rings = []
    for (let i = 0; i < rows.length - 1; i++) {
      const s = rows[i][0],
        e = rows[i + 1][0],
        n = Math.max(2, Math.ceil((e - s) / 22))
      for (let k = 0; k < n; k++) rings.push(sample(rows, mix(s, e, k / n)))
    }
    rings.push(rows.at(-1))
    const g = new T.PlaneGeometry(1, 1, segments, rings.length - 1)
    const pos = g.attributes.position,
      uv = []
    rings.forEach(([a, b, h, d, r, l, j], k) => {
      for (let m = 0; m <= segments; m++) {
        const angle = (m * Math.PI * 2) / segments,
          f = 0.5 - 0.5 * Math.cos(angle),
          v = mix(b, h, f)
        const depth = d * (1 - (Math.sin(angle) * r) / focal)
        const [x, y] = alongX ? [a, v] : [v, a]
        const i = k * (segments + 1) + m
        pos.setXYZ(i, ...point(x, y, depth))
        const tex = mix(l, j, 0.012 + 0.976 * f)
        uv.push(alongX ? [a, tex] : [tex, a])
      }
    })
    g.computeVertexNormals()
    // Average the normals along the duplicate edge where the loft closes.
    const normal = g.attributes.normal,
      a = new T.Vector3(),
      b = new T.Vector3()
    for (let i = 0; i < pos.count; i += segments + 1) {
      a.fromBufferAttribute(normal, i)
        .add(b.fromBufferAttribute(normal, i + segments))
        .normalize()
      normal.setXYZ(i, a.x, a.y, a.z)
      normal.setXYZ(i + segments, a.x, a.y, a.z)
    }
    this.apply(g, c, (i, x, y) => (remap ? remap(x, y) : uv[i]))
    return (u, v, side = 1) => {
      const [_, a, b, d, r] = sample(rows, alongX ? u : v)
      const k = (2 * ((alongX ? v : u) - a)) / Math.max(b - a, 0.01) - 1
      return d * (1 - ((side * r) / focal) * Math.sqrt(Math.max(0, 1 - k * k)))
    }
  }
  egg(x, y, d, w, h, r, c, rot = 0, n = 16) {
    const s = d / focal
    const g = new T.SphereGeometry(1, n, Math.max(5, Math.round(n * 0.7)))
    g.scale(w * s, h * s, r * s)
      .rotateZ(rot)
      .rotateX(perch.pitch)
      .translate(...point(x, y, d))
    return this.apply(g, c)
  }
  hose(nodes, radii, c, n = 7) {
    const curve = new T.CatmullRomCurve3(nodes.map((p) => point(...p)))
    const count = Math.max(5, 3 * nodes.length)
    const geo = new T.TubeGeometry(curve, count, 1, n),
      p = geo.attributes.position
    const stops = curve.points.map((pt, i) => [i, (radii[i] * nodes[i][2]) / focal])
    const v = new T.Vector3()
    for (let k = 0; k <= count; k++) {
      const t = k / count,
        centre = curve.getPointAt(t)
      const r = sample(stops, curve.getUtoTmapping(t) * (nodes.length - 1))[1]
      for (let j = 0; j <= n; j++) {
        const i = k * (n + 1) + j
        v.fromBufferAttribute(p, i).lerp(centre, 1 - r)
        p.setXYZ(i, ...v)
      }
    }
    return this.apply(geo, c)
  }
  finish(anchor, animate) {
    const m = new T.Mesh(mergeGeometries(this.shapes), this.world.varnish)
    m.name = this.name
    if (anchor) {
      m.position.copy(point(...anchor))
      m.geometry.translate(...m.position.clone().negate())
    }
    this.world.rookery.add(m)
    if (animate) this.world.animate.push((t) => animate(m, t))
    this.shapes = []
    return m
  }
}
