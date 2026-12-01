import { describe, expect, it } from 'vitest'
import { PARCOURS } from '@/data/parcours'
import toitsJson from '@/data/toits.json'
import {
  ETAPES_TOITS,
  M,
  chargerToits,
  cheminMin,
  decalage,
  pointsEtape,
  portee,
  toitLePlusProche,
  toitSous,
} from '@/lib/toits'

const carre = (x: number, y: number, c: number, h: number): [number, number[]] => [
  h,
  [x, y, x + c, y, x + c, y + c, x, y + c, x, y],
]

describe('portee', () => {
  it('vaut 30 m à niveau, moins en montée, plus en descente, 70 m au plus', () => {
    expect(portee(0)).toBe(30)
    expect(portee(5)).toBe(20)
    expect(portee(20)).toBe(0)
    expect(portee(-10)).toBe(45)
    expect(portee(-40)).toBe(70)
  })
})

describe('pointsEtape', () => {
  it('donne 100 au chemin le plus court, 15 de moins par saut en trop, 20 au minimum', () => {
    expect(pointsEtape(3, 3)).toBe(100)
    expect(pointsEtape(5, 3)).toBe(70)
    expect(pointsEtape(20, 3)).toBe(20)
  })
})

describe('toitSous', () => {
  it('trouve le toit dessiné décalé vers le nord selon sa hauteur', () => {
    const toits = chargerToits([carre(0, 0, 100, 10)])
    expect(toitSous(toits, [50, 50])).toBe(0)
    expect(toitSous(toits, [50, 100 + decalage(10) - 1])).toBe(0)
    expect(toitSous(toits, [50, decalage(10) - 1])).toBe(-1)
  })
})

describe('cheminMin', () => {
  it('saute de proche en proche et refuse un mur trop haut', () => {
    const e = 20 * M // 20 m entre deux toits
    const c = 30 * M
    const toits = chargerToits([
      carre(0, 0, c, 10),
      carre(c + e, 0, c, 10),
      carre(2 * (c + e), 0, c, 40),
    ])
    const depuis = toitLePlusProche(toits, [0, 0])
    expect(cheminMin(toits, depuis, [c + e + c, 1])).toHaveLength(1)
    expect(cheminMin(toits, depuis, [2 * (c + e) + c, c])).toBeNull()
  })

  it('relie chaque étape du jeu à la suivante par les toits de Dijon', () => {
    const toits = chargerToits(toitsJson.toits as [number, number[]][])
    let depuis = toitLePlusProche(toits, PARCOURS[0]!.p)
    const inatteignables: string[] = []
    for (const etape of PARCOURS.slice(1, 1 + ETAPES_TOITS)) {
      const chemin = cheminMin(toits, depuis, etape.p)
      if (!chemin) inatteignables.push(etape.nom)
      depuis = chemin?.[chemin.length - 1] ?? depuis
    }
    expect(inatteignables).toEqual([])
  })
})
