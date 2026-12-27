import * as T from 'three'
import { Parts, clay, contact, put } from './art-mesh.js'

// Small landing areas beside the stairs. Distances stay within a level tread.
const landings = [
  [1.35, 1.55, 0.72, 0, 1],
  [11.39, -1.15, 0.53, 1, -1],
  [17.56, 1.17, 0.29, 2, 1],
  [25.51, -1.25, 0.46, 3, 1],
  [27.56, 1.24, 0.61, 4, -1],
  [33.21, -1.19, 0.31, 2, 1],
  [39.08, 1.16, 0.24, 0, -1],
  [44.95, -1.16, 0.37, 4, 1],
  [58.08, 1.16, 0.49, 1, -1],
  [65.19, -1.14, 0.22, 4, 1],
  [73.63, 1.21, 0.32, 0, -1],
]
const coats = [0x425779, 0x566044, 0x57364f, 0x334e59, 0x866243]
const scarves = [0xabc5d6, 0xc2a97d, 0xe6aea1, 0x719c90, 0x847483]
const canopies = [0x273354, 0x34493e, 0x63364b, 0x2f4454, 0x593b35]

function umbrella(b, hue) {
  const x = 0.12,
    z = 0.079
  const n = 10
  const fabric = new T.SphereGeometry(1, 30, 6, 0, Math.PI * 2, 0, Math.PI * 0.45)
  const p = fabric.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      w = p.getZ(i)
    const fold = Math.cos(n * Math.atan2(w, u))
    p.setXYZ(i, u * 0.476, 0.285 * v + 0.024 * (1 - v) * fold, w * 0.476)
  }
  fabric.computeVertexNormals()
  const underside = fabric.clone()
  b.add(fabric, hue, x, 1.784, z)
  const index = underside.index.array
  for (let i = 0; i < index.length; i += 3) [index[i], index[i + 2]] = [index[i + 2], index[i]]
  underside.computeVertexNormals()
  b.add(underside, 0x38333c, x, 1.781, z)
  b.cyl(0x363639, x, 1.62, z, 0.009, 0.009, 0.949, 7)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / n
    b.branch(
      0x736969,
      [x, 1.875, z],
      [x + 0.395 * Math.cos(a), 1.895, z + 0.395 * Math.sin(a)],
      0.003,
      0.002,
      5,
    )
  }
  b.cyl(0x131921, x, 1.18, z, 0.019, 0.019, 0.18, 7)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / n,
      c = Math.cos(a),
      s = Math.sin(a)
    b.line(
      0x827875,
      0.003,
      [
        [x, 2.071, z],
        [x + 0.29 * c, 1.997, z + 0.29 * s],
        [x + 0.471 * c, 1.806, z + 0.471 * s],
      ],
      5,
    )
    b.ball(0x999383, x + 0.471 * c, 1.806, z + 0.471 * s, 0.009, 0.012, 0.009, 5)
  }
}

function figure(kind) {
  const coat = coats[kind],
    scarf = scarves[kind],
    skin = kind % 2 ? 0xb57a61 : 0xc49374
  const b = new Parts(),
    leg = new Parts(),
    head = new Parts()
  const long = kind % 2 === 0,
    parasol = kind === 0 || kind === 2 || kind === 3
  const hair = kind === 4 ? 0x463730 : 0x201c22
  // Coat hem, shoulders, pockets, sleeve seams and wool scarf.
  b.ball(coat, 0, 1.25, 0, 0.218, 0.141, 0.119, 12)
  b.cyl(coat, 0, 1.027, 0, 0.171, 0.202, 0.53, 14).scale(1, 1, 0.69)
  b.cyl(coat, 0, 0.802, 0, 0.19, 0.223, long ? 0.31 : 0.136, 14).scale(1, 1, 0.74)
  b.box(0x20242a, 0, 1.004, 0.139, 0.008, 0.484, 0.009)
  for (let i = 0; i < 5; i++)
    b.ball(0x8e785d, 0.014, 1.195 - 0.079 * i, 0.009 + 0.136, 0.008, 0.008, 0.006, 6)
  for (const s of [-1, 1]) {
    const hand = s === 1 && parasol ? [0.12, 1.202, 0.091] : [s * 0.211, 0.826, 0.09]
    const elbow = [s * 0.235, 1.01, 0.014]
    b.branch(coat, [s * 0.158, 1.28, 0], elbow, 0.079, 0.066, 10)
    b.ball(coat, ...elbow, 0.068, 0.073, 0.063, 8)
    b.branch(coat, elbow, hand, 0.068, 0.044, 10)
    b.ball(skin, ...hand, 0.038, 0.053, 0.032, 8)
    if (s === -1 && !parasol) {
      b.line(0x8c7351, 0.008, [
        [-0.25, 0.712, 0.082],
        [-0.211, 0.821, 0.09],
        [-0.17, 0.712, 0.1],
      ])
      b.box(0xb99a72, -0.222, 0.594, 0.104, 0.134, 0.258, 0.208, 0.008)
      b.box(0x87573d, -0.222, 0.55, 0.106, 0.137, 0.031, 0.213)
    }
    b.branch(0x28272b, [s * 0.072, 0.91, 0.133], [s * 0.151, 0.991, 0.091], 0.008)
  }
  b.cyl(skin, 0, 1.394, 0, 0.068, 0.074, 0.14)
  b.cyl(scarf, 0, 1.355, 0, 0.116, 0.143, 0.115)
  b.box(scarf, -0.082, 1.206, 0.117, 0.087, 0.324, 0.038, 0.015, [0.13, 0.07, -0.11])
  if (parasol) umbrella(b, canopies[kind])
  else {
    b.ball(coat, 0, 1.4, -0.054, 0.147, 0.149, 0.139, 12)
    b.box(0x392e27, 0, 1.085, -0.161, 0.31, 0.389, 0.128, 0.032)
    b.box(0x654e38, 0, 1.14, -0.222, 0.31, 0.19, 0.051, 0.021)
    for (const side of [-1, 1])
      b.line(0x342825, 0.018, [
        [side * 0.1, 1, -0.18],
        [side * 0.14, 1.344, -0.02],
        [side * 0.135, 1.207, 0.115],
        [side * 0.182, 0.97, 0.038],
      ])
  }
  // Head geometry is local to the neck, so people can watch the cat pass.
  head.ball(skin, 0, 0.121, 0.017, 0.098, 0.131, 0.108, 14)
  head.ball(hair, 0, 0.172, -0.018, 0.113, 0.123, 0.119, 12)
  head.ball(hair, -0.034, 0.212, 0.059, 0.082, 0.046, 0.057, 9, [0.1, -0.09, 0.3])
  head.ball(skin, 0, 0.112, 0.122, 0.013, 0.019, 0.012, 7)
  head.ball(0x75433b, 0, 0.077, 0.116, 0.019, 0.003, 0.003, 5)
  for (const s of [-1, 1]) {
    head.ball(0x332521, s * 0.038, 0.137, 0.116, 0.011, 0.005, 0.004, 6)
    head.ball(skin, s * 0.094, 0.119, 0.003, 0.015, 0.027, 0.019, 8)
  }
  if (long) head.ball(hair, 0, 0.096, -0.091, 0.111, 0.145, 0.066, 10)
  if (!parasol) {
    head.ball(coat, 0, 0.173, -0.054, 0.136, 0.166, 0.144, 14)
    head.ball(coat, 0, 0.259, 0.029, 0.125, 0.065, 0.104, 12)
  }
  leg.branch(0x21222b, [0, 0, 0], [0, -0.4, 0.019], 0.087, 0.064, 9)
  leg.branch(0x252530, [0, -0.386, 0.019], [0, -0.753, -0.009], 0.066, 0.046, 9)
  leg.cyl(0x352b29, 0, -0.705, 0, 0.061, 0.059, 0.176, 9)
  leg.ball(0x302729, 0, -0.785, 0.034, 0.064, 0.052, 0.119, 9)
  leg.ball(0x807569, 0, -0.819, 0.037, 0.063, 0.02, 0.119, 8)
  return { body: b.geo(), face: head.geo(), leg: leg.geo() }
}

export function makeNeighbors(scene, pos, angle) {
  const root = put(scene, new T.Group())
  const designs = coats.map((_, i) => figure(i))
  const people = landings.map(([d, x, range, style, dir], i) => {
    const design = designs[style]
    const pivot = put(root, new T.Group())
    pivot.scale.setScalar([0.98, 1.035, 0.924, 1, 0.951][style])
    const body = put(pivot, new T.Mesh(design.body, clay))
    const face = put(body, new T.Mesh(design.face, clay), 0, 1.39, 0)
    const feet = [-1, 1].map((s) => put(pivot, new T.Mesh(design.leg, clay), s * 0.085, 0.836, 0))
    contact(pivot, 0, 0.009, 0, 0.63, 0.55)
    return { d, x, range, dir, pivot, body, face, feet, t: i * 3.32 }
  })
  return {
    root,
    update(distance, dt, paused, reduced, portraitShot) {
      for (const p of people) {
        const { d, x, range, pivot, body, feet, face, dir } = p
        // Keep the close-up silhouette clear in the title and signed receipts.
        const gap = Math.abs(distance - d)
        pivot.visible = gap < 18 && (!portraitShot || gap > 3.4)
        if (!pivot.visible) continue
        if (!paused && !reduced) p.t += dt
        const u = p.t * 0.59,
          motion = Math.sin(u),
          walking = Math.abs(Math.cos(u)) * range
        const at = d + motion * range
        pivot.position.set(...pos(at, x, 0.012))
        const direction = Math.tanh(3 * Math.cos(u))
        const yaw = -Math.sign(x) * Math.acos(direction * 0.955)
        pivot.rotation.y = angle(at) + yaw
        const gait = motion * range * 9.9
        for (const [i, foot] of feet.entries()) {
          const step = gait + i * Math.PI
          foot.rotation.x = 0.31 * Math.sin(step) * walking
          foot.position.y = 0.836 + 0.037 * Math.max(0, Math.cos(step)) * walking
        }
        body.position.y = 0.011 * walking * Math.abs(Math.sin(gait)) + 0.003 * Math.sin(p.t * 2)
        body.rotation.z = 0.018 * walking * Math.cos(gait)
        const toward = Math.atan2(-x, distance - at)
        const look = Math.atan2(Math.sin(toward - yaw), Math.cos(toward - yaw))
        const interest = Math.max(0, 1 - Math.abs(distance - at) / 4)
        face.rotation.y = Math.max(-0.81, Math.min(0.81, look)) * interest + 0.08 * Math.sin(p.t) * dir
        face.rotation.x = 0.075 + 0.49 * interest
      }
    },
  }
}
