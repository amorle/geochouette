import type { Coordinate } from 'ol/coordinate'

/** Une photo hébergée sur Wikimedia Commons, avec son crédit vérifié. */
export interface PhotoRef {
  /** Identifiant stable : sert aussi de nom pour une photo locale `public/photos/<id>.jpg`. */
  id: string
  /** Nom exact du fichier sur Wikimedia Commons (espaces autorisés). */
  photo: string
  /** « Auteur, licence » tel qu'affiché sous la photo. */
  credit: string
}

export type IconName =
  'owl' | 'bell' | 'pot' | 'grape' | 'tower' | 'bear' | 'wave' | 'roof' | 'well' | 'pin'

/** Un lieu dijonnais à retrouver dans « Ça monte au nez ! ». */
export interface Tresor extends PhotoRef {
  nom: string
  /** Position en EPSG:3857. */
  p: Coordinate
  /** Rayon de « trouvaille » en mètres. */
  r: number
  ico: IconName
  /** Texte révélé une fois le lieu trouvé. */
  txt: string
  /** Anecdotes supplémentaires révélées une fois le lieu trouvé. */
  facts: string[]
}

/** Une étape du parcours de « Sauve la chouette ». */
export interface Etape extends PhotoRef {
  nom: string
  /** Détail affiché une fois l’étape atteinte. */
  txt: string
  p: Coordinate
}

export interface CommuneData {
  code: string
  nom: string
  pop: number
  km2: number
  type: 'Polygon' | 'MultiPolygon'
  coords: number[][][] | number[][][][]
}

export interface MetropoleData {
  source: string
  communes: CommuneData[]
  outline: { type: 'Polygon' | 'MultiPolygon'; coords: number[][][] | number[][][][] }
}

export type GameId = 'nez' | 'chouette' | 'toits'
