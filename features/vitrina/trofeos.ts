import * as THREE from 'three'
import type { Kit } from './material'

type Points = [number, number][]
// Relieve de gallones: fuerza, cuántos, cuánto giran y dónde se notan según la altura.
type Ribs = { depth: number; count: number; twist: number; at: (y: number) => number }

const STEPS = 90
const SEGMENTS = 96

// Cuatro diseños propios, no réplicas: copa con tapa, ánfora, cáliz y columna.
export function buildCups({ standard, mesh }: Kit, cups: THREE.Group[], reflection: THREE.Texture) {
  const metal = (color: string, roughness: number) =>
    standard(color, roughness, {
      metalness: 1,
      envMap: reflection,
      envMapIntensity: 2.3,
      side: THREE.DoubleSide,
    })
  const silver = metal('#cfe6ea', 0.16)
  const gold = metal('#e3ab3f', 0.2)
  const stone = standard('#0f2b20', 0.25, { envMapIntensity: 4 })
  const enamel = new THREE.MeshPhysicalMaterial({
    color: '#00753a',
    roughness: 0.25,
    clearcoat: 1,
    envMap: reflection,
    envMapIntensity: 1.6,
  })

  const turned = (cup: THREE.Group, points: Points, material: THREE.Material, ribs?: Ribs) => {
    const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)))
    const geometry = new THREE.LatheGeometry(curve.getPoints(STEPS), SEGMENTS)
    if (ribs) {
      const position = geometry.attributes.position
      for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
        const wave = Math.cos(ribs.count * Math.atan2(x, z) + ribs.twist * y)
        const scale = 1 + ribs.depth * ribs.at(y) * wave
        position.setXYZ(i, x * scale, y, z * scale)
      }
      geometry.computeVertexNormals()
      // La primera y la última columna coinciden: se igualan para que no se vea la costura.
      const normal = geometry.attributes.normal
      const [a, b] = [new THREE.Vector3(), new THREE.Vector3()]
      for (let j = 0; j <= STEPS; j++) {
        const end = SEGMENTS * (STEPS + 1) + j
        a.fromBufferAttribute(normal, j).add(b.fromBufferAttribute(normal, end)).normalize()
        normal.setXYZ(j, a.x, a.y, a.z)
        normal.setXYZ(end, a.x, a.y, a.z)
      }
    }
    mesh(cup, geometry, material)
  }
  const handles = (cup: THREE.Group, points: Points, material: THREE.Material, thick = 0.022) => {
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(
        points.map(([x, y]) => new THREE.Vector3(side * x, y, 0)),
      )
      mesh(cup, new THREE.TubeGeometry(curve, 60, thick, 12), material)
    }
  }
  const ring = (cup: THREE.Group, r: number, y: number, material: THREE.Material, t = 0.014) =>
    mesh(cup, new THREE.TorusGeometry(r, t, 12, 80).rotateX(Math.PI / 2), material, [0, y, 0])
  const base = (cup: THREE.Group, r: number, h: number) => {
    mesh(cup, new THREE.CylinderGeometry(r, r * 1.08, h, 64), stone, [0, h / 2, 0])
    ring(cup, r * 1.01, h, gold, 0.008)
  }
  const clamp = (value: number) => Math.min(1, Math.max(0, value))

  const [league, amphora, chalice, column] = cups

  base(league, 0.23, 0.16)
  turned(
    league,
    [
      [0.17, 0.16],
      [0.15, 0.2],
      [0.05, 0.27],
      [0.045, 0.36],
      [0.09, 0.4],
      [0.2, 0.5],
      [0.255, 0.66],
      [0.25, 0.82],
      [0.265, 0.86],
    ],
    silver,
  )
  turned(
    league,
    [
      [0.27, 0.86],
      [0.26, 0.9],
      [0.18, 0.97],
      [0.07, 1.02],
      [0.03, 1.06],
      [0.055, 1.11],
      [0.04, 1.16],
      [0.001, 1.2],
    ],
    silver,
  )
  ring(league, 0.268, 0.86, gold)
  ring(league, 0.245, 0.6, gold, 0.01)
  handles(
    league,
    [
      [0.25, 0.8],
      [0.36, 0.86],
      [0.42, 0.76],
      [0.36, 0.62],
      [0.22, 0.53],
    ],
    silver,
  )

  base(amphora, 0.2, 0.13)
  turned(
    amphora,
    [
      [0.15, 0.13],
      [0.13, 0.17],
      [0.045, 0.25],
      [0.05, 0.32],
      [0.15, 0.46],
      [0.225, 0.64],
      [0.21, 0.8],
      [0.12, 0.93],
      [0.095, 1.02],
      [0.13, 1.13],
      [0.19, 1.18],
    ],
    silver,
  )
  ring(amphora, 0.19, 1.18, gold)
  ring(amphora, 0.226, 0.66, gold, 0.012)
  handles(
    amphora,
    [
      [0.12, 1.08],
      [0.24, 1.22],
      [0.37, 1.12],
      [0.38, 0.9],
      [0.3, 0.72],
      [0.2, 0.6],
    ],
    gold,
    0.019,
  )

  base(chalice, 0.22, 0.12)
  turned(
    chalice,
    [
      [0.18, 0.12],
      [0.15, 0.16],
      [0.04, 0.27],
      [0.035, 0.45],
      [0.07, 0.52],
      [0.045, 0.58],
      [0.16, 0.68],
      [0.3, 0.82],
      [0.35, 1],
      [0.36, 1.1],
    ],
    gold,
    {
      depth: 0.045,
      count: 22,
      twist: 0,
      at: (y) => (y > 0.6 ? Math.sin(clamp((y - 0.6) / 0.45) * Math.PI) : 0),
    },
  )
  ring(chalice, 0.362, 1.1, silver, 0.016)
  ring(chalice, 0.075, 0.52, enamel, 0.022)

  base(column, 0.2, 0.12)
  turned(
    column,
    [
      [0.16, 0.12],
      [0.12, 0.2],
      [0.08, 0.36],
      [0.1, 0.56],
      [0.17, 0.8],
      [0.235, 1.04],
      [0.26, 1.22],
    ],
    silver,
    {
      depth: 0.085,
      count: 13,
      twist: 4.2,
      at: (y) => clamp((y - 0.16) / 0.2) * Math.max(0.15, clamp((1.2 - y) / 0.15)),
    },
  )
  ring(column, 0.262, 1.22, enamel, 0.02)
  ring(column, 0.155, 0.135, enamel, 0.016)
  mesh(column, new THREE.SphereGeometry(0.13, 48, 32), gold, [0, 1.27, 0])
}
