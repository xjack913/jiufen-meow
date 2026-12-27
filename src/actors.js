import { dressCourier } from './courier.js'
import { makeNeighbors } from './neighbors.js'
import { buildCatModel } from './clay.js'
import { Parts, put, enamel, clay, contact } from './art-mesh.js'
let animateCourier,
  neighbors,
  hero,
  friend,
  mail,
  tokenSet = {},
  glints,
  spangles = [],
  halo,
  spot,
  beam,
  lit,
  flag,
  trailRoot
const placed = (p, x = 0, y = 0, z = 0) => put(p, new T.Group(), x, y, z)
const unlit = (c, v = 1) => new T.MeshBasicMaterial({ color: rgb(c).multiplyScalar(v) })
const basic = (p, g, m, ...xyz) => put(p, new T.Mesh(g, m), ...xyz)
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  let ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.27, '#ffffff7c')
  g.addColorStop(0.64, '#ffffff1d')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(c)
}
function gleam(p, x, y, z, color, size, opacity = 0.55, floor = false) {
  let props = {
    map: halo,
    color,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }
  let m = floor
    ? basic(p, plane, new T.MeshBasicMaterial(props), x, y, z)
    : put(p, new T.Sprite(new T.SpriteMaterial(props)), x, y, z)
  m.scale.set(size, size, 1)
  if (floor) {
    m.rotation.x = -pi / 2
    m.scale.y *= 0.74
  }
  return m
}
function setupActors() {
  halo = glowTexture()
  scene.add(new T.HemisphereLight(0xfff0de, 0xde9f77, 1.18))
  let rim = put(scene, new T.DirectionalLight(0xffbd81, 2.13), -5, 4, 6)
  lit = put(scene, new T.DirectionalLight(0xffe8d1, 1.69), 3, 4, -3)
  spot = put(scene, new T.PointLight(0xffcf94, 1.09, 3.9))
  hero = buildCatModel({
    index: 0,
    size: 1.17,
    chubby: 1.079,
    coatKey: 'orange',
    coat: { eye: '#aa732a', body: '#ec9645', stripe: '#bd5a2a', muzzle: '#FFE6C9' },
  })
  friend = buildCatModel({
    index: 1,
    size: 0.98,
    chubby: 1.02,
    coatKey: 'snow',
    coat: { body: '#f2eee7', ear: '#cac8d4', muzzle: '#fff6da', tailTip: '#afabb4' },
  })
  for (let m of [hero, friend]) {
    scene.add(m.root)
    let band = new Parts()
    band.hoop(m === hero ? 0xad2520 : 0x2a989f, 0, 0.173, 0.223, 0.129, 0.021, [pi * 0.5, 0, 0], 24)
    band.ball(0xe9aa44, 0, 0.104, 0.311, 0.029, 0.032, 0.028, 14)
    band.finish(m.rig, enamel)
  }
  friend.root.visible = false
  let b = new Parts()
  b.box(0x632719, 0, 0.257, 0.054, 0.296, 0.178, 0.163, 0.023)
  b.box(0xb83926, 0, 0.262, 0.047, 0.304, 0.158, 0.172, 0.019)
  b.box(0xcf4c27, 0, 0.32, 0.038, 0.323, 0.076, 0.193, 0.018)
  b.box(0xffe4b0, 0, 0.261, -0.046, 0.119, 0.072, 0.009, 0.005)
  b.line(0x8c431f, 0.003, [
    [-0.057, 0.295, -0.052],
    [0, 0.254, -0.052],
    [0.057, 0.295, -0.052],
  ])
  for (let s of [-1, 1]) {
    b.box(0x462627, s * 0.109, 0.269, -0.056, 0.024, 0.14, 0.017, 0.005)
    b.box(0xffbd62, s * 0.109, 0.253, -0.066, 0.036, 0.031, 0.009, 0.003)
    b.box(0x522824, s * 0.108, 0.356, 0.035, 0.023, 0.011, 0.156, 0.005)
  }
  mail = b.finish(hero.rig, enamel)
  animateCourier = dressCourier(hero, mail)
  neighbors = makeNeighbors(scene, pos, angle)
  initSpray()
  trailRoot = placed(scene)
  // Tokens are shared meshes. Their halos sit above the wet tread.
  for (let type of ['fish', 'film', 'crate', 'rail', 'parcel']) {
    let h = new T.Group(),
      a = new Parts()
    if (type === 'fish') {
      let shape = new T.Shape()
      shape.moveTo(-0.091, 0.002)
      shape.bezierCurveTo(-0.013, 0.125, 0.095, 0.068, 0.145, 0.002)
      shape.bezierCurveTo(0.085, -0.077, -0.028, -0.104, -0.091, 0.002)
      shape.lineTo(-0.16, -0.061)
      shape.lineTo(-0.16, 0.062)
      shape.lineTo(-0.091, 0.002)
      let g = new T.ExtrudeGeometry(shape, {
        depth: 0.033,
        bevelThickness: 0.008,
        bevelSize: 0.007,
        bevelSegments: 2,
      })
      basic(h, g, unlit(0xffb21e, 1.85), 0, 0, -0.017)
      for (let s of [-1, 1]) a.ball(0x54331f, 0.067, 0.01, s * 0.027, 0.015, 0.015, 0.007)
      a.finish(h, enamel)
      gleam(h, 0, 0, 0, 0xff930e, 0.64, 0.62)
    } else if (type === 'film') {
      let m = unlit(0x48fff0, 1.95)
      basic(h, cube, unlit(0x103749), 0, 0, 0).scale.set(0.41, 0.321, 0.06)
      for (let z of [-1, 1]) {
        for (let y of [-1, 1]) {
          basic(h, cube, m, 0, y * 0.143, z * 0.033).scale.set(0.41, 0.028, 0.011)
          for (let j = -2; j <= 2; j++)
            basic(h, cube, m, j * 0.082, y * 0.113, z * 0.033).scale.set(0.027, 0.027, 0.01)
        }
        basic(h, sphere, m, 0, -0.027, z * 0.037).scale.set(0.103, 0.083, 0.013)
        for (let n of [-1, 1])
          for (let t of [0, 1])
            basic(h, sphere, m, n * (t ? 0.066 : 0.026), t ? 0.014 : 0.05, z * 0.037).scale.set(
              0.033,
              0.041,
              0.015,
            )
      }
      gleam(h, 0, 0, 0, 0x25ffee, 1.11, 0.83)
      basic(h, new T.TorusGeometry(0.318, 0.007, 6, 48), m)
    } else if (type === 'crate') {
      a.box(0x78391d, 0, 0.238, 0, 0.534, 0.472, 0.48, 0.016)
      for (let i = 0; i < 4; i++)
        a.box(i % 2 ? 0xbc6835 : 0x96512d, 0, 0.081 + i * 0.109, 0, 0.535, 0.098, 0.493, 0.008)
      for (let s of [-1, 1]) {
        a.box(0xdf9e56, s * 0.233, 0.242, 0, 0.064, 0.495, 0.527, 0.006)
        a.box(0xe6a458, 0, 0.238, s * 0.262, 0.546, 0.058, 0.023, 0.006, [0, 0, 0.64])
        a.box(0xffdda4, 0, 0.445, s * 0.264, 0.267, 0.064, 0.023, 0.004)
        for (let j = -1; j <= 1; j++)
          a.box(0xdf2e19, j * 0.078, 0.446, s * 0.278, 0.038, 0.067, 0.012, 0, [0, 0, -0.41])
      }
      a.finish(h, clay)
    } else if (type === 'rail') {
      for (let s of [-1, 1]) {
        a.box(0x6d3822, s * 0.78, 0.176, 0, 0.081, 0.352, 0.133, 0.012)
        a.box(0x492417, s * 0.78, 0.046, 0, 0.21, 0.086, 0.251, 0.012)
      }
      a.box(0x581f13, 0, 0.283, 0, 2.12, 0.187, 0.106, 0.012)
      a.box(0xea4723, 0, 0.29, 0, 2.094, 0.144, 0.128, 0.006)
      for (let i = -6; i <= 6; i++)
        a.box(0xffeeae, i * 0.154, 0.288, 0, 0.073, 0.139, 0.144, 0, [0, 0, -0.47])
      a.finish(h, enamel)
      for (let i of [-0.803, 0.803]) {
        basic(h, sphere, unlit(0xff5413, 3.2), i, 0.434, 0).scale.setScalar(0.116)
        gleam(h, i, 0.438, 0, 0xff560f, 0.462)
      }
    } else {
      a.box(0x195851, 0, 0.371, 0, 0.46, 0.69, 0.401, 0.041)
      a.box(0xaa3521, 0, 0.768, 0, 0.503, 0.181, 0.456, 0.057)
      a.box(0x172321, 0, 0.611, 0.215, 0.314, 0.07, 0.029)
      a.box(0xf7cf83, 0, 0.386, 0.221, 0.251, 0.151, 0.018)
      a.line(0x61251d, 0.008, [
        [-0.121, 0.452, 0.234],
        [0, 0.361, 0.234],
        [0.121, 0.452, 0.234],
      ])
      a.finish(h, enamel)
      gleam(h, 0, 1.193, 0, 0xffb64b, 1)
      basic(h, new T.OctahedronGeometry(0.139), unlit(0xffbe4d, 3.4), 0, 1.234, 0)
    }
    if (type === 'fish' || type === 'film') {
      gleam(h, 0, -0.364, 0, type === 'film' ? 0x32fff0 : 0xff9900, 0.661, 0.77, true)
    } else contact(h, 0, 0.01, 0, type === 'rail' ? 2.5 : 0.87, 0.683)
    tokenSet[type] = h
  }
  let sparkGeo = new T.OctahedronGeometry(0.021)
  for (let i = 0; i < 44; i++) {
    let m = basic(scene, sparkGeo, unlit(0xffc756, 2.6))
    m.visible = false
    spangles.push({ m, age: -1 })
  }
  // The street shader stores its wetness mask in the HDR target alpha channel.
  const dry = new Set()
  for (let o of [hero.root, friend.root, neighbors.root, ...Object.values(tokenSet)])
    o.traverse((m) => {
      if (m.material && !m.material.transparent) dry.add(m.material)
    })
  for (let mat of dry)
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\n gl_FragColor.a = 0.;',
      )
    }
  flag = placed(scene)
  for (let i = 0; i < 53; i++) {
    let o = basic(flag, sparkGeo, unlit(i % 2 ? 0x48ffd9 : 0xffa23b, 2.1), r(-2, 2), r(0.3, 3), r(-3, 3))
    o.scale.setScalar(r(0.15, 0.57))
  }
}
// A small shared buffer for droplets kicked up from the wet stone.
let spray,
  drops = [],
  sprayIndex = 0,
  footBeat = 0,
  airborne = false
const sprayMatrix = new T.Object3D()
function initSpray() {
  const glass = new T.MeshBasicMaterial({
    color: 0xbad9ec,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  spray = new T.InstancedMesh(new T.OctahedronGeometry(1), glass, 48)
  spray.frustumCulled = false
  scene.add(spray)
  drops = Array.from({ length: 48 }, () => ({ p: V(), v: V(), age: 1 }))
}
function updateSpray(running, dt) {
  spray.visible = running && !reduced
  if (!spray.visible) {
    footBeat = lastStride
    airborne = false
    spray.count = 0
    for (const drop of drops) drop.age = 1
    return
  }
  const landing = airborne && jumpTime < 0
  if (jumpTime < 0 && (footBeat !== lastStride || landing)) {
    const a = angle(distance),
      s = sin(a),
      c = cos(a)
    const start = V(...pos(distance - heading * 0.14, -lateral * 0.655 * heading, 0.043))
    const n = landing ? 18 : pace > 1.24 ? 7 : 4
    for (let i = 0; i < n; i++) {
      const q = drops[sprayIndex++ % drops.length]
      const side = i % 2 ? 1 : -1,
        across = side * r(0.25, 0.92),
        back = -heading * r(0.24, 0.93)
      q.age = 0
      q.p.copy(start)
      q.p.x += c * side * 0.09
      q.p.z -= s * side * 0.09
      q.v.set(c * across + s * back, r(0.54, landing ? 1.83 : 1.29), c * back - s * across)
    }
  }
  footBeat = lastStride
  airborne = jumpTime >= 0
  spray.count = 0
  for (const q of drops) {
    if (q.age > 0.29) continue
    q.p.addScaledVector(q.v, dt)
    q.v.y -= 9.8 * dt
    q.age += dt
    const size = 0.009 * max(0, 1 - q.age / 0.29)
    sprayMatrix.position.copy(q.p)
    sprayMatrix.scale.set(size, size * 1.7, size)
    sprayMatrix.updateMatrix()
    spray.setMatrixAt(spray.count++, sprayMatrix.matrix)
  }
  spray.instanceMatrix.needsUpdate = true
}
let sparkID = 0
function burst(at, tint, num = 10) {
  for (let i = 0; i < num; i++) {
    let a = spangles[sparkID++ % spangles.length]
    a.m.visible = true
    a.age = 0
    a.m.position.copy(at)
    a.m.material.color.set(tint).multiplyScalar(2.38)
    a.v = V(r(-1.31, 1.31), r(0.64, 2.06), r(-1.24, 1.24))
  }
}
function spawnItems(items) {
  trailRoot.clear()
  for (const spark of spangles) spark.m.visible = false
  for (let it of items) {
    let o = placed(trailRoot, ...pos(it.d, -it.lane * heading * 0.655, 0.044))
    o.rotation.y = angle(it.d) + (heading > 0 ? pi : 0)
    it.mesh = o
    it.model = tokenSet[it.type].clone()
    o.add(it.model)
    if (it.type === 'film' || it.type === 'fish') {
      it.model.position.y = 0.388
      const glint = it.model.children.at(-1)
      o.add(glint)
      glint.position.y = 0.024
    }
  }
}
function animateRig(m, d, x, dir, speed, jumpH, phase, turnTo, front, sideTurn) {
  let root = m.root
  root.position.set(...pos(d, x, 0.015 + jumpH))
  let a = angle(d),
    incline = Math.atan2(elevation(d + 0.48) - elevation(d - 0.48), 0.96) * dir
  root.rotation.y = a + (dir < 0 ? pi : 0) + turnTo
  m.rig.rotation.x = -incline * (front ? 0.18 : 0.61) + (jumpH > 0 ? -0.11 : 0)
  const beat = m === hero ? stride : 0
  const push = jumpH > 0.02 ? 0 : speed
  const bound = push * (0.5 - 0.5 * cos(2 * beat))
  m.rig.position.y = -0.119 + 0.005 * sin(phase * 3) + 0.045 * bound
  m.rig.rotation.x += push * 0.092 * sin(beat) - 0.07 * speed
  m.rig.position.z = -0.12 + 0.016 * push * sin(beat * 2)
  m.head.rotation.set(
    -0.058 + 0.05 * sin(phase * 2.8) + (front ? 0.01 : 0.076),
    front ? 0.24 + 0.071 * sin(phase * 1.8) : sideTurn * 0.57,
    0.048 * sin(phase * 2.5) - sideTurn * 0.19,
  )
  m.head.rotation.x += 0.088 * bound - 0.06 * push * sin(beat)
  m.eyes.scale.y = 1 - 0.95 * pow(max(0, cos(phase * 1.61)), 160)
  m.rig.rotation.z = -sideTurn * 0.26
  for (let i = 0; i < 4; i++) {
    const t = beat + (i < 2 ? 0 : pi - 0.28) + (i % 2 ? 0.91 : 0)
    m.legs[i].rotation.z = 0
    m.legs[i].rotation.x = jumpH > 0.09 ? (i < 2 ? -1.11 : 1.01) : speed * 0.94 * sin(t)
    let z = i < 2 ? 0.11 : -0.11
    let swing = m.legs[i].rotation.x
    let pawZ = z + 0.013 - 0.129 * sin(swing)
    let floorHeight = elevation(d + dir * pawZ * m.root.scale.x, false)
    let footLift =
      !front && jumpH === 0
        ? clamp((floorHeight - elevation(d)) / m.root.scale.x - pawZ * incline * 0.61, -0.04, 0.116)
        : 0
    m.legs[i].position.y = 0.09 + footLift + max(0, cos(t)) * 0.064 * push
  }
  m.tail[0].rotation.set(
    -1.24 - speed * 0.39 + 0.14 * cos(phase * 4) + 0.12 * push * sin(beat - 0.78),
    0,
    0.52 * sin(phase * 3.4) + 0.28 - sideTurn * 0.42,
  )
  m.tail[1].rotation.set(0.33, 0, 0.41 * sin(phase * 3.4 - 0.42))
  m.tail[2].rotation.set(0.44, 0, 0.39 * sin(phase * 3.4 - 0.89))
  m.shadow.visible = jumpH < 0.13
}
function updateScene(dt) {
  let running = mode === 'run',
    paused = mode === 'pause' || mode === 'fail',
    inTitle = mode === 'title' || mode === 'help',
    inRace = running || paused || mode === 'count'
  let tall = cam.aspect < 0.9,
    now = time.value
  let dir = heading,
    d = inTitle ? 25.46 : distance,
    lat = -lateral * 0.655 * dir
  let air = jumpHeight(),
    turn = clamp((wish - lateral) * 0.59, -0.43, 0.43)
  if (!inRace) {
    lat = 0
    dir = 1
    air = 0
    turn = 0
    d = inTitle ? 25.46 : clamp(d, 2.68, end - 0.82)
  }
  let together = mode === 'secret' || (mode === 'end' && bonus)
  hero.root.visible = heroVisible(running, hurt, reduced)
  const speed = running ? clamp(0.38 + runningSpeed() * 0.15, 0.45, 1.16) : 0
  const rush = inRace && !reduced ? clamp((pace - 1) / 0.4, -0.6, 1) : 0
  neighbors.update(d, dt, paused, reduced, !inRace)
  animateRig(
    hero,
    d,
    lat,
    dir,
    speed,
    air,
    now,
    inRace ? turn : pi - (together ? 0.027 : tall ? 0.238 : 0.415),
    !inRace,
    turn,
  )

  if (running && !reduced && hurt > 0.65) hero.rig.rotation.z += 0.18 * sin((hurtDuration - hurt) * 18)
  animateCourier(now, stride, speed, air)
  friend.root.visible = together
  if (together) animateRig(friend, d + 0.085, -0.528, 1, 0, 0, now + 0.6, pi - 0.51, true, 0)
  if (['delivered', 'end', 'secret'].includes(mode)) {
    let p = clamp((performance.now() - menuStart) / 1480)
    let wave = reduced ? 0 : sin(p * pi)
    hero.legs[0].rotation.x -= 2.43 * wave
    hero.legs[0].rotation.z = 0.56 * wave * cos(p * pi * 7)
    hero.head.rotation.z += 0.16 * wave
  }
  mail.visible = mode !== 'end' && mode !== 'secret'
  updateSpray(running, dt)
  let target, eye, fov
  if (inRace) {
    let back = (tall ? 2.19 : 2.21) + rush * 0.1,
      viewDist = d - dir * back
    let ey = Math.max(elevation(d) + 1.04, elevation(viewDist) + (dir === 1 ? 1.24 : 1.58))
    eye = V(...pos(viewDist, lat * 0.33, 0))
    eye.y = ey + (reduced ? 0 : 0.014 * speed * sin(stride * 2))
    target = V(...pos(d + dir * 1.91, lat * 0.12, 0.34))
    let rise = (elevation(d + dir * 2.3) - elevation(d - dir * 1.3)) / 3.6
    let slope = (elevation(d) + 0.318 - ey) / back
    target.y = ey + (back + 1.91) * (slope + (tall ? 0.362 : 0.25) + rise * 0.025)
    fov = tall ? min(91, 68 + (0.9 - cam.aspect) * 52) : 63
    fov += rush * 4
    if (running && hurt > 0.69 && !reduced) eye.x += 0.038 * sin(now * 63)
  } else {
    let portrait = tall,
      offset = portrait ? (together ? 0.014 : 0.092) : 0.49
    let a = angle(d),
      dist = portrait ? 1.395 : 1.31
    if (together) dist += portrait ? 0.504 : 0.501
    if (portrait) dist += max(0, 0.508 - cam.aspect) * 2.7
    let root = hero.root.position
    eye = V(
      root.x - dist * sin(a) - 0.17 * cos(a),
      root.y + 0.46 + (portrait ? 0.09 : 0),
      root.z - dist * cos(a) + 0.17 * sin(a),
    )
    target = V(
      root.x + offset * cos(a) - (together ? 0.262 : 0),
      root.y + (portrait ? (inTitle ? 0.431 : -0.038) : 0.364),
      root.z - offset * sin(a),
    )
    fov = portrait ? (inTitle ? 58 : 66) : 47
    if (!reduced) eye.x += 0.022 * cos(now * 0.8)
  }
  const following = inRace && smoothCam
  if (following) {
    cam.position.lerp(eye, 1 - Math.exp(-dt * 19))
    aimCam.lerp(target, 1 - Math.exp(-dt * 14))
  } else {
    cam.position.copy(eye)
    aimCam.copy(target)
  }
  smoothCam = inRace
  cam.lookAt(aimCam)
  cam.fov = following && dt > 0 && !reduced ? mix(cam.fov, fov, 1 - Math.exp(-dt * 10)) : fov
  cam.updateProjectionMatrix()
  lit.position.set(dir * 2, 3, -dir * 3)
  spot.position.copy(hero.root.position)
  spot.position.y += 1.23
  spot.position.z -= dir * 0.59
  flag.visible = together || (level === 3 && inRace)
  if (flag.visible) {
    flag.position.set(...pos(d, 0, 0))
    flag.rotation.y = now * 0.113
  }
  trailRoot.visible = inRace
  for (let it of items) {
    let ahead = (it.d - distance) * heading
    it.mesh.visible = visibleOnRoute(it, ahead)
    if (it.mesh.visible && (it.type === 'fish' || it.type === 'film')) {
      if (it.collected) {
        // The punched film rests on the step, with the cyan paw still readable.
        const settle = reduced ? 1 : 1 - Math.exp(-dt * 14)
        it.model.rotation.x = mix(it.model.rotation.x, -pi * 0.48, settle)
        it.model.position.y = mix(it.model.position.y, 0.075, settle)
        it.model.scale.setScalar(mix(it.model.scale.x, 0.61, settle))
        continue
      }
      it.model.rotation.y = sin(now * 3.1 + it.d) * 0.56
      it.model.rotation.z = 0.11 * cos(now * 3 + it.d)
      it.model.position.y = 0.406 + 0.066 * sin(now * 4.14 + it.d) + (it.type === 'film' ? 0.162 : 0)
    }
  }
  for (let a of spangles)
    if (a.m.visible) {
      a.age += dt
      a.v.y -= 4.7 * dt
      a.m.position.addScaledVector(a.v, dt)
      a.m.scale.setScalar((0.59 - a.age) * 2)
      if (a.age >= 0.59) a.m.visible = false
    }
}
const aimCam = V()
let smoothCam = false
