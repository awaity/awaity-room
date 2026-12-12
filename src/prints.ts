import * as T from 'three'
import type { Decal } from './material'

export function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  function rect(x: number, y: number, width: number, height: number, fill: string) {
    c.fillStyle = fill
    c.fillRect(x, y, width, height)
  }
  function text(s: string, x: number, y: number, size: number, color: string, font = 'monospace') {
    c.font = `bold ${size}px ${font}`
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return { c, rect, text, map }
}
export function plane(scene: T.Scene, map: T.Texture, w: number, h: number) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  scene.add(mesh)
  return mesh
}
export function printDecals(scene: T.Scene, decals: Decal[]) {
  const updates: ((playing: boolean, secret: boolean) => void)[] = []
  const ink = '#171815',
    mint = '#8cd9c1',
    amber = '#ffab64'
  for (const item of decals) {
    const [type, index] = item.kind.split(':'),
      id = +index
    const w =
      type === 'sign' ? 1536 : type === 'laptop' ? 800 : type === 'book' ? 72 : type === 'keys' ? 896 : 384
    const h = Math.round((w * item.h) / item.w)
    const { c, rect, text, map } = sheet(w, h)
    const mesh = plane(scene, map, item.w, item.h)
    mesh.applyMatrix4(new T.Matrix4().fromArray(item.matrix))
    c.textBaseline = 'middle'
    if (type === 'fluorescence') {
      const gradient = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      gradient.addColorStop(0, '#ff32158a')
      gradient.addColorStop(0.4, '#f81b1243')
      gradient.addColorStop(1, '#ff151000')
      c.fillStyle = gradient
      c.scale(1, h / w)
      c.fillRect(0, 0, w, w)
      mesh.material.blending = T.AdditiveBlending
    } else if (type === 'sign') {
      let previous = ''
      updates.push((_, secret) => {
        const now = new Date(),
          time = now.toTimeString().slice(0, 5)
        const line = secret ? 'NIGHT  EXPRESS' : `AWAITY  ${time}`
        if (previous === line) return
        previous = line
        rect(0, 0, w, h, '#160f0b')
        c.textAlign = 'center'
        c.shadowColor = '#ff461b'
        c.shadowBlur = 42
        for (const blur of [42, 20, 8]) {
          c.shadowBlur = blur
          text(line, w / 2, h * 0.54, secret ? 153 : 161, '#ffd196', 'Consolas, DejaVu Sans Mono, sans-serif')
        }
        c.shadowBlur = 0
        for (let i = 0; i < w; i += 6) rect(i, 0, 1, h, '#4225117a')
        for (let i = 0; i < h; i += 6) rect(0, i, w, 1, '#4225117a')
        map.needsUpdate = true
      })
    } else if (type === 'hatch') {
      c.textAlign = 'center'
      c.globalAlpha = 0.74
      text('01', w / 2, h * 0.45, 91, '#2d261e', 'Arial, sans-serif')
      text('A W A I T Y', w / 2, h * 0.76, 18, '#352a23')
    } else if (type === 'laptop') {
      rect(0, 0, w, h, '#061819')
      rect(0, 0, w, 39, '#479986')
      text(' AW / STUDIO     :   PORTFOLIO', 16, 22, 21, '#071c1d')
      text('BBS-01', 688, 22, 21, '#071c1d')
      text('Awaity', 32, 132, 82, '#cef9d8', 'Arial, sans-serif')
      text('Stay Hungry, Stay Foolish.', 34, 204, 24, mint)
      ;['01    CHANGAN TOUR', '02    DEV WORKBENCH', '03    COOKIE WORKBENCH'].forEach((name, i) => {
        if (!i) rect(32, 259, 354, 40, '#1c4840')
        text(name, 42, 280 + i * 52, 22, i ? mint : '#e3fbe2')
      })
      c.strokeStyle = '#6ae6c2'
      c.lineWidth = 1.3
      for (let i = 0; i < 28; i++) {
        c.beginPath()
        c.ellipse(596, 228, 126, 26 + 90 * Math.abs(Math.cos(i * 0.12)), i * 0.18, 0, Math.PI * 2)
        c.stroke()
      }
      text('> OPEN DIRECTORY_', 501, 402, 18, mint)
      for (let i = 0; i < h; i += 4) rect(0, i, w, 1, '#0004')
    } else if (type === 'crt') {
      rect(0, 0, w, h, '#101939')
      c.textAlign = 'center'
      for (let i = 0; i < 88; i++) rect(Math.random() * w, Math.random() * h, 2, 2, '#cdeaf0')
      for (let i = 0; i < 12; i++)
        rect(158 - i * 5, 64 + i * 7, 68 + i * 10, 6, i < 6 ? '#ffca78' : '#f47769')
      text('ARCADE', 192, 184, 62, '#abf5ed')
      text('▶  START', 192, 251, 22, '#fdfac6')
      for (let i = 0; i < h; i += 5) rect(0, i, w, 2, '#0005')
    } else if (type === 'radio') {
      let last: boolean | undefined
      updates.push((active) => {
        if (last === active) return
        last = active
        rect(0, 0, w, h, active ? '#0b6258' : '#0a3938')
        for (let i = 0; i < 85; i++) rect(i * 4.3 + 9, 6, 1, i % 10 ? 10 : 19, mint)
        text('76    80    84    88    92    96   100', 8, 39, 15, mint)
        text(active ? 'ON AIR    88.4   NIGHT FM' : 'FM        88.4    MHz', 8, 63, 15, '#96ddba')
        rect(177, 0, 3, h - 20, '#ff7039')
        map.needsUpdate = true
      })
    } else if (type === 'speaker') {
      for (let i = 2; i < w; i += 12) for (let j = 2; j < h; j += 12) rect(i, j, 8, 8, '#212d2a')
    } else if (type === 'keys') {
      ;[
        '1234567890-+=^*%',
        'QWERTYUIOP[]{}()',
        'ASDFGHJKL;:.,/<>',
        'ZXCVBNM?!_@#~./|',
        '+_1234567890&-*/',
      ].forEach((row, j) => {
        row.split('').forEach((ch, i) => text(ch, i * 56 + 19, j * 61 + 36, 24, '#c0c1a5'))
      })
    } else if (type === 'badge' || type === 'file' || type === 'model') {
      rect(0, 0, w, h, type === 'badge' ? '#2b3433' : '#aaad8a')
      c.textAlign = 'center'
      text(
        type === 'badge' ? 'AW / 01' : type === 'model' ? 'A W A I T Y  -  0 1' : `AW - 0${id + 1}`,
        w / 2,
        h * 0.54,
        Math.min(58, h * 0.73),
        type === 'badge' ? amber : ink,
      )
    } else if (type === 'book') {
      const color = '#ebcb92'
      for (const y of [12, 18, h - 66, h - 59]) rect(1, y, w - 2, 3, color)
      c.save()
      c.translate(w / 2, 35)
      c.rotate(Math.PI / 2)
      text(
        ['THREE.JS', 'VUE', 'CSS', 'TYPESCRIPT', 'WEBGL', 'DESIGN', 'HTML', 'VITE'][id % 8],
        0,
        0,
        25,
        color,
      )
      c.restore()
      text(String(id + 1).padStart(2, '0'), 20, h - 29, 26, color)
    } else if (type === 'tape') {
      const tone = ['#338ca4', '#c95c37', '#dea43e', '#9a6861'][id]
      rect(0, 0, w, h, tone)
      rect(14, 14, w - 28, h - 105, '#212936')
      for (let i = 0; i < 23; i++) rect(28 + i * 14, 120 + 68 * Math.sin(i * 0.39), 10, 100, tone)
      text(['ORBIT', 'STORM', 'MERIDIAN', 'VOLLEY'][id], 26, 56, 56, '#fff4d9')
      text('AW / GAME  0' + (id + 1), 22, h - 42, 34, ink)
    }
  }
  return (playing: boolean, secret: boolean) => updates.forEach((fn) => fn(playing, secret))
}
