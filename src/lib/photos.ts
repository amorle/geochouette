import type { PhotoRef } from '@/types'

const underscore = (file: string) => file.replace(/ /g, '_')

/** URL d'une vignette Wikimedia Commons (redirection Special:FilePath). */
export const commonsFile = (file: string, width = 800): string =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(underscore(file))}?width=${width}`

/** Page de description du fichier sur Commons (auteur, licence). */
export const commonsPage = (file: string): string =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(underscore(file))}`

/**
 * Sources à essayer dans l'ordre : une photo locale (`public/photos/<id>.jpg`, utile pour un
 * stand hors ligne), puis Wikimedia Commons.
 */
export const photoSources = (ref: PhotoRef, base = import.meta.env.BASE_URL): string[] => [
  `${base}photos/${ref.id}.jpg`,
  commonsFile(ref.photo),
]

/** Garde les images préchargées en mémoire, pour que le navigateur ne les libère pas. */
const precharges: HTMLImageElement[] = []

/**
 * Charge une photo en essayant ses sources dans le même ordre que `PhotoImg`, pour que l'URL
 * qui sera affichée soit déjà dans le cache du navigateur. Résout `true` si une source répond.
 */
export function prechargerPhoto(ref: PhotoRef): Promise<boolean> {
  const sources = photoSources(ref)
  return new Promise((fini) => {
    const img = new Image()
    precharges.push(img)
    const suivante = () => {
      const src = sources.shift()
      if (src) img.src = src
      else fini(false)
    }
    img.onload = () => (img.naturalWidth < 2 ? suivante() : fini(true))
    img.onerror = suivante
    suivante()
  })
}
