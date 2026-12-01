/** Règles de « De toit en toit » : géométrie des toits, portée des sauts, plus court chemin. */
import type { Coordinate } from 'ol/coordinate'

/** Un toit : hauteur en mètres et emprise au sol (anneau plat [x0, y0, x1, y1…] en EPSG:3857). */
export interface Toit {
  h: number
  ring: number[]
  /** Emprise [minX, minY, maxX, maxY]. */
  ext: [number, number, number, number]
}

/** Unités EPSG:3857 par mètre réel, à la latitude de Dijon. */
export const M = 1 / Math.cos((47.322 * Math.PI) / 180)
/** Inclinaison de la vue 2,5D : un toit est dessiné décalé vers le nord de TILT × sa hauteur. */
export const TILT = 0.6
/** Distance (m) entre une étape et un toit pour que s'y poser valide l'étape. */
export const RAYON_ETAPE = 30

/** Décalage vers le nord (unités EPSG:3857) du toit dessiné, selon la hauteur du bâtiment. */
export const decalage = (h: number): number => h * M * TILT

/**
 * Portée d'un saut en mètres selon la différence de hauteur (cible − départ) : 30 m à niveau,
 * 2 m de moins par mètre à grimper, 1,5 m de plus par mètre de descente en vol plané (70 m au plus).
 */
export function portee(dh: number): number {
  return Math.min(70, Math.max(0, 30 - (dh > 0 ? 2 * dh : 1.5 * dh)))
}

/** Points d'une étape selon le nombre de sauts et le minimum possible. */
export function pointsEtape(sauts: number, minimum: number): number {
  return Math.max(20, 100 - 15 * Math.max(0, sauts - minimum))
}

/** Construit les toits, triés du nord au sud (ordre de dessin : les plus proches en dernier). */
export function chargerToits(data: [number, number[]][]): Toit[] {
  return data
    .map(([h, ring]) => {
      const xs = ring.filter((_, i) => i % 2 === 0)
      const ys = ring.filter((_, i) => i % 2 === 1)
      const ext: Toit['ext'] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
      return { h, ring, ext }
    })
    .sort((a, b) => b.ext[1] - a.ext[1])
}

function dedans(x: number, y: number, ring: number[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [ring[i]!, ring[i + 1]!, ring[j]!, ring[j + 1]!]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Distance (unités EPSG:3857) d'un point à une emprise, nulle à l'intérieur. */
function distance(x: number, y: number, ring: number[]): number {
  if (dedans(x, y, ring)) return 0
  let best = Infinity
  for (let i = 0; i < ring.length - 2; i += 2) {
    const [ax, ay, bx, by] = [ring[i]!, ring[i + 1]!, ring[i + 2]!, ring[i + 3]!]
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
  }
  return best
}

/** Distance en mètres d'un point au sol à un toit. */
export const distanceToit = (p: Coordinate, t: Toit): number => distance(p[0]!, p[1]!, t.ring) / M

/** Toit dessiné sous un point de la carte (le plus proche de la caméra), ou -1. */
export function toitSous(toits: readonly Toit[], p: Coordinate): number {
  for (let i = toits.length - 1; i >= 0; i--) {
    const t = toits[i]!
    const y = p[1]! - decalage(t.h)
    if (p[0]! >= t.ext[0] && p[0]! <= t.ext[2] && y >= t.ext[1] && y <= t.ext[3])
      if (dedans(p[0]!, y, t.ring)) return i
  }
  return -1
}

/** Distance minimale en mètres entre deux toits (atteinte en un sommet de l'un d'eux). */
export function ecart(a: Toit, b: Toit): number {
  let best = Infinity
  for (const [u, v] of [
    [a, b],
    [b, a],
  ] as const)
    for (let i = 0; i < u.ring.length; i += 2)
      best = Math.min(best, distance(u.ring[i]!, u.ring[i + 1]!, v.ring))
  return best / M
}

/** Toits que la chouette peut atteindre en un saut depuis le toit `i`. */
export function voisins(toits: readonly Toit[], i: number): number[] {
  const a = toits[i]!
  const r = 70 * M
  return toits.flatMap((b, j) => {
    if (j === i) return []
    if (b.ext[0] > a.ext[2] + r || b.ext[2] < a.ext[0] - r) return []
    if (b.ext[1] > a.ext[3] + r || b.ext[3] < a.ext[1] - r) return []
    return ecart(a, b) <= portee(b.h - a.h) ? [j] : []
  })
}

/**
 * Plus court chemin (en sauts) du toit `depuis` à un toit proche de `cible`. Renvoie les toits successifs (sans le départ), ou null si c'est impossible.
 */
export function cheminMin(toits: readonly Toit[], depuis: number, cible: Coordinate) {
  const prev = new Map<number, number>([[depuis, -1]])
  let file = [depuis]
  while (file.length) {
    const suivante: number[] = []
    for (const i of file) {
      if (distanceToit(cible, toits[i]!) <= RAYON_ETAPE) {
        const chemin: number[] = []
        for (let k = i; k !== depuis; k = prev.get(k)!) chemin.unshift(k)
        return chemin
      }
      for (const j of voisins(toits, i))
        if (!prev.has(j)) {
          prev.set(j, i)
          suivante.push(j)
        }
    }
    file = suivante
  }
  return null
}

/** Toit le plus proche d'un point au sol. */
export function toitLePlusProche(toits: readonly Toit[], p: Coordinate): number {
  let best = 0
  toits.forEach((t, i) => {
    if (distanceToit(p, t) < distanceToit(p, toits[best]!)) best = i
  })
  return best
}

/** Nombre d'étapes du parcours à rejoindre (le départ est l'étape 0, le jardin Darcy). */
export const ETAPES_TOITS = 5

/** Un point du toit `i` visible à l'écran (non masqué par un toit plus proche), au sol, ou null. */
export function pointVisible(toits: readonly Toit[], i: number): Coordinate | null {
  const t = toits[i]!
  for (let a = 1; a < 10; a++)
    for (let b = 1; b < 10; b++) {
      const p = [
        t.ext[0] + ((t.ext[2] - t.ext[0]) * a) / 10,
        t.ext[1] + ((t.ext[3] - t.ext[1]) * b) / 10,
      ]
      if (dedans(p[0]!, p[1]!, t.ring) && toitSous(toits, [p[0]!, p[1]! + decalage(t.h)]) === i)
        return p
    }
  return null
}
