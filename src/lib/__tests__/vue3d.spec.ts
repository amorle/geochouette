import { describe, expect, it } from 'vitest'
import {
  aire2,
  camera,
  convexe,
  depuisEcran,
  normale,
  rotationProche,
  rotationVers,
  tourner,
  versEcran,
} from '@/lib/vue3d'

describe('caméra', () => {
  const c = camera(400, 2)

  it('écrase le sol autour du centre et soulève les points en hauteur', () => {
    expect(versEcran(c, 10, 400, 0)).toEqual([10, 400])
    const [, sol] = versEcran(c, 10, 500, 0)
    const [, toit] = versEcran(c, 10, 500, 20)
    expect(sol).toBeLessThan(500)
    expect(toit).toBeCloseTo(sol - 20 * 2 * c.sin)
  })

  it('retrouve le point à plat sous un pixel, à la bonne hauteur', () => {
    const [x, y] = versEcran(c, 123, 456, 17)
    const [px, py] = depuisEcran(c, x, y, 17)
    expect(px).toBeCloseTo(123)
    expect(py).toBeCloseTo(456)
  })
})

describe('normale', () => {
  it('pointe vers l’extérieur quel que soit le sens de l’anneau', () => {
    const carre = [0, 0, 10, 0, 10, 10, 0, 10, 0, 0]
    // Côté du bas (y = 10, vers le bas de l’écran) : normale (0, 1).
    expect(normale(10, 10, 0, 10, Math.sign(aire2(carre)))).toEqual([0, 1])
    const inverse = [0, 0, 0, 10, 10, 10, 10, 0, 0, 0]
    expect(normale(0, 10, 10, 10, Math.sign(aire2(inverse)))).toEqual([0, 1])
  })
})

describe('rotation', () => {
  it('place la direction voulue en haut de l’écran', () => {
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [-3, -4],
    ] as const) {
      const [sx, sy] = tourner(dx, dy, rotationVers(dx, dy))
      expect(sx).toBeCloseTo(0)
      expect(sy).toBeLessThan(0)
    }
  })

  it('tourne par le plus court chemin', () => {
    expect(rotationProche(0.1, 2 * Math.PI)).toBeCloseTo(0)
    expect(rotationProche(3, -3)).toBeCloseTo(2 * Math.PI - 3)
  })
})

describe('convexe', () => {
  it('distingue un rectangle d’un L', () => {
    expect(convexe([0, 0, 10, 0, 10, 5, 0, 5, 0, 0])).toBe(true)
    expect(convexe([0, 0, 10, 0, 10, 2, 2, 2, 2, 10, 0, 10, 0, 0])).toBe(false)
  })
})
