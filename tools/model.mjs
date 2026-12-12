import * as T from 'three'

// All dimensions in metres. Rotations and decal planes use the same local frame.
export const vertices = [],
  normals = [],
  indices = [],
  paints = [],
  decals = []
export const PI = Math.PI,
  R = PI / 2,
  V = T.Vector3
let seed = 710,
  frame = new T.Matrix4()
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export function group(x, y, z, ry, rx, rz, fn) {
  const old = frame
  frame = old
    .clone()
    .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
  fn()
  frame = old
}
export function label(kind, x, y, z, w, h, ry = 0, rx = 0, rz = 0) {
  group(x, y, z, ry, rx, rz, () =>
    decals.push({ kind, w, h, matrix: frame.elements.map((n) => +n.toFixed(6)) }),
  )
}
export function part(g, x, y, z, color, style = 0) {
  g.translate(x, y, z).applyMatrix4(frame)
  const offset = vertices.length / 3,
    { position: p, normal: n } = g.attributes
  const rgb = parseInt(color, 16)
  for (let i = 0; i < p.count; i++) {
    vertices.push(p.getX(i), p.getY(i), p.getZ(i))
    normals.push(n.getX(i), n.getY(i), n.getZ(i))
    paints.push(rgb >> 16, (rgb >> 8) & 255, rgb & 255, style)
  }
  for (const i of g.index.array) indices.push(i + offset)
}

// Rounded solids with extra samples across flat surfaces for soft shadow detail.
export function box(x, y, z, w, h, d, color, r = 0, style = 0, step = 0.049) {
  const extent = [w, h, d]
  r = Math.min(r, 0.49 * Math.min(w, h, d))
  const cuts = extent.map((v) => Math.ceil(v / step) + (r ? 2 : 0))
  const g = new T.BoxGeometry(w, h, d, ...cuts)
  if (r) {
    const { position: p, normal: n } = g.attributes
    const core = new V(w / 2 - r, h / 2 - r, d / 2 - r),
      neg = core.clone().negate()
    const a = new V(),
      b = new V(),
      m = new V()
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i)
      for (let j = 0; j < 3; j++) {
        const pos = Math.round((a.getComponent(j) / extent[j] + 0.5) * cuts[j])
        if (pos > 0 && pos < cuts[j])
          a.setComponent(j, ((pos - 1) / (cuts[j] - 2) - 0.5) * (extent[j] - 2 * r))
      }
      b.copy(a).clamp(neg, core)
      m.subVectors(a, b).normalize()
      b.addScaledVector(m, r)
      p.setXYZ(i, b.x, b.y, b.z)
      n.setXYZ(i, m.x, m.y, m.z)
    }
  }
  part(g, x, y, z, color, style)
}
export function ball(x, y, z, w, h, d, color, style = 0, detail = 16) {
  part(new T.SphereGeometry(1, detail, detail / 2).scale(w, h, d), x, y, z, color, style)
}
export function cyl(x, y, z, r, h, color, axis = 'y', style = 1, rt = r, sides = 16) {
  const g = new T.CylinderGeometry(rt, r, h, sides, Math.ceil(h / 0.055))
  if (axis === 'x') g.rotateZ(-R)
  if (axis === 'z') g.rotateX(R)
  part(g, x, y, z, color, style)
}
export function tube(path, r, color, style = 1, steps = 24, sides = 8) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new V(...p)))
  const g = new T.TubeGeometry(curve, steps, 1, sides)
  const p = g.attributes.position
  for (let i = 0; i <= steps; i++) {
    const c = curve.getPointAt(i / steps),
      rad = typeof r === 'number' ? r : r(i / steps)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j,
        pt = new V().fromBufferAttribute(p, k).sub(c).multiplyScalar(rad).add(c)
      p.setXYZ(k, pt.x, pt.y, pt.z)
    }
  }
  part(g, 0, 0, 0, color, style)
}
export function panel(nx, ny, fn, color, style = 3) {
  const g = new T.PlaneGeometry(1, 1, nx, ny)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) g.attributes.position.setXYZ(j * (nx + 1) + i, ...fn(i / nx, j / ny))
  g.computeVertexNormals()
  part(g, 0, 0, 0, color, style)
}
