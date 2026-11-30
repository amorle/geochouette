import { describe, expect, it } from 'vitest'
import { LL, distanceMeters, heatLevel, offsetDegrees, trend } from '@/lib/geo'

describe('heatLevel', () => {
  it('renvoie 5 dans le rayon du trésor', () => {
    expect(heatLevel(0, 45)).toBe(5)
    expect(heatLevel(45, 45)).toBe(5)
  })
  it('gradue le piquant avec la distance', () => {
    expect(heatLevel(80, 45)).toBe(4)
    expect(heatLevel(200, 45)).toBe(3)
    expect(heatLevel(400, 45)).toBe(2)
    expect(heatLevel(800, 45)).toBe(1)
    expect(heatLevel(5000, 45)).toBe(0)
  })
  it('élargit la zone « extra-forte » pour les grands trésors (lac)', () => {
    expect(heatLevel(700, 350)).toBe(4)
  })
})

describe('trend', () => {
  it('ne dit rien au premier essai', () => expect(trend(null, 100)).toBeNull())
  it('détecte chaud, froid et pareil', () => {
    expect(trend(500, 300)).toBe('chaud')
    expect(trend(300, 500)).toBe('froid')
    expect(trend(300, 303)).toBe('pareil')
  })
})

describe('distances', () => {
  it('mesure environ 780 m entre la place Darcy et Notre-Dame', () => {
    const d = distanceMeters(LL(47.32418, 5.03293), LL(47.32265, 5.04153))
    expect(d).toBeGreaterThan(600)
    expect(d).toBeLessThan(800)
  })
  it('décale une coordonnée en degrés', () => {
    const p = LL(47.32, 5.04)
    expect(distanceMeters(p, offsetDegrees(p, 0, 0.001))).toBeCloseTo(111, 0)
  })
})
