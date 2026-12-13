import oasis from './art/oasis.webp'
import * as T from 'three'
import { angle, casework, mesh, metal, texture, turn } from './brass.js'

const tau = Math.PI * 2
const loader = new T.TextureLoader()
const basic = (opts) => new T.MeshBasicMaterial(opts)
const standard = (opts) => new T.MeshStandardMaterial(opts)
const clamp = (n) => Math.min(1, Math.max(0, n))

function pointer(scene) {
  const hand = new T.Group()
  scene.add(hand)
  const gold = metal(1.35)
  const points = [
    [0, 296],
    [18, 238],
    [8, 220],
    [5, 90],
    [13, 53],
    [8, 42],
    [9, -48],
    [15, -70],
    [0, -88],
    [-15, -70],
    [-9, -48],
    [-8, 42],
    [-13, 53],
    [-5, 90],
    [-8, 220],
    [-18, 238],
  ]
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)))
  mesh(
    hand,
    new T.ExtrudeGeometry(shape, { depth: 4, bevelThickness: 2, bevelSize: 1.8, bevelSegments: 2 }),
    gold,
    45,
  )
  const shadow = mesh(
    hand,
    new T.ShapeGeometry(shape),
    basic({ transparent: true, color: 0x321900, opacity: 0.52 }),
    41,
    5,
    -5,
  )
  shadow.scale.setScalar(1.02)
  const inset = new T.Shape(
    [
      [0, 278],
      [9, 238],
      [0, 219],
      [-9, 238],
    ].map((p) => new T.Vector2(...p)),
  )
  mesh(hand, new T.ShapeGeometry(inset), basic({ color: 0x074845 }), 52)
  mesh(hand, new T.BoxGeometry(3, 147, 1), basic({ color: 0x603119 }), 52, 0, 147)
  mesh(hand, new T.CircleGeometry(5, 16), basic({ color: 0x98fff9 }), 53, 0, 239)
  turn(
    hand,
    [
      [35, 41],
      [36, 51],
      [32, 57],
      [28, 58],
      [27, 54],
      [23, 57],
      [21, 56],
      [20, 52],
    ],
    gold,
    0,
    64,
  )
  const gem = mesh(
    hand,
    new T.IcosahedronGeometry(23, 1),
    standard({
      flatShading: true,
      color: 0x14cdba,
      emissive: 0x005f5f,
      roughness: 0.17,
      metalness: 0.12,
    }),
    54,
  )
  gem.scale.z = 0.63
  return hand
}

function landscape(parent) {
  const map = loader.load(oasis)
  map.colorSpace = T.SRGBColorSpace
  const sand = basic({ map })
  const ground = new T.RingGeometry(0.01, 244, 160, 55)
  const { position, uv } = ground.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    const r = Math.hypot(x, y)
    const h =
      clamp((r - 91) / 22) *
      (3 * Math.cos(x * 0.053 - y * 0.018) + 2 * Math.sin(0.1 * y) + 1.8 * Math.cos(0.08 * x))
    position.setZ(i, h * 0.7)
    uv.setXY(i, 0.5 + x / 541, 0.5 + y / 541)
  }
  ground.computeVertexNormals()
  mesh(parent, ground, sand, 9)
  const glass = texture((c) => {
    const fill = c.createRadialGradient(0, 0, 180, 0, 0, 500)
    fill.addColorStop(0, '#00445e10')
    fill.addColorStop(0.73, '#803e0b10')
    fill.addColorStop(0.95, '#481e00ae')
    fill.addColorStop(1, '#100700ed')
    c.fillStyle = fill
    c.fillRect(-500, -500, 1000, 1000)
    for (const r of [198, 311, 424]) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.strokeStyle = '#63340972'
      c.lineWidth = 6
      c.setLineDash([13, 10])
      c.stroke()
      c.strokeStyle = '#ffedafcb'
      c.lineWidth = 3
      c.stroke()
    }
  }, 1024)
  mesh(
    parent,
    new T.CircleGeometry(241, 160),
    basic({ map: glass, transparent: true, depthWrite: false }),
    15,
  )
  return sand
}

function plant(parent) {
  const tree = new T.Group()
  parent.add(tree)
  tree.position.set(55, -45, 28)
  const shadow = mesh(
    tree,
    new T.CircleGeometry(50, 32),
    basic({ color: 0x40240a, transparent: true, opacity: 0.5 }),
    -8,
    15,
    -6,
  )
  shadow.scale.y = 0.38
  const trunk = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(24, 27, 10),
    new T.Vector3(14, 64, 20),
    new T.Vector3(24, 92, 32),
  ])
  mesh(tree, new T.TubeGeometry(trunk, 15, 6, 9, false), standard({ color: 0x769329 }), 1)
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1
    const leaf = new T.Shape()
    leaf.moveTo(0, 0)
    leaf.bezierCurveTo(-28, 30, -13, 49, 0, 64)
    leaf.bezierCurveTo(8, 49, 31, 26, 0, 0)
    const geo = new T.ExtrudeGeometry(leaf, { bevelSize: 1.2, bevelThickness: 2, depth: 3 })
    const obj = mesh(
      tree,
      geo,
      standard({ color: [0x94cb18, 0x49a30e, 0x71c01b][i % 3], roughness: 0.44 }),
      9 + i * 4,
      20,
      22 + i * 13,
    )
    obj.rotation.z = -side * (1.45 - 0.11 * i)
    obj.rotation.x = 0.18
    mesh(obj, new T.CylinderGeometry(0.4, 2, 55, 6), basic({ color: 0xc6de45 }), 6, 0, 27)
  }
  const fruit = mesh(
    tree,
    new T.SphereGeometry(30, 24, 18),
    standard({ color: 0xffb81b, emissive: 0xbc5900, roughness: 0.21 }),
    48,
    20,
    90,
  )
  fruit.scale.y = 1.13
  mesh(fruit, new T.SphereGeometry(7, 12, 8), basic({ color: 0xfffee0 }), 24, -11, 13)
  return { tree, fruit }
}

function effects(parent) {
  const rainGeo = new T.BufferGeometry()
  const drops = new Float32Array(6 * 110)
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xbeffff, transparent: true, opacity: 0.93 }),
  )
  rain.frustumCulled = false
  parent.add(rain)
  const halo = texture((c) => {
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 500)
    fill.addColorStop(0, '#e2fffaaf')
    fill.addColorStop(0.35, '#56f7ff64')
    fill.addColorStop(1, '#1eeeee00')
    c.fillStyle = fill
    c.fillRect(-500, -500, 1000, 1000)
  }, 256)
  const glow = mesh(
    parent,
    new T.PlaneGeometry(177, 177),
    basic({ map: halo, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    39,
  )
  const shields = [62, 80].map((r) => {
    const ring = mesh(
      parent,
      new T.TorusGeometry(r, 4, 12, 80),
      basic({ color: 0x91fff3, transparent: true }),
      60,
    )
    mesh(
      ring,
      new T.TorusGeometry(r, 10, 10, 80),
      basic({ color: 0x1edbb1, transparent: true, opacity: 0.41 }),
      -3,
    )
    return ring
  })
  return (time, frame, age) => {
    glow.scale.setScalar(1 + 0.14 * Math.sin(2.5 * time))
    rain.visible = frame.part === 'cloud'
    if (rain.visible) {
      for (let i = 0; i < drops.length; i += 6) {
        const y = ((i * 9.3 + time * 255) % 440) - 220
        const x = ((i * 21.04) % 440) - 220 - y * 0.22
        const z = Math.hypot(x, y) > 207 ? -45 : 75
        drops.set([x, y, z, x + 3, y + 16, z], i)
      }
      rainGeo.attributes.position.needsUpdate = true
    }
    for (const [i, ring] of shields.entries()) {
      const impact = frame.defended && i < frame.defended
      ring.visible = frame.shields > i || impact
      ring.scale.setScalar(impact ? 1 + Math.min(0.54, age * 0.87) : 1 + 0.04 * Math.sin(6 * time))
      ring.material.opacity = impact ? Math.max(0.38, 1 - age * 0.86) : 0.9
    }
  }
}

export function createWatch(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 1500)
  camera.position.z = 850
  scene.add(new T.HemisphereLight(0xfff7e2, 0x8c806b, 1.6))
  const key = new T.DirectionalLight(0xfffbe1, 2.7)
  key.position.set(-6, 9, 6)
  scene.add(key)
  const spin = casework(scene)
  const sand = landscape(scene)
  const { tree, fruit } = plant(scene)
  const hand = pointer(scene)
  const updateFx = effects(scene)
  let state = { tick: -1, stage: 0 },
    start = 0,
    from = 0,
    target = 0,
    startScale = 0
  const resize = () => {
    const size = Math.min(1900, Math.ceil(canvas.clientWidth * Math.min(2, window.devicePixelRatio * 1.5)))
    renderer.setSize(size, size, false)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  const frame = (now) => {
    const t = now / 1000,
      age = t - start
    const progress = 1 - Math.pow(1 - clamp(age / 0.32), 3)
    hand.rotation.z = from + (target - from) * progress
    spin(t * 0.035 + hand.rotation.z * 0.83)
    tree.scale.setScalar(
      startScale + ((state.stage === 2 ? 0.76 : state.stage === 3 ? 1 : 0) - startScale) * progress,
    )
    tree.rotation.z = 0.037 * Math.sin(2 * t)
    fruit.visible = state.stage === 3
    updateFx(t, state, age)
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)
  return (stateNow) => {
    if (stateNow === state) return
    start = performance.now() / 1000
    from = hand.rotation.z
    target = -angle(Math.max(0, stateNow.tick))
    if (stateNow.tick < 0 && from < -Math.PI) from += tau
    startScale = tree.scale.x
    state = stateNow
    sand.color.set(state.stage === 0 ? 0xffffff : state.stage === 1 ? 0x9fc7dc : 0xd6e0ca)
  }
}
