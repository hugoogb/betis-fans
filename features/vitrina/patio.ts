import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Kit } from './material'

export const RADIUS = 5.6
const EIGHTH = Math.PI / 4
const SIDE = 2 * RADIUS * Math.tan(Math.PI / 8)
const HEIGHT = 4.5
const TILES = 24

const GREEN = '#00763a'
const OCHRE = '#d99a2b'
const WHITE = '#f6faf6'

export type Niche = { cup: THREE.Group; angle: number }
type Options = { years: string[]; font: string; light: boolean }

function tilePattern(g: CanvasRenderingContext2D, w: number) {
  const corners = [
    [0, 0],
    [w, 0],
    [0, w],
    [w, w],
  ]
  g.fillStyle = WHITE
  g.fillRect(0, 0, w, w)
  for (const [color, radius] of [
    [GREEN, 0.36],
    [WHITE, 0.25],
    [OCHRE, 0.12],
  ] as const) {
    g.fillStyle = color
    for (const [x, y] of corners) {
      g.beginPath()
      g.arc(x, y, w * radius, 0, 7)
      g.fill()
    }
  }
  g.save()
  g.translate(w / 2, w / 2)
  g.fillStyle = GREEN
  for (let k = 0; k < 8; k++) {
    g.rotate(EIGHTH)
    g.beginPath()
    g.moveTo(0, -w * 0.05)
    g.quadraticCurveTo(w * 0.09, -w * 0.18, 0, -w * (k % 2 ? 0.31 : 0.4))
    g.quadraticCurveTo(-w * 0.09, -w * 0.18, 0, -w * 0.05)
    g.fill()
  }
  g.fillStyle = OCHRE
  g.beginPath()
  g.arc(0, 0, w * 0.06, 0, 7)
  g.fill()
  g.restore()
  g.strokeStyle = 'rgba(40,60,50,.35)'
  g.lineWidth = 2
  g.strokeRect(1, 1, w - 2, w - 2)
}

function floor({ random, texture, standard, mesh }: Kit, scene: THREE.Scene) {
  const map = texture(
    512,
    512,
    (g, w) => {
      const cell = w / 4
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          g.fillStyle = `hsl(${15 + random() * 6} ${42 + random() * 10}% ${34 + random() * 8}%)`
          g.fillRect(i * cell, j * cell, cell, cell)
          g.strokeStyle = '#3d231a'
          g.lineWidth = 3
          g.strokeRect(i * cell, j * cell, cell, cell)
        }
      }
      for (let i = 0; i <= 4; i += 2) {
        for (let j = 0; j <= 4; j += 2) {
          g.save()
          g.translate(i * cell, j * cell)
          g.rotate(EIGHTH)
          g.fillStyle = '#f0f5ef'
          g.fillRect(-19, -19, 38, 38)
          g.fillStyle = GREEN
          g.fillRect(-11, -11, 22, 22)
          g.restore()
        }
      }
    },
    7,
    7,
  )
  mesh(
    scene,
    new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2),
    standard('#fff', 0.55, { map, envMapIntensity: 1.5 }),
    [0, 0, 0],
    false,
  )
}

// Contorno de arco de medio punto, con base en `bottom` y arranque de la curva en `spring`.
function arch<T extends THREE.Path>(path: T, r: number, bottom: number, spring: number): T {
  path.moveTo(-r, bottom)
  path.lineTo(-r, spring)
  path.absarc(0, spring, r, Math.PI, 0, true)
  path.lineTo(r, bottom)
  return path
}

function wallShape(r: number, bottom: number, spring: number) {
  const wall = new THREE.Shape()
  const half = SIDE / 2
  wall.moveTo(-half, 0)
  if (bottom > 0) {
    wall.lineTo(half, 0)
    const hole = arch(new THREE.Path(), r, bottom, spring)
    hole.closePath()
    wall.holes.push(hole)
  } else {
    wall.lineTo(-r, 0)
    wall.lineTo(-r, spring)
    wall.absarc(0, spring, r, Math.PI, 0, true)
    wall.lineTo(r, 0)
    wall.lineTo(half, 0)
  }
  wall.lineTo(half, HEIGHT)
  wall.lineTo(-half, HEIGHT)
  wall.closePath()
  return wall
}

function trimShape(r: number, bottom: number, spring: number) {
  const trim = arch(new THREE.Shape(), r + 0.13, bottom, spring)
  trim.lineTo(r, bottom)
  trim.lineTo(r, spring)
  trim.absarc(0, spring, r, 0, Math.PI, false)
  trim.lineTo(-r, bottom)
  trim.closePath()
  return trim
}

function walls(kit: Kit, scene: THREE.Scene, { years, font, light }: Options): Niche[] {
  const { random, texture, standard, mesh } = kit
  const niches: Niche[] = []
  const lime = standard('#eef1ea', 0.95, {
    map: texture(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = '#fff'
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 900; i++) {
          g.fillStyle = `rgba(90,100,90,${random() * 0.018})`
          const r = 2 + random() * 16
          g.beginPath()
          g.ellipse(random() * w, random() * h, r, r * 0.5, random() * 3, 0, 7)
          g.fill()
        }
      },
      0.4,
      0.4,
    ),
  })
  const ochre = standard(OCHRE, 0.8)
  const dado = (x: number, y: number) =>
    standard('#fff', 0.22, { map: texture(256, 256, tilePattern, x, y), envMapIntensity: 2.5 })

  const roof = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(
      -Math.PI / 2 + 0.45,
    ),
    standard('#9c5438', 0.9, { side: THREE.DoubleSide }),
    8 * TILES,
  )
  scene.add(roof)
  const matrix = new THREE.Matrix4()

  for (let k = 0; k < 8; k++) {
    const angle = (k - 1.5) * EIGHTH
    const wall = new THREE.Group()
    wall.position.set(Math.sin(angle) * RADIUS, 0, -Math.cos(angle) * RADIUS)
    wall.rotation.y = -angle
    scene.add(wall)
    wall.updateMatrixWorld()

    const isNiche = k < years.length
    const [r, bottom, spring] = isNiche ? [0.86, 1.05, 2.45] : [1.05, 0, 2.3]
    const extrude = (shape: THREE.Shape, depth: number) =>
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 })
    mesh(wall, extrude(wallShape(r, bottom, spring), 0.4).translate(0, 0, -0.4), lime)
    mesh(wall, extrude(trimShape(r, bottom, spring), 0.05), ochre)
    mesh(wall, new THREE.BoxGeometry(SIDE + 0.05, 0.16, 0.14), ochre, [0, HEIGHT - 0.2, 0.05])
    for (let i = 0; i < TILES; i++) {
      matrix.makeTranslation(-SIDE / 2 + ((i + 0.5) * SIDE) / TILES, HEIGHT + 0.07, 0.02)
      roof.setMatrixAt(k * TILES + i, matrix.premultiply(wall.matrixWorld))
    }

    if (!isNiche) {
      const dark = standard('#04120d', 1)
      mesh(wall, new THREE.PlaneGeometry(r * 2.3, 3.6), dark, [0, 1.7, -0.42], false)
      for (const s of [-1, 1]) {
        mesh(
          wall,
          new THREE.BoxGeometry(SIDE / 2 - r - 0.13, 0.84, 0.05),
          dado((SIDE / 2 - r) / 0.42, 2),
          [s * (SIDE / 4 + r / 2 + 0.065), 0.42, 0.02],
        )
      }
      const iron = standard('#13211b', 0.5, { metalness: 0.7 })
      for (let i = -4; i <= 4; i++) {
        const bar = spring + Math.sqrt(Math.max(0, r * r - (i * 0.23) ** 2))
        mesh(wall, new THREE.CylinderGeometry(0.014, 0.014, bar, 6), iron, [
          i * 0.23,
          bar / 2,
          -0.2,
        ])
      }
      for (const y of [0.5, 1.4, 2.3]) {
        mesh(wall, new THREE.BoxGeometry(r * 2, 0.03, 0.03), iron, [0, y, -0.2])
      }
      continue
    }

    mesh(wall, new THREE.BoxGeometry(SIDE, 0.84, 0.05), dado(SIDE / 0.42, 2), [0, 0.42, 0.02])
    mesh(wall, new THREE.BoxGeometry(SIDE, 0.07, 0.1), ochre, [0, 0.87, 0.04])
    const inside = standard('#0a5232', 0.75, { side: THREE.BackSide })
    mesh(
      wall,
      new THREE.CylinderGeometry(r, r, spring - bottom, 40, 1, true, Math.PI / 2, Math.PI),
      inside,
      [0, (bottom + spring) / 2, 0],
      false,
    )
    mesh(
      wall,
      new THREE.SphereGeometry(r, 40, 20, Math.PI, Math.PI, 0, Math.PI / 2),
      inside,
      [0, spring, 0],
      false,
    )
    mesh(
      wall,
      new THREE.CylinderGeometry(r + 0.13, r + 0.13, 0.09, 40),
      standard('#e9ece6', 0.35),
      [0, bottom - 0.045, 0],
    )
    const plate = texture(512, 256, (g, w, h) => {
      g.fillStyle = WHITE
      g.fillRect(0, 0, w, h)
      g.strokeStyle = GREEN
      g.lineWidth = 18
      g.strokeRect(18, 18, w - 36, h - 36)
      g.strokeStyle = OCHRE
      g.lineWidth = 5
      g.strokeRect(36, 36, w - 72, h - 72)
      g.fillStyle = '#045a2d'
      g.font = `900 150px ${font}`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(years[k], w / 2, h / 2 + 8)
    })
    mesh(
      wall,
      new THREE.BoxGeometry(0.92, 0.46, 0.04),
      standard('#fff', 0.25, { map: plate, envMapIntensity: 2 }),
      [0, 0.44, 0.07],
    )

    const cup = new THREE.Group()
    cup.position.set(0, bottom, -0.12)
    wall.add(cup)
    const spot = new THREE.SpotLight('#ffe2b0', 42, 7, 0.42, 0.6, 1.6)
    spot.position.set(0.55, 3.75, 1.9)
    spot.target.position.set(0, 1.7, -0.1)
    spot.castShadow = !light || k === 1 || k === 2
    spot.shadow.mapSize.set(1024, 1024)
    spot.shadow.bias = -0.0006
    spot.shadow.normalBias = 0.02
    wall.add(spot, spot.target)
    if (!light) {
      const glow = new THREE.PointLight('#ffd08a', 2.2, 2.4, 1.8)
      glow.position.set(0, 2.95, -0.35)
      wall.add(glow)
    }
    niches.push({ cup, angle })
  }
  return niches
}

function pool({ texture, standard, mesh }: Kit, scene: THREE.Scene, light: boolean) {
  const size = light ? 384 : 1024
  const water = new Reflector(new THREE.CircleGeometry(1.28, 8, Math.PI / 8), {
    textureWidth: size,
    textureHeight: size,
    color: 0x6f8f88,
    clipBias: 0.003,
  })
  water.rotation.x = -Math.PI / 2
  water.position.y = 0.24
  scene.add(water)

  const octagon = <T extends THREE.Path>(path: T, r: number): T => {
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI / 8 + i * EIGHTH
      path[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r)
    }
    return path
  }
  const rim = octagon(new THREE.Shape(), 1.55)
  rim.holes.push(octagon(new THREE.Path(), 1.26))
  mesh(
    scene,
    new THREE.ExtrudeGeometry(rim, { depth: 0.06, bevelEnabled: false }).rotateX(-Math.PI / 2),
    standard('#e9ece6', 0.35),
    [0, 0.26, 0],
  )
  const map = texture(256, 256, tilePattern, 24, 0.65)
  mesh(
    scene,
    new THREE.CylinderGeometry(1.5, 1.5, 0.27, 8, 1, true, Math.PI / 8),
    standard('#fff', 0.22, { map, envMapIntensity: 2.5 }),
    [0, 0.135, 0],
  )
  return water
}

function orangeTrees({ random, standard, mesh }: Kit, scene: THREE.Scene, light: boolean) {
  const leaf = new THREE.SphereGeometry(0.1, 5, 3).scale(1, 0.22, 0.5)
  const green = standard('#2c6b35', 0.6)
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const angles = new THREE.Euler()
  const place = new THREE.Vector3()
  const one = new THREE.Vector3(1, 1, 1)
  const profile = [
    [0, 0],
    [0.28, 0],
    [0.36, 0.42],
    [0.42, 0.5],
    [0.42, 0.56],
    [0.35, 0.56],
    [0.33, 0.48],
    [0, 0.48],
  ].map(([x, y]) => new THREE.Vector2(x, y))

  for (const side of [-1, 1]) {
    const tree = new THREE.Group()
    tree.position.set(side * 4.25, 0, 1.75)
    scene.add(tree)
    mesh(tree, new THREE.LatheGeometry(profile, 28), standard('#a8593b', 0.85))
    const trunk = new THREE.CylinderGeometry(0.045, 0.065, 1.4, 8)
    mesh(tree, trunk, standard('#5b4632', 0.95), [0, 1.1, 0])

    const count = light ? 700 : 1500
    const leaves = new THREE.InstancedMesh(leaf, green, count)
    for (let i = 0; i < count; i++) {
      const t = random() * 6.283
      const c = random() * 2 - 1
      const d = 0.72 * Math.cbrt(0.35 + random() * 0.65)
      const o = Math.sqrt(1 - c * c)
      place.set(Math.cos(t) * o * d, 2.25 + c * d * 0.92, Math.sin(t) * o * d)
      turn.setFromEuler(angles.set(random() * 6, random() * 6, random() * 6))
      leaves.setMatrixAt(i, matrix.compose(place, turn, one))
      const shade = new THREE.Color().setHSL(0.33 + random() * 0.05, 0.45, 0.35 + random() * 0.35)
      leaves.setColorAt(i, shade)
    }
    leaves.castShadow = true
    tree.add(leaves)

    const oranges = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.062, 14, 10),
      standard('#f08a12', 0.5, { emissive: '#6b2c00', emissiveIntensity: 0.35 }),
      26,
    )
    for (let i = 0; i < 26; i++) {
      const t = random() * 6.283
      const c = random() * 1.7 - 0.95
      const o = Math.sqrt(1 - c * c)
      matrix.makeTranslation(Math.cos(t) * o * 0.7, 2.25 + c * 0.66, Math.sin(t) * o * 0.7)
      oranges.setMatrixAt(i, matrix)
    }
    tree.add(oranges)
  }
}

function lanterns({ texture }: Kit, scene: THREE.Scene) {
  const folds = texture(16, 128, (g, w, h) => {
    const shade = g.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, '#8a8a80')
    shade.addColorStop(0.5, '#fff')
    shade.addColorStop(1, '#8a8a80')
    g.fillStyle = shade
    g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(0,0,0,.22)'
    for (let y = 0; y < h; y += 9) g.fillRect(0, y, w, 2)
  })
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.14, 18, 14).scale(1, 1.12, 1),
    new THREE.MeshBasicMaterial({ map: folds, toneMapped: false }),
    70,
  )
  const wire = new THREE.LineBasicMaterial({ color: '#20362c' })
  const colours = [new THREE.Color('#fff0cf'), new THREE.Color('#1fbf62')]
  const matrix = new THREE.Matrix4()
  let count = 0
  for (let i = 0; i < 5; i++) {
    const z = -3.7 + i * 1.75
    const x = Math.min(5.45, 7.6 - Math.abs(z))
    const from = new THREE.Vector3(-x, 4.45, z - 0.25)
    const to = new THREE.Vector3(x, 4.45, z + 0.25)
    const points = Array.from({ length: 29 }, (_, j) => {
      const point = from.clone().lerp(to, j / 28)
      point.y -= Math.sin((Math.PI * j) / 28) * (0.5 + 0.1 * (i % 2))
      if (j % 2) {
        bulbs.setMatrixAt(count, matrix.makeTranslation(point.x, point.y - 0.19, point.z))
        bulbs.setColorAt(count++, colours[(j >> 1) % 2])
      }
      return point
    })
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), wire))
  }
  bulbs.count = count
  scene.add(bulbs)
}

function sky({ random }: Kit, scene: THREE.Scene) {
  for (const [z, power] of [
    [-1.6, 20],
    [2.4, 17],
  ]) {
    const lamp = new THREE.PointLight('#ffd9a0', power, 11, 1.7)
    lamp.position.set(0, 3.35, z)
    scene.add(lamp)
  }
  scene.add(new THREE.HemisphereLight('#6d9ab0', '#4a2f22', 0.5))
  const stars = new Float32Array(1500)
  for (let i = 0; i < 500; i++) {
    const t = random() * 6.283
    const h = 0.18 + random() * 0.8
    const reach = 38 * Math.sqrt(1 - h * h * 0.9)
    stars.set([Math.cos(t) * reach, h * 36, Math.sin(t) * reach], i * 3)
  }
  scene.add(
    new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(stars, 3)),
      new THREE.PointsMaterial({
        color: '#dfeaf2',
        size: 0.11,
        fog: false,
        transparent: true,
        opacity: 0.8,
      }),
    ),
  )
}

export function buildPatio(kit: Kit, scene: THREE.Scene, options: Options) {
  floor(kit, scene)
  const niches = walls(kit, scene, options)
  const water = pool(kit, scene, options.light)
  orangeTrees(kit, scene, options.light)
  lanterns(kit, scene)
  sky(kit, scene)
  return { niches, water }
}
