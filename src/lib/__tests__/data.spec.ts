import { describe, expect, it } from 'vitest'
import { TRESORS } from '@/data/tresors'
import { PARCOURS } from '@/data/parcours'
import { distanceMeters, LL } from '@/lib/geo'
import { commonsFile, commonsPage, photoSources } from '@/lib/photos'

const DIJON = LL(47.3222, 5.0415)
const all = [...TRESORS, ...PARCOURS]

describe('données des lieux', () => {
  it('a des identifiants uniques par jeu', () => {
    expect(new Set(TRESORS.map((t) => t.id)).size).toBe(TRESORS.length)
    expect(new Set(PARCOURS.map((e) => e.id)).size).toBe(PARCOURS.length)
  })
  it.each(all.map((l) => [l.nom, l] as const))('%s est à moins de 5 km du centre', (_, lieu) => {
    expect(distanceMeters(lieu.p, DIJON)).toBeLessThan(5000)
  })
  it.each(all.map((l) => [l.nom, l] as const))(
    '%s : photo créditée (auteur, licence)',
    (_, lieu) => {
      expect(lieu.credit).toMatch(/^.+, (CC BY|domaine public)/)
    },
  )
  it.each(TRESORS.map((t) => [t.nom, t] as const))('%s : histoire et anecdotes', (_, t) => {
    expect(t.txt.length).toBeGreaterThan(60)
    expect(t.facts.length).toBeGreaterThanOrEqual(2)
  })
  it('a au moins 5 trésors pour une partie', () => expect(TRESORS.length).toBeGreaterThanOrEqual(5))
})

describe('photos', () => {
  const ref = {
    id: 'chouette',
    photo: 'La Chouette ("The Owl") at Notre Dame de Dijon.JPG',
    credit: 'x',
  }
  it('essaie la photo locale avant Wikimedia Commons', () => {
    expect(photoSources(ref, '/geochouette/')).toEqual([
      '/geochouette/photos/chouette.jpg',
      commonsFile(ref.photo),
    ])
  })
  it('encode les noms de fichiers Commons', () => {
    expect(commonsFile(ref.photo)).toContain(
      'La_Chouette_(%22The_Owl%22)_at_Notre_Dame_de_Dijon.JPG',
    )
    expect(commonsPage(ref.photo)).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
  })
})
