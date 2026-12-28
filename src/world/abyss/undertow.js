import { Vector3, Vector4 } from 'three'
import { waterline } from '../cycle.js'

// Virtual images below the water are in the pool's local metre scale.
// Their axes come from the flying meshes, including during edge entry.
// The quiet coins at left stay behind when the fresh gold sinks out of sight.
const bottom = [
  [-0.96, -0.21, 0.27, 0.069, -0.34, 0.78, 0.52],
  [-0.62, -0.16, 0.39, 0.065, 0.12, 0.98, 0.16],
  [-0.43, -0.28, 0.16, 0.068, 0.32, 0.88, 0.35],
  [-0.51, -0.35, 0.64, 0.066, -0.4, 0.84, 0.29],
]
export function undertow() {
  const centres = bottom.map(([x, y, z, r]) => new Vector4(x, y, z, r))
  const axes = bottom.map(([, , , , x, y, z]) => new Vector3(x, y, z).normalize())
  const stamps = axes.map((axis) => new Vector3(0, 0, 1).cross(axis).normalize())
  for (let i = 0; i < 3; i++) {
    centres.push(new Vector4(0, 0, 0, 0))
    axes.push(new Vector3(0, 1, 0))
    stamps.push(new Vector3(1, 0, 0))
  }
  function track(k, x, y, z, rotation) {
    const slot = bottom.length + k
    centres[slot].set(x, y - waterline, z, 0.067)
    axes[slot].set(0, 1, 0).applyEuler(rotation)
    stamps[slot].set(1, 0, 0).applyEuler(rotation)
  }
  function clear() {
    for (let i = bottom.length; i < centres.length; i++) centres[i].w = 0
  }
  return { centres, axes, stamps, track, clear }
}

// Intersect a refracted ray with the two flat caps and the narrow edge
// of each coin. The opaque water still hides the backs of falling bodies.
export const drownedGold = `
uniform vec4 ducats[7];
uniform vec3 normalsBelow[7];
uniform vec3 stampBelow[7];
vec3 submerged(vec3 p,vec3 ray,vec3 water,float brush){
  if(p.x>.32 || ray.y>=-.01) return water;
  float best=1.2;
  vec3 result=water;
  for(int i=0;i<7;i++){
    vec4 d=ducats[i];
    if(d.w<=0. || d.y>.16 || d.y<-.66)continue;
    vec3 q=p-d.xyz;
    if(length(cross(ray,q))>d.w+.009)continue;
    vec3 axis=normalsBelow[i];
    float h=dot(q,axis),v=dot(ray,axis);
    vec3 a=q-h*axis,b=ray-v*axis;
    float k=dot(b,b),m=dot(a,b);
    float det=m*m-k*(dot(a,a)-d.w*d.w);
    if(det<0.)continue;
    float cap=abs(v)<.0001?-1.:(-h-sign(v)*.012)/v;
    float edge=(-m-sqrt(det))/max(.00001,k);
    float t=max(cap,edge);
    if(t<0.||t>=best||abs(h+t*v)>.0121)continue;
    vec3 radial=(a+b*t)/d.w;
    float r=length(radial);
    if(r>1.001)continue;
    best=t;
    vec3 n=edge>cap?radial:-sign(v)*axis;
    float rim=smoothstep(.64,.77,r)*(1.-smoothstep(.84,.95,r));
    float glint=pow(max(0.,dot(reflect(ray,n),normalize(vec3(.52,.77,-.32)))),12.);
    vec3 stamp=stampBelow[i];
    vec2 die=vec2(dot(radial,stamp),dot(radial,cross(axis,stamp)));
    float arms=abs(abs(die.x)-abs(die.y));
    float imprint=(1.-smoothstep(.05,.123,arms))*(1.-smoothstep(.56,.66,r));
    float stud=max(0.,cos(16.*atan(die.y,die.x+.00001)));
    imprint+=stud*stud*(1.-smoothstep(.012,.065,abs(r-.642)));
    float touch=clamp(.46+dot(radial,normalize(vec3(.7,.14,-.47)))+.67*brush,0.,1.);
    float light=.17+.39*abs(n.y)+.84*glint+.18*brush+.37*imprint;
    vec3 gold=vec3(.71,.50,.214)*light+vec3(.99,.826,.47)*rim*(.16+1.37*touch*touch);
    float veil=exp(-3.9*t)*(1.-smoothstep(.31,.57,-d.y));
    result=mix(water,gold,veil*(i<4?.48:.79));
  }
  return result;
}
`
