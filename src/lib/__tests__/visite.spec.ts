import { describe, expect, it } from 'vitest'
import { LL } from '@/lib/geo'
import { bilanVisite, ordreOptimal } from '@/lib/visite'
import { PARCOURS } from '@/data/parcours'

describe('ordreOptimal', () => {
  it('suit une ligne de points mélangés sans revenir en arrière', () => {
    const pts = [0, 3, 1, 4, 2].map((k) => LL(47.32, 5.03 + k * 0.002))
    expect(ordreOptimal(pts, 0)).toEqual([0, 2, 4, 1, 3])
  })

  it('passe une seule fois par chaque étape du parcours, départ en tête', () => {
    const ordre = ordreOptimal(PARCOURS.map((e) => e.p))
    expect(ordre[0]).toBe(0)
    expect([...ordre].sort((a, b) => a - b)).toEqual([...PARCOURS.keys()])
  })

  it('fait plus court que l’ordre du jeu', () => {
    const pts = PARCOURS.map((e) => e.p)
    const opti = bilanVisite(pts, ordreOptimal(pts))
    expect(opti.metres).toBeLessThan(bilanVisite(pts, [...pts.keys()]).metres)
    expect(opti.minutes).toBeGreaterThan(60)
    expect(opti.minutes).toBeLessThan(150)
  })
})
