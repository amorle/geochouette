import { afterEach, describe, expect, it, vi } from 'vitest'
import { prechargerPhoto } from '@/lib/photos'

/** Image factice : seules les URL de `ok` se chargent. */
function fausseImage(ok: string[]) {
  return class {
    naturalWidth = 0
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(url: string) {
      queueMicrotask(() => {
        if (ok.includes(url)) {
          this.naturalWidth = 800
          this.onload?.()
        } else this.onerror?.()
      })
    }
  }
}

describe('prechargerPhoto', () => {
  afterEach(() => vi.unstubAllGlobals())
  const ref = { id: 'jacquemart', photo: 'Jacquemart Dijon.jpg', credit: 'x' }

  it('passe à Commons quand la photo locale manque', async () => {
    const commons =
      'https://commons.wikimedia.org/wiki/Special:FilePath/Jacquemart_Dijon.jpg?width=800'
    vi.stubGlobal('Image', fausseImage([commons]))
    expect(await prechargerPhoto(ref)).toBe(true)
  })

  it('résout false quand aucune source ne répond', async () => {
    vi.stubGlobal('Image', fausseImage([]))
    expect(await prechargerPhoto(ref)).toBe(false)
  })
})
