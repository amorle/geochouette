/**
 * Caméra 3D de « De toit en toit » : vue orthographique inclinée au-dessus de la carte OpenLayers.
 *
 * OpenLayers dessine la carte « à plat » (rotation comprise). La caméra écrase verticalement ce
 * plan autour de son centre (cos de l'inclinaison) et soulève chaque point de sa hauteur
 * (sin de l'inclinaison) : c'est une projection orthographique exacte, que le fond de carte suit
 * par un simple `scaleY` CSS.
 */

/** Inclinaison de la caméra depuis la verticale (radians). */
export const INCLINAISON = (52 * Math.PI) / 180

export interface Camera {
  /** Ordonnée (px) du centre de la carte, axe de l'écrasement. */
  cy: number
  cos: number
  sin: number
  /** Pixels par mètre au sol. */
  ppm: number
}

export const camera = (cy: number, ppm: number, inclinaison = INCLINAISON): Camera => ({
  cy,
  ppm,
  cos: Math.cos(inclinaison),
  sin: Math.sin(inclinaison),
})

/** Pixel à l'écran d'un point de la carte à plat (x, y) situé à z mètres de hauteur. */
export const versEcran = (c: Camera, x: number, y: number, z: number): [number, number] => [
  x,
  c.cy + (y - c.cy) * c.cos - z * c.ppm * c.sin,
]

/** Pixel de la carte à plat sous un point de l'écran situé à z mètres de hauteur. */
export const depuisEcran = (c: Camera, sx: number, sy: number, z: number): [number, number] => [
  sx,
  c.cy + (sy - c.cy + z * c.ppm * c.sin) / c.cos,
]

/** Double de l'aire signée d'un anneau plat [x0, y0, x1, y1…] (axe y vers le bas). */
export function aire2(ring: readonly number[]): number {
  let s = 0
  for (let i = 0; i < ring.length - 2; i += 2)
    s += ring[i]! * ring[i + 3]! - ring[i + 2]! * ring[i + 1]!
  return s
}

/** Normale sortante unitaire du côté a→b d'un anneau dont l'aire signée a le signe `sens`. */
export function normale(ax: number, ay: number, bx: number, by: number, sens: number) {
  const l = Math.hypot(bx - ax, by - ay) || 1
  return sens > 0 ? [(by - ay) / l, (ax - bx) / l] : [(ay - by) / l, (bx - ax) / l]
}

/** Point dans un anneau plat (règle pair-impair). */
export function dedans(x: number, y: number, ring: readonly number[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [ring[i]!, ring[i + 1]!, ring[j]!, ring[j + 1]!]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/**
 * Vecteur de la carte (dx, dy en unités, y vers le nord) en pixels à plat (y vers le bas) pour une
 * rotation OpenLayers r. La matrice est sa propre inverse : elle sert aussi dans l'autre sens.
 */
export const tourner = (dx: number, dy: number, r: number): [number, number] => [
  dx * Math.cos(r) + dy * Math.sin(r),
  dx * Math.sin(r) - dy * Math.cos(r),
]

/** Rotation de la vue qui place la direction (dx, dy) droit devant (en haut de l'écran). */
export const rotationVers = (dx: number, dy: number): number => Math.atan2(dy, dx) - Math.PI / 2

/** La rotation équivalente à `cible` la plus proche de `actuelle` (pas de tour complet). */
export function rotationProche(actuelle: number, cible: number): number {
  const d = (((cible - actuelle) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)
  return actuelle + d - Math.PI
}

/** Anneau plat convexe (à de petits décrochements près, moins de 2 % de la longueur des côtés). */
export function convexe(ring: readonly number[]): boolean {
  const n = ring.length / 2 - 1
  let signe = 0
  for (let k = 0; k < n; k++) {
    const [a, b, c] = [k, (k + 1) % n, (k + 2) % n].map((j) => [ring[2 * j]!, ring[2 * j + 1]!])
    const [ux, uy, vx, vy] = [b![0]! - a![0]!, b![1]! - a![1]!, c![0]! - b![0]!, c![1]! - b![1]!]
    const z = ux * vy - uy * vx
    if (Math.abs(z) < 0.02 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) continue
    if (signe && Math.sign(z) !== signe) return false
    signe = Math.sign(z)
  }
  return true
}
