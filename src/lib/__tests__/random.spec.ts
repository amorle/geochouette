import { describe, expect, it } from 'vitest'
import { shuffle } from '@/lib/random'

describe('shuffle', () => {
  it('conserve les éléments sans modifier la source', () => {
    const src = [1, 2, 3, 4, 5]
    const out = shuffle(src)
    expect(out.slice().sort()).toEqual(src)
    expect(src).toEqual([1, 2, 3, 4, 5])
  })
  it('est déterministe avec un générateur fixe', () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1])
  })
})
