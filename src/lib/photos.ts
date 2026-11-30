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
