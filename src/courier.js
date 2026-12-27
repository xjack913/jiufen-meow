import * as T from 'three'
import { Parts, clay, enamel, put } from './art-mesh.js'

// Interpolate the animated tail joints with a single tapered coat, so bends have no seams.
function plume(cat) {
  const segments = 32,
    sides = 12
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3)
  const normal = position.clone(),
    colors = [],
    triangles = []
  const tint = new T.Color()
  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    for (let j = 0; j < sides; j++) {
      const k = i * sides + j,
        next = i * sides + ((j + 1) % sides)
      if (i > 0) triangles.push(k - sides, next - sides, k, k, next - sides, next)
      const band = Math.cos(24 * u + 0.24 * Math.sin((j * Math.PI) / 3))
      tint.set(u > 0.835 ? 0xffe3b2 : band < -0.33 ? 0x993910 : 0xe89140)
      colors.push(...tint.toArray())
    }
  }
  geo.setAttribute('position', position)
  geo.setAttribute('normal', normal)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(triangles)
  const mesh = put(cat.rig, new T.Mesh(geo, clay))
  mesh.frustumCulled = false
  for (const joint of cat.tail) joint.children[0].visible = false
  const curve = new T.CatmullRomCurve3(Array.from({ length: 4 }, () => new T.Vector3()))
  const rotation = new T.Quaternion(),
    point = new T.Vector3(),
    along = new T.Vector3(),
    right = new T.Vector3(),
    out = new T.Vector3()
  return () => {
    rotation.identity()
    curve.points[0].copy(cat.tail[0].position)
    cat.tail.forEach((joint, i) => {
      rotation.multiply(joint.quaternion)
      curve.points[i + 1]
        .set(0, i === 2 ? 0.153 : 0.11, 0)
        .applyQuaternion(rotation)
        .add(curve.points[i])
    })
    for (let i = 0; i <= segments; i++) {
      const u = i / segments,
        cap = Math.max(0, (u - 0.88) / 0.12)
      const radius = (0.047 - 0.009 * u) * Math.sqrt(1 - cap * cap)
      curve.getPoint(u, point)
      curve.getTangent(u, along)
      right.set(1, 0, 0).cross(along).normalize()
      out.crossVectors(along, right)
      for (let j = 0; j < sides; j++) {
        const a = (j * Math.PI * 2) / sides,
          x = Math.cos(a),
          y = Math.sin(a)
        const dx = right.x * x + out.x * y,
          dy = right.y * x + out.y * y,
          dz = right.z * x + out.z * y
        position.setXYZ(i * sides + j, point.x + radius * dx, point.y + radius * dy, point.z + radius * dz)
        const w = Math.sqrt(1 - cap * cap)
        normal.setXYZ(i * sides + j, w * dx + along.x * cap, w * dy + along.y * cap, w * dz + along.z * cap)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}

export function dressCourier(cat, bag) {
  const thread = 0xffca83,
    leather = 0x6a2518,
    scarlet = 0xb21e17,
    brass = 0xffad39
  const trim = new Parts(),
    ruff = new Parts(),
    bell = new Parts()
  // Harness, side pockets and the brass feet of the mail bag.
  for (const s of [-1, 1]) {
    trim.line(leather, 0.011, [
      [s * 0.1, 0.34, 0.113],
      [s * 0.15, 0.23, 0.148],
      [s * 0.13, 0.115, 0.153],
      [s * 0.085, 0.039, 0.15],
    ])
    trim.box(0x972e1c, s * 0.157, 0.249, 0.04, 0.038, 0.106, 0.132, 0.012)
    trim.box(0xcb4729, s * 0.16, 0.285, 0.04, 0.044, 0.046, 0.14, 0.008)
    trim.ball(brass, s * 0.182, 0.278, 0.04, 0.004, 0.008, 0.008, 8)
    trim.box(leather, s * 0.108, 0.332, 0.036, 0.024, 0.068, 0.204, 0.007)
    for (const dx of [-0.016, 0.016]) {
      trim.box(brass, s * 0.108 + dx, 0.254, -0.074, 0.005, 0.035, 0.005)
    }
    for (const y of [0.238, 0.271]) trim.box(brass, s * 0.108, y, -0.074, 0.036, 0.005, 0.005)
    trim.box(leather, s * 0.109, 0.254, -0.071, 0.023, 0.028, 0.005)
    trim.ball(brass, s * 0.109, 0.228, -0.068, 0.005, 0.005, 0.004, 8)
    for (let i = 0; i < 6; i++) trim.box(thread, s * (0.01 + i * 0.014), 0.305, -0.06, 0.008, 0.0025, 0.004)
    for (let i = 0; i < 4; i++) trim.box(thread, s * 0.147, 0.215 + i * 0.016, -0.044, 0.002, 0.008, 0.004)
    // Wind-swept cheek and chest tufts.
    for (let k = 0; k < 3; k++) {
      ruff.branch(
        k === 1 ? 0xffd09a : 0xffedcd,
        [s * 0.092, 0.16 - k * 0.022, 0.248],
        [s * (0.156 - k * 0.014), 0.127 - k * 0.024, 0.239],
        0.027,
        0.001,
        10,
      )
    }
  }
  trim.box(0xf1b67d, 0, 0.305, 0.148, 0.16, 0.084, 0.01, 0.004, [0.1, 0, 0])
  trim.box(0xffebca, 0, 0.325, 0.151, 0.146, 0.069, 0.006)
  trim.ball(0xac1b13, 0, 0.255, -0.057, 0.016, 0.016, 0.005, 12)
  trim.ball(brass, 0, 0.255, -0.062, 0.009, 0.008, 0.002, 10)
  for (const a of [-1.15, -0.36, 0.36, 1.15])
    trim.ball(0x812018, 0.006 * Math.sin(a), 0.255 + 0.006 * Math.cos(a), -0.064, 0.0016, 0.002, 0.001, 6)
  trim.line(leather, 0.009, [
    [-0.053, 0.356, 0.038],
    [-0.036, 0.378, 0.038],
    [0.036, 0.378, 0.038],
    [0.053, 0.356, 0.038],
  ])
  trim.finish(bag, enamel)
  ruff.finish(cat.rig, clay)
  // Folded kerchief under the chin and a split tail streaming back over one shoulder.
  const scarf = new Parts()
  scarf.hoop(scarlet, 0, 0.169, 0.235, 0.139, 0.024, [Math.PI / 2, 0.13, 0], 32)
  scarf.hoop(0xf54422, 0, 0.151, 0.236, 0.137, 0.012, [Math.PI / 2, -0.09, 0], 32)
  scarf.ball(0xc32817, -0.143, 0.165, 0.211, 0.043, 0.039, 0.039)
  scarf.finish(cat.rig, clay)
  const knot = put(cat.rig, new T.Group(), -0.145, 0.164, 0.208)
  const ends = new Parts()
  for (const s of [-1, 1]) {
    const ribbon = new T.PlaneGeometry(0.058, 0.27, 3, 14)
    const pos = ribbon.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        t = 0.5 - pos.getY(i) / 0.27
      pos.setXYZ(
        i,
        -0.078 * Math.sin(t * 2) + x * 0.3 - 0.035 * t,
        x - 0.058 * t + 0.022 * Math.sin(t * 8) + s * 0.05 * t,
        -0.266 * t + Math.abs(x) * 0.64 * t,
      )
    }
    ribbon.computeVertexNormals()
    ends.add(ribbon, (x, y, z) => (z < -0.222 && z > -0.235 ? 0xffb16c : s > 0 ? 0xce2218 : 0x8a130e))
  }
  const satin = clay.clone()
  satin.side = T.DoubleSide
  ends.finish(knot, satin)
  bell.hoop(0x903218, 0, 0.128, 0.366, 0.018, 0.004)
  bell.ball(0xffb72f, 0, 0.101, 0.369, 0.033, 0.034, 0.032, 20)
  bell.hoop(0xdf8225, 0, 0.103, 0.37, 0.033, 0.003, [Math.PI / 2, 0, 0])
  bell.ball(0x603111, 0, 0.091, 0.399, 0.005, 0.005, 0.002, 10)
  bell.line(0x603111, 0.0017, [
    [0, 0.091, 0.399],
    [0, 0.082, 0.396],
    [0, 0.072, 0.386],
  ])
  bell.finish(cat.rig, enamel)
  const tail = plume(cat)
  return (t, stride, speed, air) => {
    knot.rotation.x = 0.23 * Math.sin(t * 6 + speed * 3) + 0.45 * speed - 0.38 + air * 0.28
    knot.rotation.y = 0.16 * Math.sin(5 * t) + 0.22
    bag.position.y = 0.01 * speed * Math.sin(stride * 2 - 0.8) + air * 0.016
    bag.rotation.z = 0.046 * speed * Math.cos(stride)
    tail()
  }
}
