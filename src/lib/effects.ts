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

/** Motif des tuiles vernissées bourguignonnes, rendu en data URL pour un bandeau décoratif. */
export function tuilesPattern(): string {
  const canvas = document.createElement('canvas')
  const w = 36
  const h = 18
  canvas.width = w * 2
  canvas.height = h * 2
  const g = canvas.getContext('2d')
  if (!g) return ''
  g.scale(2, 2)
  g.fillStyle = '#b4472a'
  g.fillRect(0, 0, w, h)
  const lozenge = (cx: number, cy: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(cx, cy - h / 2)
    g.lineTo(cx + w / 4, cy)
    g.lineTo(cx, cy + h / 2)
    g.lineTo(cx - w / 4, cy)
    g.closePath()
    g.fill()
  }
  lozenge(w / 4, h / 2, '#e0a300')
  lozenge((3 * w) / 4, h / 2, '#2f6b4f')
  for (const [x, y] of [
    [0, 0],
    [w / 2, 0],
    [w, 0],
    [0, h],
    [w / 2, h],
    [w, h],
  ] as const)
    lozenge(x, y, '#1c1c1c')
  return canvas.toDataURL()
}
