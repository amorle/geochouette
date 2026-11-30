<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { enBriques, grilleDepuisPixels, type Brique } from '@/lib/lego'
import { prechargerPhoto } from '@/lib/photos'
import { TRESORS } from '@/data/tresors'
import { PARCOURS } from '@/data/parcours'

const emit = defineEmits<{ done: [] }>()

/** Tenons sur le diamètre du rond. */
const N = 30
/** Rangées : une brique LEGO est 1,2 fois plus haute qu'un pas de tenon. */
const M = Math.round(N / 1.2)
const LOGO = `${import.meta.env.BASE_URL}logo_atolcd_tagline_square_rvb.svg`
/** Dans le viewBox 660×660 du logo : carré qui entoure le rond, boîte du texte. */
const ROND = { x: 200, y: 96, cote: 260 }
const TEXTE = { x: 132, y: 411, l: 396, h: 152 }
/** Hauteur de l'ensemble, du haut du rond au bas du texte. */
const HAUTEUR = TEXTE.y + TEXTE.h - ROND.y
/** Le SVG est rastérisé 4 fois plus grand pour que le texte reste net une fois agrandi. */
const ECHELLE = 4
/** Sur-échantillonnage : chaque case de la grille moyenne K×K pixels. */
const K = 8
/** Fondu d'apparition du texte (ms). */
const FONDU_TEXTE = 700
const TEAL = [0, 178, 169] as const
/** Durée de la chute d'une brique (ms). */
const CHUTE = 520
/**
 * Le logo complet reste affiché ce temps (ms), puis on passe à la suite, que le préchargement
 * des photos soit fini ou non : il continue en arrière-plan.
 */
const AFFICHAGE = 2000
/** Au-delà, on renonce à l'intro si le logo n'a pas pu être chargé (ms). */
const DELAI_LOGO = 3000

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const sortie = ref(false)
const timers: number[] = []
const apres = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
let raf = 0

function finir() {
  if (sortie.value) return
  sortie.value = true
  apres(450, () => emit('done'))
}

/** Charge le logo et échantillonne son rond sur une grille N×M. */
async function chargerLogo() {
  // Le SVG a une taille en %, que certains navigateurs ne savent pas dessiner : on la fixe.
  const svg = (await (await fetch(LOGO)).text()).replace(
    /width="100%" height="100%"/,
    `width="${660 * ECHELLE}" height="${660 * ECHELLE}"`,
  )
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const ctx = Object.assign(document.createElement('canvas'), {
      width: N * K,
      height: M * K,
    }).getContext('2d', { willReadFrequently: true })!
    const c = ROND.cote * ECHELLE
    ctx.drawImage(img, ROND.x * ECHELLE, ROND.y * ECHELLE, c, c, 0, 0, N * K, M * K)
    const grille = grilleDepuisPixels(
      ctx.getImageData(0, 0, N * K, M * K).data,
      N,
      M,
      [[...TEAL]],
      K,
    )
    return { img, grille }
  } finally {
    URL.revokeObjectURL(url)
  }
}

const teinte = (f: number) =>
  `rgb(${TEAL.map((c) => Math.min(255, Math.round(c * f + (f > 1 ? (f - 1) * 90 : 0)))).join(',')})`

/** Une brique en perspective cavalière : face avant, dessus, côté droit, tenons. */
function dessinerBrique(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  f: number,
  u: number,
) {
  const w = len * u
  const h = 1.2 * u
  const dx = 0.34 * u
  const dy = 0.28 * u
  const poly = (pts: number[][], fill: string) => {
    ctx.beginPath()
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px!, py!) : ctx.moveTo(px!, py!)))
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  // côté droit puis dessus, avant la face qui les borde
  poly(
    [
      [x + w, y],
      [x + w + dx, y - dy],
      [x + w + dx, y + h - dy],
      [x + w, y + h],
    ],
    teinte(f * 0.68),
  )
  poly(
    [
      [x, y],
      [x + dx, y - dy],
      [x + w + dx, y - dy],
      [x + w, y],
    ],
    teinte(f * 1.15),
  )
  ctx.fillStyle = teinte(f)
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = 'rgb(255 255 255 / 0.22)'
  ctx.fillRect(x, y, w, Math.max(1, u * 0.06))
  ctx.strokeStyle = 'rgb(0 0 0 / 0.18)'
  ctx.lineWidth = 1
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  // tenons : petits cylindres posés au milieu du dessus
  const r = 0.32 * u
  const ry = r * 0.5
  const sh = 0.24 * u
  for (let i = 0; i < len; i++) {
    const cx = x + (i + 0.5) * u + dx / 2
    const cy = y - dy / 2
    ctx.fillStyle = teinte(f * 0.8)
    ctx.beginPath()
    ctx.ellipse(cx, cy, r, ry, 0, 0, Math.PI)
    ctx.lineTo(cx - r, cy - sh)
    ctx.ellipse(cx, cy - sh, r, ry, 0, Math.PI, 0, true)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = teinte(f * 1.22)
    ctx.beginPath()
    ctx.ellipse(cx, cy - sh, r, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgb(255 255 255 / 0.45)'
    ctx.beginPath()
    ctx.ellipse(cx - r * 0.35, cy - sh - ry * 0.2, r * 0.3, ry * 0.35, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Position verticale pendant la chute : accélération puis petit rebond. */
function chute(p: number) {
  if (p < 0.72) return (p / 0.72) ** 2
  return 1 - 0.07 * Math.sin(Math.PI * ((p - 0.72) / 0.28))
}

function animer(
  briques: (Brique & { debut: number; f: number })[],
  img: HTMLImageElement,
  instantane: boolean,
) {
  const el = canvas.value!
  const ctx = el.getContext('2d')!
  const fin = Math.max(...briques.map((b) => b.debut)) + CHUTE
  const t0 = performance.now()
  const image = (now: number) => {
    const t = instantane ? Infinity : now - t0
    const dpr = window.devicePixelRatio || 1
    const vw = el.clientWidth
    const vh = el.clientHeight
    if (el.width !== Math.round(vw * dpr)) el.width = Math.round(vw * dpr)
    if (el.height !== Math.round(vh * dpr)) el.height = Math.round(vh * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, vw, vh)
    // s : pixels par unité du viewBox ; le rond fait N tenons de large, comme dans le logo.
    const s = Math.min((vw * 0.86) / TEXTE.l, (vh * 0.8) / HAUTEUR, 1.4)
    const u = (ROND.cote * s) / N
    const ox = (vw - N * u) / 2
    const oy = (vh - HAUTEUR * s) / 2
    // Le texte du logo, à sa place sous le rond, apparaît pendant la construction.
    ctx.globalAlpha = Math.min(1, t / FONDU_TEXTE)
    const e = ECHELLE
    ctx.drawImage(
      img,
      TEXTE.x * e,
      TEXTE.y * e,
      TEXTE.l * e,
      TEXTE.h * e,
      vw / 2 - (TEXTE.l / 2) * s,
      oy + (TEXTE.y - ROND.y) * s,
      TEXTE.l * s,
      TEXTE.h * s,
    )
    ctx.globalAlpha = 1
    for (const b of briques) {
      if (t < b.debut) continue
      const y = oy + b.y * 1.2 * u
      const depart = y + 1.2 * u + 80 // assez haut pour partir hors de l'écran
      const yy = y - (1 - chute(Math.min(1, (t - b.debut) / CHUTE))) * depart
      dessinerBrique(ctx, ox + b.x * u, yy, b.len, b.f, u)
    }
    if (t < fin) raf = requestAnimationFrame(image)
  }
  raf = requestAnimationFrame(image)
  window.addEventListener('resize', relancer)
  function relancer() {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(image)
  }
  return relancer
}

let relancer: (() => void) | undefined

onMounted(async () => {
  // Pendant l'animation, on met en cache les images des jeux et le logo de l'accueil.
  ;[...TRESORS, ...PARCOURS].forEach((p) => void prechargerPhoto(p))
  new Image().src = `${import.meta.env.BASE_URL}logo_atolcd_marque_tagline_cmjn.svg`
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let briques, img: HTMLImageElement
  try {
    const logo = await Promise.race([
      chargerLogo(),
      new Promise<never>((_, refus) => apres(DELAI_LOGO, () => refus(new Error('logo trop lent')))),
    ])
    img = logo.img
    briques = enBriques(logo.grille)
  } catch {
    return finir()
  }
  // Ordre de dessin : de la rangée du bas vers le haut, de gauche à droite, pour que chaque
  // brique recouvre les tenons de celle qui la porte.
  const ordonnees = briques
    .map((b) => ({
      ...b,
      debut: Math.round((M - 1 - b.y) * 75 + (b.x / N) * 140 + Math.random() * 90),
      f: 0.95 + Math.random() * 0.1,
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x)
  relancer = animer(ordonnees, img, reduit)
  const fin = Math.max(...ordonnees.map((b) => b.debut)) + CHUTE
  apres((reduit ? 0 : fin) + AFFICHAGE, finir)
})

onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  cancelAnimationFrame(raf)
  if (relancer) window.removeEventListener('resize', relancer)
})
</script>

<template>
  <div class="lego-intro" :class="{ 'lego-sortie': sortie }" @click="finir">
    <canvas ref="canvas" class="lego-canvas" role="img" aria-label="Logo Atol CD en briques" />
  </div>
</template>
