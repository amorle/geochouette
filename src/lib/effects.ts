/** Effets visuels plein écran (gouttes de moutarde, gros titre), sans dépendance. */

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function burst(count = 26): void {
  if (reducedMotion()) return
  const colors = ['#e0a300', '#f2d36b', '#b4472a', '#fff3c4']
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('div')
    drop.className = 'fx-drop'
    const angle = Math.random() * Math.PI * 2
    const radius = 90 + Math.random() * 180
    drop.style.setProperty('--dx', `${Math.cos(angle) * radius}px`)
    drop.style.setProperty('--dy', `${Math.sin(angle) * radius}px`)
    drop.style.setProperty('--r', `${Math.random() * 720 - 360}deg`)
    drop.style.background = colors[i % colors.length] ?? '#e0a300'
    document.body.append(drop)
    window.setTimeout(() => drop.remove(), 1200)
  }
}

export function bigText(text: string): void {
  const div = document.createElement('div')
  div.className = 'fx-big'
  div.textContent = text
  document.body.append(div)
  window.setTimeout(() => div.remove(), 1500)
}

export function shake(elements: (HTMLElement | null | undefined)[], big = false): void {
  for (const node of elements) {
    if (!node) continue
    node.classList.remove('fx-shake', 'fx-shake-big')
    void node.offsetWidth
    node.classList.add(big ? 'fx-shake-big' : 'fx-shake')
    window.setTimeout(() => node.classList.remove('fx-shake', 'fx-shake-big'), 1000)
  }
}

/** Dimensions (px CSS) d'une période du motif de tuiles vernissées. */
const TUILE = { l: 12, h: 5 }
const RANGS = 7
const PERIODE = 10

/**
 * Motif des toits de tuiles vernissées bourguignons (Hospices de Beaune, hôtel Aubriot) :
 * rangs décalés de petites tuiles à bout arrondi, losanges concentriques jaune / vert / brun sur
 * fond de terre cuite. Rendu en data URL, à répéter horizontalement sur `largeur` × `hauteur`.
 */
export function tuilesPattern(): { url: string; largeur: number; hauteur: number } {
  const largeur = PERIODE * TUILE.l
  const hauteur = RANGS * TUILE.h
  const dpr = Math.max(2, Math.ceil(window.devicePixelRatio || 1))
  const canvas = document.createElement('canvas')
  canvas.width = largeur * dpr
  canvas.height = hauteur * dpr
  const g = canvas.getContext('2d')
  if (!g) return { url: '', largeur, hauteur }
  g.scale(dpr, dpr)

  // Deux losanges par période, aux couleurs inversées ; au-delà, la terre cuite.
  const anneaux = [
    ['#e3ac24', '#2f6b4f', '#3a2418'],
    ['#2f6b4f', '#e3ac24', '#3a2418'],
  ]
  const couleur = (x: number, rang: number) => {
    for (const [k, cx] of [PERIODE / 4, (3 * PERIODE) / 4].entries()) {
      // Distance « en losange » au centre du motif (les rangs sont décalés d’une demi-tuile).
      const dx = Math.abs(((x - cx + PERIODE * 1.5) % PERIODE) - PERIODE / 2)
      const d = Math.round(dx + Math.abs(rang - (RANGS - 1) / 2) / 2)
      if (d < 3) return anneaux[k]![d]!
    }
    return '#a4472b'
  }

  // Les rangs du bas d'abord : chaque rang recouvre la tête des tuiles du rang suivant.
  for (let rang = RANGS - 1; rang >= 0; rang--) {
    const decal = (rang % 2) / 2
    for (let c = -1; c <= PERIODE; c++) {
      const x = (c + decal) * TUILE.l
      const haut = (rang - 1) * TUILE.h
      const bas = (rang + 1) * TUILE.h
      const base = couleur(c + decal + 0.5, rang)
      const vernis = g.createLinearGradient(0, rang * TUILE.h, 0, bas)
      vernis.addColorStop(0, base)
      vernis.addColorStop(0.55, base)
      vernis.addColorStop(1, 'rgb(0 0 0 / 0.35)')
      g.beginPath()
      g.roundRect(x + 0.4, haut, TUILE.l - 0.8, bas - haut, [0, 0, TUILE.l / 2, TUILE.l / 2])
      g.fillStyle = base
      g.fill()
      g.fillStyle = vernis
      g.fill()
      g.strokeStyle = 'rgb(0 0 0 / 0.35)'
      g.lineWidth = 0.6
      g.stroke()
      // reflet de l'émail
      g.fillStyle = 'rgb(255 255 255 / 0.32)'
      g.beginPath()
      g.ellipse(
        x + TUILE.l * 0.38,
        rang * TUILE.h + TUILE.h * 0.35,
        TUILE.l * 0.2,
        TUILE.h * 0.16,
        -0.3,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
  }
  return { url: canvas.toDataURL(), largeur, hauteur }
}
