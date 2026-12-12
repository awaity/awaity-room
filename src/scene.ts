import * as T from 'three'
import { readRoom, roomMaterial } from './material'
import { printDecals } from './prints'
import { railway } from './window'

export const points = {
  profile: [-0.13, 1.28, 0.177],
  projects: [0.997, 0.972, 2.206],
  books: [-1.08, 1.735, 1.856],
  games: [0.93, 1.198, 0.38],
  radio: [0.924, 0.932, 1.581],
  bonsai: [-0.96, 1.205, 1.636],
} as const
export type Item = keyof typeof points
export type View = 'home' | 'desk' | 'alcove' | Item
type Shot = [number[], number[], number]
function shots(aspect: number): Record<View, Shot> {
  const narrow = T.MathUtils.clamp((1.66 - aspect) / 1.2, 0, 1)
  return {
    home: [
      [0, 1.29 + 0.06 * narrow, 3.875 + 0.22 * narrow],
      [0, 1.096, 0],
      Math.min(67, Math.max(49, 2 * Math.atan(0.806 / aspect) * 57.3)),
    ],
    desk: [[0.02, 1.316, 2.86], [0.951, 0.973, 1.994 + 0.087 * narrow], 54 + 18 * narrow],
    alcove: [[-0.028, 1.447, 2.36], [-1.116, 1.39, 1.77], 62 + 22 * narrow],
    projects: [
      [0.426, 1.191, 2.717],
      [0.796 + 0.155 * narrow, 0.925, 0.196 * narrow + 1.946],
      43 + 31 * narrow,
    ],
    games: [[0.39, 1.298, 1.14], [0.728 + narrow * 0.188, 1.168, 0.28], 42 + 33 * narrow],
    books: [[-0.192, 1.732, 2.046], [-1.068, 1.683, 1.662], 42 + 33 * narrow],
    radio: [[0.448, 1.156, 2.063], [0.794 + narrow * 0.146, 0.94, 1.369 + 0.171 * narrow], 41 + 21 * narrow],
    profile: [[-0.1, 1.34, 2.263], [-0.074, 1.458, 0.21], 47 + 16 * narrow],
    bonsai: [[-0.36, 1.374, 2.51], [-0.983, 1.138, 1.721], 58 + 19 * narrow],
  }
}

export async function makeRoom(
  canvas: HTMLCanvasElement,
  select: (item: Item) => void,
  hover: (item: Item | null, x: number, y: number) => void,
) {
  const { geo, decals } = await readRoom()
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.012, 46)
  scene.background = new T.Color(0x244552)
  const material = roomMaterial(),
    room = new T.Mesh(geo, material)
  scene.add(room)
  const prints = printDecals(scene, decals),
    train = railway(scene)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const look = new T.Vector3(),
    startEye = new T.Vector3(),
    startLook = new T.Vector3()
  const delta = new T.Vector2(),
    targetDelta = new T.Vector2()
  let started = 0,
    oldFov = 50,
    view: View = 'home',
    frame = 0,
    playing = false,
    secret = false
  let down: { x: number; y: number; dx: number; dy: number; drag: boolean; id: number } | null = null
  const zones: Record<Item, number[]> = {
    profile: [0.713, 1.127, 0.25],
    projects: [0.475, 0.315, 0.401],
    books: [0.276, 0.455, 1.16],
    games: [0.62, 0.611, 0.36],
    radio: [0.41, 0.28, 0.264],
    bonsai: [0.576, 0.737, 0.57],
  }
  const hits = Object.entries(points).map(([key, coord]) => {
    const slot = key as Item
    return {
      slot,
      box: new T.Box3().setFromCenterAndSize(new T.Vector3(...coord), new T.Vector3(...zones[slot])),
    }
  })
  hits.push({
    slot: 'profile',
    box: new T.Box3(new T.Vector3(-1, 1.86, 0.01), new T.Vector3(0.72, 2.22, 0.214)),
  })
  const ray = new T.Raycaster()
  function pick(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    let distance = Infinity,
      item: Item | null = null
    for (const hit of hits) {
      const v = ray.ray.intersectBox(hit.box, new T.Vector3())
      if (v && v.distanceTo(camera.position) < distance) {
        item = hit.slot
        distance = v.distanceTo(camera.position)
      }
    }
    return item
  }
  function go(next: View, instant = false) {
    view = next
    started = instant || reduced.matches ? -2000 : performance.now()
    oldFov = camera.fov
    canvas.dataset.moving = 'true'
    startEye.copy(camera.position)
    startLook.copy(look)
    delta.set(0, 0)
    targetDelta.set(0, 0)
    hover(null, 0, 0)
  }
  const resize = () => {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    go(view, true)
  }
  const keys = new Set<string>()
  let walk = 0,
    side = 0
  function key(e: KeyboardEvent) {
    if (e.type === 'keyup') keys.delete(e.key.toLowerCase())
    else if (!(view in points)) keys.add(e.key.toLowerCase())
  }
  const controller = new AbortController(),
    options = { signal: controller.signal }
  window.addEventListener('resize', resize, options)
  window.addEventListener('keydown', key, options)
  window.addEventListener('keyup', key, options)
  window.addEventListener('blur', () => keys.clear(), options)
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (down || canvas.dataset.moving === 'true') return
      down = {
        x: e.clientX,
        y: e.clientY,
        dx: targetDelta.x,
        dy: targetDelta.y,
        drag: false,
        id: e.pointerId,
      }
      canvas.setPointerCapture(e.pointerId)
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (down) {
        if (e.pointerId !== down.id) return
        const x = e.clientX - down.x,
          y = e.clientY - down.y
        if (Math.hypot(x, y) > 6) down.drag = true
        if (!down.drag) return
        targetDelta.set(
          T.MathUtils.clamp(down.dx + x * 0.0027, -1.08, 1.08),
          T.MathUtils.clamp(down.dy + y * 0.0027, -0.8, 0.8),
        )
        hover(null, 0, 0)
      } else if (e.pointerType !== 'touch' && canvas.dataset.moving === 'false')
        hover(pick(e.clientX, e.clientY), e.clientX, e.clientY)
    },
    options,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (down?.id !== e.pointerId) return
      const item = down.drag ? null : pick(e.clientX, e.clientY)
      down = null
      if (item) select(item)
    },
    options,
  )
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      down = null
    },
    options,
  )
  canvas.addEventListener('pointerleave', () => hover(null, 0, 0), options)
  resize()
  let previous = 0
  function render(now: number) {
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.05, (now - previous) / 1000)
    previous = now
    const [position, aim, fov] = shots(camera.aspect)[view]
    if (view === 'home') {
      const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
      walk = T.MathUtils.clamp(walk + dt * (axis('w', 'arrowup') - axis('s', 'arrowdown')), 0, 1.7)
      side = T.MathUtils.clamp(side + dt * (axis('d', 'arrowright') - axis('a', 'arrowleft')), -0.48, 0.28)
      position[2] -= walk
      position[0] += side
    }
    const u = T.MathUtils.smootherstep(now - started, 0, 850)
    camera.position.fromArray(position).lerp(startEye, 1 - u)
    look.fromArray(aim).lerp(startLook, 1 - u)
    camera.lookAt(look)
    delta.lerp(targetDelta, reduced.matches ? 1 : 1 - Math.exp(-dt * 23))
    camera.rotateY(delta.x)
    camera.rotateX(delta.y)
    camera.fov = oldFov + (fov - oldFov) * u
    camera.updateProjectionMatrix()
    const time = reduced.matches ? 0 : now * 0.001
    train(time, secret)
    material.uniforms.time.value = time
    prints(playing, secret)
    renderer.render(scene, camera)
    if (u === 1 && canvas.dataset.moving !== 'false') canvas.dataset.moving = 'false'
  }
  render(performance.now())
  return {
    go(next: View) {
      keys.clear()
      side = walk = 0
      go(next)
    },
    tune(on: boolean) {
      playing = on
    },
    unlock() {
      secret = true
    },
    dispose() {
      cancelAnimationFrame(frame)
      controller.abort()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
        }
      })
      material.uniforms.noiseMap.value.dispose()
      renderer.dispose()
    },
  }
}
