/**
 * Fonds IGN de la Géoplateforme (WMTS public, sans clé).
 * Chaque fond liste des variantes (couche, format, style) testées dans l'ordre au démarrage :
 * la première tuile qui se charge l'emporte. Sinon, le jeu bascule sur un fond « papier » vectoriel.
 */

export type BasemapKey = 'plan' | 'ortho'

export interface BasemapDef {
  name: string
  attribution: string
  maxZoom: number
  candidates: ReadonlyArray<readonly [layer: string, format: string, style: string]>
}

export const GEOPF_WMTS =
  'https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'

export const BASEMAPS: Record<BasemapKey, BasemapDef> = {
  plan: {
    name: 'Plan IGN',
    attribution: '© IGN Plan IGN',
    maxZoom: 18,
    candidates: [['GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png', 'normal']],
  },
  ortho: {
    name: 'Photo aérienne',
    attribution: '© IGN BD ORTHO',
    maxZoom: 19,
    candidates: [['ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg', 'normal']],
  },
}

export const tileUrl = ([layer, format, style]: readonly [string, string, string]): string =>
  `${GEOPF_WMTS}&LAYER=${layer}&FORMAT=${encodeURIComponent(format)}&STYLE=${encodeURIComponent(style)}`

/** Tuile de test au-dessus de Dijon (zoom 13). */
export const probeTile = (url: string): string =>
  url.replace('{z}', '13').replace('{x}', '4211').replace('{y}', '2870')

export type ImageLoader = (src: string) => Promise<boolean>

/** Charge une image et résout `true` si elle s'affiche (largeur > 1 px). */
export const browserImageLoader: ImageLoader = (src) =>
  new Promise((resolve) => {
    const img = new Image()
    const timer = window.setTimeout(() => resolve(false), 6000)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img.naturalWidth > 1)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(false)
    }
    img.src = src
  })

/** Retourne, pour chaque fond, l'URL de tuiles retenue, ou `null` s'il est injoignable. */
export async function probeBasemaps(
  load: ImageLoader = browserImageLoader,
): Promise<Record<BasemapKey, string | null>> {
  const entries = await Promise.all(
    (Object.keys(BASEMAPS) as BasemapKey[]).map(async (key) => {
      for (const candidate of BASEMAPS[key].candidates) {
        const url = tileUrl(candidate)
        if (await load(probeTile(url))) return [key, url] as const
      }
      return [key, null] as const
    }),
  )
  return Object.fromEntries(entries) as Record<BasemapKey, string | null>
}
