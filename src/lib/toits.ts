/** Règles de « De toit en toit » : géométrie des toits, portée des sauts, plus court chemin. */
import type { Coordinate } from 'ol/coordinate'
import { dedans } from '@/lib/vue3d'

/** Un toit : hauteur en mètres et emprise au sol (anneau plat [x0, y0, x1, y1…] en EPSG:3857). */
export interface Toit {
  h: number
  ring: number[]
  /** Emprise [minX, minY, maxX, maxY]. */
  ext: [number, number, number, number]
}

/** Unités EPSG:3857 par mètre réel, à la latitude de Dijon. */
export const M = 1 / Math.cos((47.322 * Math.PI) / 180)
/** Distance (m) entre une étape et un toit pour que s'y poser valide l'étape. */
export const RAYON_ETAPE = 30

/**
 * Portée d'un saut en mètres selon la différence de hauteur (cible − départ) : 30 m à niveau,
 * 2 m de moins par mètre à grimper, 1,5 m de plus par mètre de descente en vol plané (70 m au plus).
 */
export function portee(dh: number): number {
  return Math.min(70, Math.max(0, 30 - (dh > 0 ? 2 * dh : 1.5 * dh)))
}

/** Pots de moutarde posés sur les toits à chaque étape (au plus). */
export const POTS_PAR_ETAPE = 2

/**
 * Points d'une étape (100 au plus) : 15 de moins par saut au-delà du minimum, 20 au moins. Chaque
 * pot posé vaut 10 points, et chaque pot ramassé excuse le saut de détour qu'il a coûté.
 */
export function pointsEtape(sauts: number, minimum: number, pots = 0, poses = 0): number {
  const exces = Math.max(0, sauts - minimum - pots)
  return Math.max(20, 100 - 10 * poses - 15 * exces) + 10 * pots
}

/** Construit les toits à partir des données [hauteur, anneau]. */
export function chargerToits(data: [number, number[]][]): Toit[] {
  return data.map(([h, ring]) => {
    const xs = ring.filter((_, i) => i % 2 === 0)
    const ys = ring.filter((_, i) => i % 2 === 1)
    const ext: Toit['ext'] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    return { h, ring, ext }
  })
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

/** Un point à l'intérieur de l'emprise d'un toit (au plus près de son centre). */
export function pointInterieur(t: Toit): Coordinate {
  const [x0, y0, x1, y1] = t.ext
  let best: Coordinate = [t.ring[0]!, t.ring[1]!]
  let d = Infinity
  for (let a = 1; a < 10; a++)
    for (let b = 1; b < 10; b++) {
      const p = [x0 + ((x1 - x0) * a) / 10, y0 + ((y1 - y0) * b) / 10]
      const dc = Math.hypot(a - 5, b - 5)
      if (dc < d && dedans(p[0]!, p[1]!, t.ring)) [best, d] = [p, dc]
    }
  return best
}

/** Graphe des sauts possibles : pour chaque toit, les toits atteignables en un saut. */
export const graphe = (toits: readonly Toit[]): number[][] => toits.map((_, i) => voisins(toits, i))

/** Nombre minimal de sauts depuis les toits `departs` vers chaque toit (-1 : inatteignable). */
export function distances(adj: readonly number[][], departs: readonly number[]): number[] {
  const d = adj.map(() => -1)
  let file = departs.slice()
  for (const i of file) d[i] = 0
  for (let n = 1; file.length; n++) {
    const suivante: number[] = []
    for (const i of file)
      for (const j of adj[i]!)
        if (d[j] === -1) {
          d[j] = n
          suivante.push(j)
        }
    file = suivante
  }
  return d
}

/** Toits d'arrivée d'une étape : ceux où se poser la valide. */
export const toitsBut = (toits: readonly Toit[], cible: Coordinate): number[] =>
  toits.flatMap((t, i) => (distanceToit(cible, t) <= RAYON_ETAPE ? [i] : []))

/** Pour chaque toit, le nombre minimal de sauts qui restent jusqu'aux `buts` (-1 : impossible). */
export function sautsRestants(adj: readonly number[][], buts: readonly number[]): number[] {
  const inverse: number[][] = adj.map(() => [])
  adj.forEach((js, i) => js.forEach((j) => inverse[j]!.push(i)))
  return distances(inverse, buts)
}

/**
 * Toits où poser un pot de moutarde : hors du plus court chemin, mais à un seul saut de détour
 * (aller au pot puis au but coûte exactement un saut de plus que le minimum).
 */
export function toitsAPots(adj: readonly number[][], depuis: number, buts: readonly number[]) {
  const aller = distances(adj, [depuis])
  const retour = sautsRestants(adj, buts)
  const min = Math.min(...buts.map((b) => aller[b]!).filter((d) => d >= 0))
  return adj.flatMap((_, j) =>
    aller[j]! > 0 && retour[j]! > 0 && aller[j]! + retour[j]! === min + 1 ? [j] : [],
  )
}

/** Altitude (m) de la chouette en vol : de la hauteur du départ à celle de l'arrivée, plus un arc. */
export const hauteurVol = (ha: number, hb: number, dist: number, k: number): number =>
  ha + (hb - ha) * k + Math.sin(Math.PI * k) * Math.max(6, dist * 0.4)

/** Un pigeon qui tourne en rond au-dessus des toits : centre, rayon (m), altitude (m), vitesse (rad/s), angle de départ. */
export interface Pigeon {
  c: Coordinate
  r: number
  z: number
  w: number
  a: number
}

/** Distance (m) en deçà de laquelle un pigeon percute la chouette, à l'horizontale et en altitude. */
export const RAYON_PIGEON = 8

/** Position [x, y] (EPSG:3857) d'un pigeon au temps t (s). */
export function pigeonEn(p: Pigeon, t: number): Coordinate {
  const a = p.a + p.w * t
  return [p.c[0]! + p.r * M * Math.cos(a), p.c[1]! + p.r * M * Math.sin(a)]
}

/** La chouette, en `pos` à l'altitude z, percute-t-elle le pigeon au temps t ? */
export function touche(p: Pigeon, t: number, pos: Coordinate, z: number): boolean {
  const [x, y] = pigeonEn(p, t)
  return Math.hypot(x! - pos[0]!, y! - pos[1]!) / M < RAYON_PIGEON && Math.abs(z - p.z) < 6
}

/** Pigeons lâchés à l'étape e (0 pour la première) : aucun pour s'échauffer, puis un, puis deux. */
export const pigeonsAEtape = (e: number): number => Math.min(2, e)

/**
 * Pigeons d'une étape (`nombre` au plus), qui tournent autour du milieu de sauts du plus court
 * chemin répartis le long de la route, à la hauteur où la chouette y passe ; ils coupent la
 * route deux fois par tour.
 */
export function pigeons(
  toits: readonly Toit[],
  depuis: number,
  chemin: readonly number[],
  nombre = 2,
  hasard: () => number = Math.random,
): Pigeon[] {
  const route = [depuis, ...chemin]
  const sauts = chemin.length
  const choisis = [
    ...new Set(
      Array.from({ length: nombre }, (_, j) => Math.floor((sauts * (j + 1)) / (nombre + 1))),
    ),
  ]
  return choisis
    .filter((k) => k < sauts)
    .map((k) => {
      const [ta, tb] = [toits[route[k]!]!, toits[route[k + 1]!]!]
      const [a, b] = [pointInterieur(ta), pointInterieur(tb)]
      const dist = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) / M
      return {
        c: [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2],
        r: 8 + hasard() * 6,
        z: hauteurVol(ta.h, tb.h, dist, 0.5) - 1,
        w: (hasard() < 0.5 ? -1 : 1) * (0.7 + hasard() * 0.3),
        a: hasard() * 2 * Math.PI,
      }
    })
}

/** Durée d'un saut (s). */
export const DUREE_SAUT = 0.7

/**
 * Avancement k (0 à 1) du saut de `de` à `vers` (hauteurs ha, hb) où la chouette percute un pigeon,
 * et indice i de ce pigeon, pour un saut qui part au temps t (s) ; null si elle passe sans encombre.
 */
export function collision(
  volee: readonly Pigeon[],
  t: number,
  de: Coordinate,
  vers: Coordinate,
  ha: number,
  hb: number,
): { k: number; i: number } | null {
  const dist = Math.hypot(vers[0]! - de[0]!, vers[1]! - de[1]!) / M
  for (let n = 1; n <= 30; n++) {
    const k = n / 30
    const pos = [de[0]! + (vers[0]! - de[0]!) * k, de[1]! + (vers[1]! - de[1]!) * k]
    const z = hauteurVol(ha, hb, dist, k)
    const i = volee.findIndex((p) => touche(p, t + k * DUREE_SAUT, pos, z))
    if (i >= 0) return { k, i }
  }
  return null
}
