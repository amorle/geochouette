import { fromLonLat, toLonLat } from 'ol/proj'
import { getDistance } from 'ol/sphere'
import type { Coordinate } from 'ol/coordinate'

/** Latitude / longitude (WGS84) vers EPSG:3857. */
export const LL = (lat: number, lon: number): Coordinate => fromLonLat([lon, lat])

/** Distance géodésique en mètres entre deux coordonnées EPSG:3857. */
export const distanceMeters = (a: Coordinate, b: Coordinate): number =>
  getDistance(toLonLat(a), toLonLat(b))

/** Décale une coordonnée EPSG:3857 de dLon / dLat degrés. */
export const offsetDegrees = (p: Coordinate, dLon: number, dLat: number): Coordinate => {
  const [lon = 0, lat = 0] = toLonLat(p)
  return fromLonLat([lon + dLon, lat + dLat])
}

/** 0 = mayonnaise … 4 = extra-forte, 5 = trouvé. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4 | 5

/** Niveau de « piquant » selon la distance au trésor et son rayon de trouvaille. */
export function heatLevel(distance: number, radius: number): HeatLevel {
  if (distance <= radius) return 5
  if (distance <= Math.max(radius * 2.2, 100)) return 4
  if (distance <= 220) return 3
  if (distance <= 450) return 2
  if (distance <= 900) return 1
  return 0
}

export type Trend = 'chaud' | 'froid' | 'pareil'

/** Compare la distance actuelle à la précédente (tolérance de 5 m). */
export function trend(previous: number | null, current: number): Trend | null {
  if (previous === null) return null
  if (current < previous - 5) return 'chaud'
  if (current > previous + 5) return 'froid'
  return 'pareil'
}
