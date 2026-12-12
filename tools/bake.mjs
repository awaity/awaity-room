import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { vertices, normals, indices, paints, decals } from './model.mjs'
import './room.mjs'

mkdirSync('.bake', { recursive: true })
const count = vertices.length / 3
console.log(count, 'vertices,', indices.length / 3, 'triangles')
const pack = (a) => Buffer.from(a.buffer)
writeFileSync(
  '.bake/geometry',
  Buffer.concat([
    pack(new Uint32Array([count, indices.length / 3])),
    pack(new Float32Array(vertices)),
    pack(new Float32Array(normals)),
    pack(new Uint32Array(indices)),
    pack(new Uint8Array(paints)),
  ]),
)
execFileSync('gcc', [
  '-std=gnu17',
  '-O3',
  '-ffast-math',
  '-march=native',
  '-fopenmp',
  'tools/lighting.c',
  '-lm',
  '-o',
  '.bake/light',
])
execFileSync('.bake/light', [process.argv[2] || '24'], { stdio: 'inherit' })
const light = readFileSync('.bake/light.bin')
const json = Buffer.from(JSON.stringify(decals))
// Store indices as deltas; most triangles share neighbouring vertices.
const encoded = Buffer.concat([
  pack(new Uint32Array([count, indices.length, json.length])),
  pack(Int16Array.from(vertices, (x) => Math.round(x * 6000))),
  pack(Int8Array.from(normals, (x) => Math.round(x * 127))),
  pack(Uint8Array.from(paints)),
  light,
  pack(Int32Array.from(indices, (x, i) => x - (indices[i - 1] || 0))),
  json,
])
const compressed = gzipSync(encoded, { level: 9 })
writeFileSync('public/room.bin', compressed)
console.log(`Room: ${(compressed.length / 1048576).toFixed(2)} MiB`)
