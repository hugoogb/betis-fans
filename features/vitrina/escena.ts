import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createKit } from './material'
import { buildPatio, RADIUS } from './patio'
import { buildCups } from './trofeos'

const EYES = 1.62
const NIGHT = '#071a24'
// Un clic mueve menos que esto; a partir de aquí es arrastrar.
const DRAG = 6

type Options = {
  years: string[]
  font: string
  still: boolean
  onSelect: (index: number) => void
}
export type Escena = { select: (index: number) => void; dispose: () => void }

export function createEscena(
  canvas: HTMLCanvasElement,
  { years, font, still, onSelect }: Options,
): Escena {
  const light = innerWidth < 820 || matchMedia('(pointer: coarse)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT)
  scene.fog = new THREE.Fog(NIGHT, 14, 40)
  const prefilter = new THREE.PMREMGenerator(renderer)
  const ambient = prefilter.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = ambient.texture
  scene.environmentIntensity = 0.13

  const kit = createKit()
  const { niches, water } = buildPatio(kit, scene, { years, font, light })
  // El metal refleja el propio patio, visto desde el centro y sin el agua.
  water.visible = false
  const patio = prefilter.fromScene(scene, 0.012, 0.1, 60, {
    size: 512,
    position: new THREE.Vector3(0, 1.9, -1.2),
  })
  water.visible = true
  buildCups(
    kit,
    niches.map((niche) => niche.cup),
    patio.texture,
  )
  // Nada que dé sombra se mueve de sitio: basta con calcularlas una vez.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80)
  const position = new THREE.Vector3(0, EYES, still ? 3.9 : 5.1)
  const goal = new THREE.Vector3(0, EYES, 3.9)
  const look = { turn: 0, tilt: 0.03, shift: 0 }
  const aim = { ...look }
  let [width, height] = [0, 0]
  let selected = -1
  let spin = 0
  let dragSpin = 0
  let drag: { x: number; y: number; turn: number; tilt: number; far: number } | null = null
  let dirty = true

  // En pantallas anchas el trofeo se aparta para dejar sitio a la ficha.
  const reframe = () => {
    aim.shift = selected >= 0 && width >= 820 ? Math.min(width * 0.2, 260) : 0
    if (still) look.shift = aim.shift
    dirty = true
  }
  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = width < height ? 74 : 58
    reframe()
  }

  const select = (index: number) => {
    const before = selected
    selected = index
    spin = -0.45
    if (index >= 0) {
      const { angle } = niches[index]
      const distance = RADIUS - (width < height ? 2.35 : 1.85)
      goal.set(Math.sin(angle) * distance, 1.72, -Math.cos(angle) * distance)
      Object.assign(aim, { turn: -angle, tilt: 0 })
    } else if (before >= 0) {
      goal.set(0, EYES, 3.9)
      Object.assign(aim, { turn: 0, tilt: 0.03 })
    }
    reframe()
    if (still) {
      position.copy(goal)
      Object.assign(look, aim)
    }
  }

  // Ni las paredes, ni el estanque, ni los naranjos se pueden atravesar.
  const walkable = (point: THREE.Vector3) => {
    const r = Math.hypot(point.x, point.z)
    const kept = Math.min(4.6, Math.max(1.95, r))
    if (r > 0) {
      point.x *= kept / r
      point.z *= kept / r
    }
    for (const side of [-1, 1]) {
      const dx = point.x - side * 4.25
      const dz = point.z - 1.75
      const d = Math.hypot(dx, dz)
      if (d > 0 && d < 1) {
        point.x += (dx / d) * (1 - d)
        point.z += (dz / d) * (1 - d)
      }
    }
  }

  const ray = new THREE.Raycaster()
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const boxes = niches.map(({ cup }) => new THREE.Box3().setFromObject(cup).expandByScalar(0.12))
  const cast = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    const point = new THREE.Vector2(
      ((event.clientX - box.left) / width) * 2 - 1,
      1 - ((event.clientY - box.top) / height) * 2,
    )
    ray.setFromCamera(point, camera)
    return boxes.findIndex((cup) => ray.ray.intersectsBox(cup))
  }

  const down = (event: PointerEvent) => {
    drag = { x: event.clientX, y: event.clientY, turn: aim.turn, tilt: aim.tilt, far: 0 }
    canvas.setPointerCapture(event.pointerId)
  }
  const move = (event: PointerEvent) => {
    if (!drag) {
      if (event.pointerType === 'mouse') canvas.style.cursor = cast(event) >= 0 ? 'pointer' : 'grab'
      return
    }
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    drag.far = Math.max(drag.far, Math.hypot(dx, dy))
    if (drag.far < DRAG) return
    canvas.style.cursor = 'grabbing'
    dirty = true
    if (selected >= 0) {
      dragSpin = dx * 0.01
      return
    }
    aim.turn = drag.turn + dx * 0.0042
    if (event.pointerType === 'mouse') {
      aim.tilt = Math.max(-0.7, Math.min(0.9, drag.tilt + dy * 0.0036))
    }
  }
  const up = (event: PointerEvent) => {
    const clicked = drag && drag.far < DRAG && event.type === 'pointerup'
    drag = null
    spin += dragSpin
    dragSpin = 0
    dirty = true
    if (!clicked) return
    const cup = cast(event)
    if (cup >= 0) return cup === selected ? undefined : onSelect(cup)
    if (selected >= 0) return onSelect(-1)
    const step = ray.ray.intersectPlane(ground, new THREE.Vector3())
    if (step && Math.hypot(step.x, step.z) < 5.4) {
      goal.set(step.x, EYES, step.z)
      walkable(goal)
    }
  }

  const advance = (seconds: number) => {
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-seconds * speed))
    const turning = ease(drag && selected < 0 ? 14 : 2.9)
    const spinning = selected >= 0 && !still && !drag
    const moving =
      position.distanceTo(goal) > 0.001 ||
      Math.abs(aim.turn - look.turn) > 0.0005 ||
      Math.abs(aim.tilt - look.tilt) > 0.0005 ||
      Math.abs(aim.shift - look.shift) > 0.5
    // Con la escena quieta no se vuelve a dibujar.
    if (!width || !(dirty || moving || spinning)) return
    dirty = false

    position.lerp(goal, ease(2.5))
    look.turn += (aim.turn - look.turn) * turning
    look.tilt += (aim.tilt - look.tilt) * turning
    look.shift += (aim.shift - look.shift) * turning
    camera.position.copy(position)
    camera.rotation.set(look.tilt, look.turn, 0, 'YXZ')
    camera.setViewOffset(width, height, look.shift, 0, width, height)
    if (spinning) spin += seconds * 0.35
    if (selected >= 0) niches[selected].cup.rotation.y = spin + dragSpin
    renderer.render(scene, camera)
  }

  const sized = new ResizeObserver(resize)
  sized.observe(canvas)
  resize()
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  let visible = true
  let before = 0
  let request = 0
  const loop = (ms: number) => {
    advance(Math.min(0.05, (ms - before) / 1000))
    before = ms
    if (visible) request = requestAnimationFrame(loop)
  }
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    cancelAnimationFrame(request)
    if (visible) request = requestAnimationFrame(loop)
  })
  seen.observe(canvas)

  return {
    select,
    dispose() {
      cancelAnimationFrame(request)
      sized.disconnect()
      seen.disconnect()
      scene.traverse((object) => {
        if (object instanceof THREE.InstancedMesh) object.dispose()
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
        object.geometry.dispose()
        for (const material of [object.material].flat()) {
          if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose()
          material.dispose()
        }
      })
      water.dispose()
      ambient.dispose()
      patio.dispose()
      prefilter.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
