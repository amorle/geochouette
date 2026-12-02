import { describe, expect, it } from 'vitest'
import { PARCOURS } from '@/data/parcours'
import toitsJson from '@/data/toits.json'
import {
  ETAPES_TOITS,
  M,
  chargerToits,
  collision,
  cheminMin,
  distances,
  graphe,
  hauteurVol,
  pigeonEn,
  pigeons,
  pigeonsAEtape,
  pointInterieur,
  pointsEtape,
  portee,
  toitLePlusProche,
  sautsRestants,
  toitsAPots,
  toitsBut,
  touche,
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

  it('compte 10 points par pot et pardonne le détour pris pour le ramasser', () => {
    expect(pointsEtape(3, 3, 0, 2)).toBe(80)
    expect(pointsEtape(4, 3, 1, 2)).toBe(90)
    expect(pointsEtape(5, 3, 2, 2)).toBe(100)
    expect(pointsEtape(6, 3, 2, 2)).toBe(85)
  })
})

describe('pointInterieur', () => {
  it('donne un point dans l’emprise, même en L', () => {
    const [t] = chargerToits([[5, [0, 0, 100, 0, 100, 20, 20, 20, 20, 100, 0, 100, 0, 0]]])
    const [x, y] = pointInterieur(t!)
    expect(x! < 20 || y! < 20).toBe(true)
  })
})

describe('toitsAPots', () => {
  it('pose les pots à un saut de détour, hors du plus court chemin', () => {
    // 0 → 1 → 2 en ligne, 3 accroché à 1 et à 2 (détour d’un saut), 4 isolé.
    const adj = [[1], [0, 2, 3], [1, 3], [1, 2], []]
    expect(distances(adj, [0])).toEqual([0, 1, 2, 2, -1])
    expect(toitsAPots(adj, 0, [2])).toEqual([3])
  })

  it('compte les sauts qui restent jusqu’au but, dans le sens des sauts possibles', () => {
    // 0 peut sauter sur 1 mais pas l’inverse (mur trop haut).
    expect(sautsRestants([[1], [2], [], []], [2])).toEqual([2, 1, 0, -1])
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

  it('trouve des pots de moutarde à placer à chaque étape', () => {
    const toits = chargerToits(toitsJson.toits as [number, number[]][])
    const adj = graphe(toits)
    let depuis = toitLePlusProche(toits, PARCOURS[0]!.p)
    const sansPot: string[] = []
    for (const etape of PARCOURS.slice(1, 1 + ETAPES_TOITS)) {
      const buts = toitsBut(toits, etape.p)
      if (!toitsAPots(adj, depuis, buts).length) sansPot.push(etape.nom)
      const chemin = cheminMin(toits, depuis, etape.p)!
      depuis = chemin[chemin.length - 1]!
    }
    expect(sansPot).toEqual([])
  })
})

/** Six toits carrés de 40 alignés tous les 100 : centres en 20, 120… 520. */
const TOITS_LIGNE = chargerToits([0, 1, 2, 3, 4, 5].map((k) => carre(100 * k, 0, 40, 10)))

describe('pigeons', () => {
  const toits = chargerToits([
    [10, [0, 0, 40, 0, 40, 40, 0, 40, 0, 0]],
    [20, [100, 0, 140, 0, 140, 40, 100, 40, 100, 0]],
  ])

  it('tournent autour du milieu du saut, à la hauteur de la chouette', () => {
    const [p, ...autres] = pigeons(toits, 0, [1], 2, () => 0.5)
    expect(autres).toEqual([])
    expect(p!.c[0]).toBeCloseTo(70)
    expect(p!.z).toBeCloseTo(hauteurVol(10, 20, 100 / M, 0.5) - 1)
    const [x, y] = pigeonEn(p!, 0)
    expect(Math.hypot(x! - 70, y! - 20) / M).toBeCloseTo(p!.r)
  })

  it('percutent la chouette qui passe à leur hauteur, pas au-dessus', () => {
    const [p] = pigeons(toits, 0, [1], 2, () => 0.5)
    const pos = pigeonEn(p!, 3)
    expect(touche(p!, 3, pos, p!.z + 2)).toBe(true)
    expect(touche(p!, 3, pos, p!.z + 10)).toBe(false)
    expect(touche(p!, 3, [pos[0]! + 10 * M, pos[1]!], p!.z)).toBe(false)
  })

  it('croisent un saut selon le moment où il part', () => {
    // Pigeon immobile au milieu du saut, à l’altitude du haut de l’arc.
    const p = { c: [70, 20], r: 0, z: hauteurVol(10, 20, 100 / M, 0.5), w: 0, a: 0 }
    const loin = { ...p, c: [70, 400] }
    const choc = collision([loin, p], 0, [20, 20], [120, 20], 10, 20)
    expect(choc!.i).toBe(1)
    expect(choc!.k).toBeGreaterThan(0.35)
    expect(choc!.k).toBeLessThanOrEqual(0.5)
    expect(collision([loin], 0, [20, 20], [120, 20], 10, 20)).toBeNull()
  })

  it('arrivent peu à peu : aucun à la première étape, puis un, puis deux répartis sur la route', () => {
    expect([0, 1, 2, 4].map(pigeonsAEtape)).toEqual([0, 1, 2, 2])
    expect(pigeons(toits, 0, [1], 0)).toEqual([])
    const route = TOITS_LIGNE.map((_, i) => i).slice(1)
    const centres = pigeons(TOITS_LIGNE, 0, route, 2, () => 0.5).map((p) => p.c[0])
    expect(centres).toEqual([170, 370])
    expect(pigeons(TOITS_LIGNE, 0, route, 1, () => 0.5).map((p) => p.c[0])).toEqual([270])
  })

  it('volent sur la trajectoire de la chouette : arc au-dessus des deux toits', () => {
    expect(hauteurVol(10, 20, 30, 0)).toBe(10)
    expect(hauteurVol(10, 20, 30, 1)).toBeCloseTo(20)
    expect(hauteurVol(10, 20, 30, 0.5)).toBeCloseTo(27)
  })
})
