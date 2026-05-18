import { createDeflate } from 'zlib'
import { createWriteStream } from 'fs'
import { Writable } from 'stream'
import { promisify } from 'util'
import { deflateSync } from 'zlib'
import { writeFileSync } from 'fs'

// CRC32 table
const crcTable = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c
  }
  return t
})()

function crc32(buf, start = 0, end = buf.length) {
  let c = 0xffffffff
  for (let i = start; i < end; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const combined = Buffer.concat([typeBytes, data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(combined))
  return Buffer.concat([len, typeBytes, data, crc])
}

function makePNG(size, bgR, bgG, bgB, fgR, fgG, fgB) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(size, 0)
  ihdrData.writeUInt32BE(size, 4)
  ihdrData[8] = 8  // bit depth
  ihdrData[9] = 2  // RGB
  const ihdr = chunk('IHDR', ihdrData)

  const raw = Buffer.alloc((1 + size * 3) * size)
  const pad = Math.floor(size * 0.2)
  const inner = size - pad * 2

  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1)
    raw[row] = 0  // filter byte
    for (let x = 0; x < size; x++) {
      const px = row + 1 + x * 3
      // Draw a centered rounded square as a simple "S" mark
      const cx = x - size / 2, cy = y - size / 2
      const inInner = Math.abs(cx) < inner / 2 && Math.abs(cy) < inner / 2
      if (inInner) {
        raw[px] = fgR; raw[px + 1] = fgG; raw[px + 2] = fgB
      } else {
        raw[px] = bgR; raw[px + 1] = bgG; raw[px + 2] = bgB
      }
    }
  }

  const compressed = deflateSync(raw)
  const idat = chunk('IDAT', compressed)
  const iend = chunk('IEND', Buffer.alloc(0))

  return Buffer.concat([sig, ihdr, idat, iend])
}

// SureFit brand: #1a1815 bg, #f3f0e9 fg
const bg = [0x1a, 0x18, 0x15]
const fg = [0xf3, 0xf0, 0xe9]

writeFileSync('public/icon-192.png', makePNG(192, ...bg, ...fg))
writeFileSync('public/icon-512.png', makePNG(512, ...bg, ...fg))
console.log('Generated public/icon-192.png and public/icon-512.png')
