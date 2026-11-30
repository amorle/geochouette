/** Découpe d'une image en briques LEGO (logique pure, testée). */

export interface Brique {
  x: number
  y: number
  /** Longueur en tenons (1 à `max`). */
  len: number
  couleur: string
}

/**
 * Grille de couleurs à partir de pixels RGBA : chaque cellule moyenne un bloc de `k`×`k` pixels
 * (les pixels font donc `largeur·k` × `hauteur·k`). Cellule couverte à moins de moitié → null,
 * sinon la couleur de la palette la plus proche de la couleur moyenne.
 */
export function grilleDepuisPixels(
  data: ArrayLike<number>,
  largeur: number,
  hauteur: number,
  palette: [number, number, number][],
  k = 1,
): (string | null)[][] {
  const grille: (string | null)[][] = []
  for (let y = 0; y < hauteur; y++) {
    const ligne: (string | null)[] = []
    for (let x = 0; x < largeur; x++) {
      let a = 0
      const rgb = [0, 0, 0]
      for (let j = 0; j < k; j++) {
        for (let i = 0; i < k; i++) {
          const p = ((y * k + j) * largeur * k + x * k + i) * 4
          const alpha = data[p + 3]!
          a += alpha
          for (let c = 0; c < 3; c++) rgb[c]! += data[p + c]! * alpha
        }
      }
      if (a / (k * k) < 128) {
        ligne.push(null)
        continue
      }
      const moy = rgb.map((v) => v / a)
      let meilleur = palette[0]!
      let d2 = Infinity
      for (const c of palette) {
        const d = (c[0] - moy[0]!) ** 2 + (c[1] - moy[1]!) ** 2 + (c[2] - moy[2]!) ** 2
        if (d < d2) [d2, meilleur] = [d, c]
      }
      ligne.push(`rgb(${meilleur.join(',')})`)
    }
    grille.push(ligne)
  }
  return grille
}

/** Regroupe chaque suite horizontale de cellules de même couleur en briques de `max` tenons au plus. */
export function enBriques(grille: (string | null)[][], max = 4): Brique[] {
  const briques: Brique[] = []
  grille.forEach((ligne, y) => {
    let x = 0
    while (x < ligne.length) {
      const couleur = ligne[x]
      if (!couleur) {
        x++
        continue
      }
      // Joints décalés d'une rangée à l'autre (appareil en quinconce, comme un vrai mur LEGO).
      const decalage = y % 2 ? max / 2 : 0
      let len = 1
      while ((x + len + decalage) % max !== 0 && ligne[x + len] === couleur) len++
      briques.push({ x, y, len, couleur })
      x += len
    }
  })
  return briques
}
