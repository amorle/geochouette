import { describe, expect, it } from 'vitest'
import { enBriques, grilleDepuisPixels } from '@/lib/lego'

describe('grilleDepuisPixels', () => {
  it('ignore le transparent et ramène à la couleur la plus proche', () => {
    const px = [0, 0, 0, 0, 10, 170, 160, 255, 40, 40, 50, 255]
    expect(
      grilleDepuisPixels(px, 3, 1, [
        [0, 178, 169],
        [29, 37, 45],
      ]),
    ).toEqual([[null, 'rgb(0,178,169)', 'rgb(29,37,45)']])
  })
  it('moyenne des blocs k×k : couverte à moitié au moins pour avoir une brique', () => {
    const plein = [0, 178, 169, 255]
    const vide = [0, 0, 0, 0]
    // 2 cellules de 2×2 pixels : la première couverte à 3/4, la seconde à 1/4
    const px = [...plein, ...plein, ...plein, ...vide, ...plein, ...vide, ...vide, ...vide].flat()
    expect(grilleDepuisPixels(px, 2, 1, [[0, 178, 169]], 2)).toEqual([['rgb(0,178,169)', null]])
  })
})

describe('enBriques', () => {
  it('coupe les suites de même couleur en briques de 4 au plus', () => {
    const a = 'a'
    const b = 'b'
    expect(enBriques([[a, a, a, a, a, null, b, a]])).toEqual([
      { x: 0, y: 0, len: 4, couleur: a },
      { x: 4, y: 0, len: 1, couleur: a },
      { x: 6, y: 0, len: 1, couleur: b },
      { x: 7, y: 0, len: 1, couleur: a },
    ])
  })
  it('décale les joints une rangée sur deux', () => {
    const a = 'a'
    const lens = (y: number) =>
      enBriques([Array(8).fill(a), Array(8).fill(a)])
        .filter((b) => b.y === y)
        .map((b) => b.len)
    expect(lens(0)).toEqual([4, 4])
    expect(lens(1)).toEqual([2, 4, 2])
  })
})
