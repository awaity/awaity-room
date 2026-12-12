import * as T from 'three'
import { sheet, plane } from './prints'

export function railway(scene: T.Scene) {
  let seed = 14
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function layer(width: number, height: number, x: number, y: number, z: number, w: number, h: number) {
    const canvas = sheet(width, height),
      obj = plane(scene, canvas.map, w, h)
    obj.rotation.y = -Math.PI / 2
    obj.position.set(x, y, z)
    obj.material.transparent = true
    obj.renderOrder = 10 - x
    return { ...canvas, obj }
  }
  const sky = layer(3072, 1024, 5.7, 1.82, -3, 36, 12)
  const grad = sky.c.createLinearGradient(0, 0, 0, 1024)
  grad.addColorStop(0, '#102c40')
  grad.addColorStop(0.55, '#73bbc2')
  grad.addColorStop(1, '#102a3c')
  sky.c.fillStyle = grad
  sky.c.fillRect(0, 0, 3072, 1024)
  for (let j = 0; j < 3; j++) {
    let x = 0
    while (x < 3072) {
      const w = 40 + random() * 147,
        y = 214 + random() * 271 + 60 * j
      const fill = ['#47717f', '#2e5363', '#153344'][j]
      sky.rect(x, y, w, 1024 - y, fill)
      sky.rect(x + 14, y - 19, w * 0.5, 20, fill)
      sky.rect(x + 25, y - 67, 2, 72, fill)
      sky.rect(x + 24, y - 67, 5, 4, '#ed5144')
      for (let cy = y + 10; cy < 815; cy += 14 + j * 3)
        for (let cx = x + 8; cx < x + w - 13; cx += 12 + j * 2) {
          const col = random() > 0.28 ? '#b1eee3' : '#ffeea4'
          sky.rect(cx, cy, 7, 8, random() > 0.61 ? col : '#0617294d')
        }
      if (random() > 0.7) {
        sky.rect(x + 9, y + 15, 25, 109, '#7e3a3e')
        ;['夜', '間', '急', '行'].forEach((s, i) => sky.text(s, x + 11, y + 39 + i * 24, 21, '#ffd8ad'))
      }
      x += w + random() * 16
    }
  }
  const train = layer(3072, 288, 2.8, 1.35, -6, 14, 1.33)
  for (let i = 0; i < 6; i++) {
    const x = i * 512
    train.rect(x, 4, 508, 269, '#627879')
    train.rect(x + 5, 0, 500, 11, '#263c40')
    train.rect(x, 50, 508, 114, '#1b313a')
    train.rect(x, 166, 508, 26, '#943f36')
    for (let k = 0; k < 5; k++) {
      const x1 = x + 14 + k * 98
      train.rect(x1, 58, 85, 91, '#4f6461')
      train.rect(x1 + 4, 60, 77, 77, '#a8cdc7')
      train.rect(x1 + 5, 62, 75, 14, '#f3ffe3')
      train.rect(x1 + 61, 62, 4, 81, '#2c4347')
      train.rect(x1 + 5, 114, 75, 23, '#87aba6')
      if (k === 1 || k === 4) {
        train.rect(x1 - 2, 38, 2, 215, '#223f47')
        train.rect(x1 + 41, 37, 3, 224, '#223f47')
      }
    }
    train.rect(x, 244, 508, 37, '#23343b')
  }
  const rail = layer(2560, 256, 1.79, 1.08, -0.3, 9, 0.9)
  for (let i = 0; i < 16; i++) {
    rail.rect(i * 160, 0, 10, 256, '#1b3540')
    rail.rect(i * 160, 0, 3, 256, '#57848a')
    rail.c.save()
    rail.c.translate(i * 160, 41)
    rail.c.rotate(i % 2 ? -0.58 : 0.58)
    rail.rect(0, i % 2 ? 90 : 0, 195, 9, '#47646a')
    rail.c.restore()
  }
  for (const y of [35, 140, 219]) {
    rail.rect(0, y, 2560, 17, '#1b303a')
    rail.rect(0, y, 2560, 3, '#66989b')
  }
  const glass = layer(1536, 630, 1.331, 1.5, 1.81, 3, 1.21)
  glass.rect(0, 0, 1536, 630, '#85e0db16')
  for (let i = 0; i < 2600; i++) {
    const x = random() * 1536,
      y = random() * 630,
      r = random() ** 3 * 2 + 0.33
    const c = glass.c
    c.fillStyle = '#0c252f59'
    c.beginPath()
    c.ellipse(x, y, r, 1.22 * r, 0, 0, 6.28)
    c.fill()
    glass.rect(x - r / 2, y, r, r, '#a8ffff66')
    if (i % 19 === 0) glass.rect(x, y - random() * 52, 0.8, 54, '#bce8e92e')
  }
  const rain = layer(768, 560, 1.362, 1.5, 1.81, 3, 2.15)
  for (let i = 0; i < 900; i++) rain.rect(random() * 768, random() * 560, 0.8, 3 + random() * 18, '#acffff52')
  rain.map.wrapT = T.RepeatWrapping
  return (t: number, express: boolean) => {
    train.obj.position.z = ((t * (express ? 6 : 3.2) + 10) % 34) - 14
    rain.map.offset.y = t * 0.65
  }
}
