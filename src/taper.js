import * as T from 'three'

// Curved strokes make up the quills, hairs and pen lines. Reuse a ring's
// azimuths and the grid connectivity, but give every stroke its own index
// buffer so sculpture edits cannot change the next stroke.
const templates = new Map()
function template(rows, sides) {
  const key = rows + '/' + sides
  if (templates.has(key)) return templates.get(key)
  const stride = sides + 1
  const count = stride * (rows + 1)
  const triangles = new (count >= 65536 ? Uint32Array : Uint16Array)(6 * rows * sides)
  const cos = [],
    sin = []
  for (let j = 0; j < stride; j++) {
    const angle = (j / sides) * Math.PI * 2
    cos.push(-Math.cos(angle))
    sin.push(Math.sin(angle))
  }
  let k = 0
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * stride + j,
        b = a + stride
      triangles[k++] = a
      triangles[k++] = b
      triangles[k++] = a + 1
      triangles[k++] = b
      triangles[k++] = b + 1
      triangles[k++] = a + 1
    }
  }
  const value = { cos, sin, triangles, count }
  templates.set(key, value)
  return value
}

// Same Frenet frame, vertex order and float rounding as a unit TubeGeometry
// followed by the radial lerp. Write directly to packed attributes, without
// allocating unused UVs or a second pass over the entire mesh.
export function taper(path, rows, sides, radius) {
  const { cos, sin, triangles, count } = template(rows, sides)
  const positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3)
  const frame = path.computeFrenetFrames(rows, false)
  const centre = new T.Vector3(),
    normal = new T.Vector3(),
    point = new T.Vector3()
  let offset = 0
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    path.getPointAt(t, centre)
    const radial = frame.normals[row],
      across = frame.binormals[row]
    const contraction = 1 - radius(t)
    for (let j = 0; j <= sides; j++) {
      normal.copy(radial).multiplyScalar(cos[j]).addScaledVector(across, sin[j]).normalize()
      normal.toArray(normals, offset)
      point.copy(centre).add(normal).toArray(positions, offset)
      point.fromArray(positions, offset).lerp(centre, contraction).toArray(positions, offset)
      offset += 3
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.type = 'TubeGeometry'
  geometry.parameters = { path, tubularSegments: rows, radialSegments: sides, radius: 1, closed: false }
  Object.assign(geometry, frame)
  geometry.setIndex(new T.BufferAttribute(triangles.slice(), 1))
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  return geometry
}
