import { test as base, type Page } from '@playwright/test'
import { deflateSync } from 'node:zlib'

/** PNG uni généré à la volée (évite de versionner des images de test). */
function solidPng(r: number, g: number, b: number, size = 64): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf: Buffer) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const c = Buffer.alloc(4)
    c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(size).fill([r, g, b]).flat())])
  const raw = Buffer.concat(Array(size).fill(row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const ORTHO = solidPng(96, 120, 80)
const PLAN = solidPng(236, 232, 222)
const PHOTO = solidPng(180, 140, 70)

export interface NetworkOptions {
  /** Fonds IGN joignables (sinon : bascule sur la carte « papier »). */
  ign: boolean
  /** Photos Wikimedia Commons joignables (sinon : icônes de repli). */
  photos: boolean
}

export async function mockNetwork(page: Page, { ign, photos }: NetworkOptions): Promise<void> {
  await page.route('https://data.geopf.fr/**', (route) => {
    if (!ign) return route.abort()
    const layer = new URL(route.request().url()).searchParams.get('LAYER') ?? ''
    return route.fulfill({
      body: layer.startsWith('ORTHO') ? ORTHO : PLAN,
      contentType: 'image/png',
    })
  })
  await page.route('https://commons.wikimedia.org/**', (route) =>
    photos ? route.fulfill({ body: PHOTO, contentType: 'image/png' }) : route.abort(),
  )
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.route('https://api.iconify.design/**', (route) => route.abort())
}

export const test = base.extend<{ network: NetworkOptions }>({
  network: [{ ign: true, photos: true }, { option: true }],
  page: async ({ page, network }, use) => {
    await mockNetwork(page, network)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await use(page)
    if (errors.length) throw new Error(`Erreurs JavaScript dans la page :\n${errors.join('\n')}`)
  },
})

export { expect } from '@playwright/test'
