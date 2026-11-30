import { describe, expect, it } from 'vitest'
import { chaseDuration, chasePoints, finalScore, nezPoints, pigeonCount } from '@/lib/scoring'

describe('Ça monte au nez', () => {
  it('donne 100 au premier essai et retire 10 par essai', () => {
    expect(nezPoints(1, true)).toBe(100)
    expect(nezPoints(4, true)).toBe(70)
  })
  it('garde un minimum de 10 points et 0 si non trouvé', () => {
    expect(nezPoints(10, true)).toBe(10)
    expect(nezPoints(10, false)).toBe(0)
  })
})

describe('Sauve la chouette', () => {
  it('raccourcit le compte à rebours sans descendre sous 1,7 s', () => {
    expect(chaseDuration(1)).toBeCloseTo(4.2)
    expect(chaseDuration(11)).toBeCloseTo(1.8)
    expect(chaseDuration(30)).toBe(1.7)
  })
  it('donne de 100 à 40 points selon la rapidité', () => {
    expect(chasePoints(0, 4)).toBe(100)
    expect(chasePoints(4, 4)).toBe(40)
    expect(chasePoints(9, 4)).toBe(40)
  })
  it('ajoute des pigeons au fil du parcours', () => {
    expect([1, 2, 3, 6, 7, 11].map(pigeonCount)).toEqual([0, 0, 1, 1, 2, 2])
  })
})

describe('finalScore', () => {
  it('compte les manches manquées comme 0', () => {
    expect(finalScore([100, 80], 4)).toBe(45)
  })
  it('reste entre 0 et 100', () => {
    expect(finalScore([], 0)).toBe(0)
    expect(finalScore([100, 100], 2)).toBe(100)
  })
})
