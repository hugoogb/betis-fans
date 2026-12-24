import * as THREE from 'three'

export type Kit = ReturnType<typeof createKit>

type Draw = (g: CanvasRenderingContext2D, width: number, height: number) => void

// Piezas comunes del patio: azar repetible, texturas dibujadas y mallas con sombra.
export function createKit() {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const texture = (width: number, height: number, draw: Draw, repeatX = 1, repeatY = 1) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d')!, width, height)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(repeatX, repeatY)
    map.anisotropy = 8
    return map
  }

  const standard = (
    color: string,
    roughness = 0.9,
    more: THREE.MeshStandardMaterialParameters = {},
  ) => new THREE.MeshStandardMaterial({ color, roughness, ...more })

  const mesh = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    [x, y, z]: [number, number, number] = [0, 0, 0],
    shadow = true,
  ) => {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(x, y, z)
    object.castShadow = shadow
    object.receiveShadow = true
    parent.add(object)
    return object
  }

  return { random, texture, standard, mesh }
}
