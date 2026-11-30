import { describe, expect, it } from 'vitest'
import { probeBasemaps, probeTile, tileUrl } from '@/lib/basemaps'

describe('probeBasemaps', () => {
  it('retient les fonds dont la tuile de test se charge', async () => {
    const urls = await probeBasemaps(async (src) => src.includes('ORTHOIMAGERY'))
    expect(urls.ortho).toContain('LAYER=ORTHOIMAGERY.ORTHOPHOTOS')
    expect(urls.plan).toBeNull()
  })
  it('renvoie null pour tous les fonds hors ligne', async () => {
    expect(await probeBasemaps(async () => false)).toEqual({ plan: null, ortho: null })
  })
  it('construit une tuile de test au-dessus de Dijon', () => {
    const url = probeTile(tileUrl(['L', 'image/png', 'normal']))
    expect(url).toContain('TILEMATRIX=13&TILEROW=2870&TILECOL=4211')
  })
})
