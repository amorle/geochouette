import type { Coordinate } from 'ol/coordinate'
import { distanceMeters } from '@/lib/geo'

/** Vitesse de marche touristique (m/min, ≈ 4,5 km/h). */
export const MARCHE_M_PAR_MIN = 75
/** Facteur de détour des rues par rapport au vol d'oiseau. */
export const DETOUR = 1.3
/** Temps passé à chaque arrêt (minutes). */
export const MINUTES_PAR_ARRET = 6

const longueur = (pts: Coordinate[], ordre: number[]): number =>
  ordre.slice(1).reduce((s, k, i) => s + distanceMeters(pts[ordre[i]!]!, pts[k]!), 0)

/**
 * Ordre de visite le plus court (chemin ouvert) partant de `depart` :
 * plus proche voisin, puis améliorations 2-opt jusqu'à stabilité.
 * ponytail: distances à vol d'oiseau ; un calcul piéton réel demanderait un service d'itinéraire.
 */
export function ordreOptimal(pts: Coordinate[], depart = 0): number[] {
  const reste = new Set(pts.keys())
  reste.delete(depart)
  const ordre = [depart]
  while (reste.size) {
    const der = pts[ordre[ordre.length - 1]!]!
    let best = -1
    for (const k of reste)
      if (best < 0 || distanceMeters(der, pts[k]!) < distanceMeters(der, pts[best]!)) best = k
    ordre.push(best)
    reste.delete(best)
  }
  for (let mieux = true; mieux;) {
    mieux = false
    for (let i = 1; i < ordre.length - 1; i++)
      for (let j = i + 1; j < ordre.length; j++) {
        const essai = [
          ...ordre.slice(0, i),
          ...ordre.slice(i, j + 1).reverse(),
          ...ordre.slice(j + 1),
        ]
        if (longueur(pts, essai) < longueur(pts, ordre) - 0.01) {
          ordre.splice(0, ordre.length, ...essai)
          mieux = true
        }
      }
  }
  return ordre
}

/** Distance à pied estimée (m) et durée totale (min, marche + arrêts) d'un parcours ordonné. */
export function bilanVisite(
  pts: Coordinate[],
  ordre: number[],
): { metres: number; minutes: number } {
  const metres = Math.round(longueur(pts, ordre) * DETOUR)
  return {
    metres,
    minutes: Math.round(metres / MARCHE_M_PAR_MIN + ordre.length * MINUTES_PAR_ARRET),
  }
}
