<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import type Map from 'ol/Map'
import type Overlay from 'ol/Overlay'
import Layer from 'ol/layer/Layer'
import PinchRotate from 'ol/interaction/PinchRotate'
import AnimatedCanvas from 'ol-ext/overlay/AnimatedCanvas'
import ParticuleBase from 'ol-ext/particule/Base'
import type { FrameState } from 'ol/Map'
import type { Coordinate } from 'ol/coordinate'
import GameShell from '@/components/GameShell.vue'
import ResultModal from '@/components/ResultModal.vue'
import { PARCOURS } from '@/data/parcours'
import toitsJson from '@/data/toits.json'
import { BASEMAPS } from '@/lib/basemaps'
import { addOverlay, createMap, el, paperLayer, tileLayer } from '@/lib/olkit'
import { ARROW_HTML, OWL_SVG, PIGEON_SVG, iconSvg } from '@/lib/icons'
import { photoSources } from '@/lib/photos'
import { finalScore } from '@/lib/scoring'
import { shuffle } from '@/lib/random'
import {
  ETAPES_TOITS,
  M,
  POTS_PAR_ETAPE,
  chargerToits,
  cheminMin,
  collision,
  hauteurVol,
  pigeonEn,
  pigeons,
  pigeonsAEtape,
  sautsRestants,
  ecart,
  graphe,
  pointInterieur,
  pointsEtape,
  portee,
  toitLePlusProche,
  toitsAPots,
  toitsBut,
  type Pigeon,
} from '@/lib/toits'
import {
  INCLINAISON,
  aire2,
  camera,
  convexe,
  dedans,
  depuisEcran,
  normale,
  rotationProche,
  rotationVers,
  tourner,
  versEcran,
} from '@/lib/vue3d'
import { bigText, burst, tuilesPattern } from '@/lib/effects'
import { playSound } from '@/lib/sfx'
import { useBasemaps } from '@/composables/useBasemaps'
import { usePreferences } from '@/composables/usePreferences'
import { clearE2e, exposeForE2e } from '@/composables/useE2eHook'
import type { Etape } from '@/types'

const ETAPES = PARCOURS.slice(1, 1 + ETAPES_TOITS)
const TOITS = chargerToits(toitsJson.toits as [number, number[]][])
const COS = Math.cos(INCLINAISON)
/** Ombre portée par mètre de hauteur (soleil au sud-ouest), en mètres vers l'est et le nord. */
const OMBRE = [0.55, 0.4] as const

/** Habillage de chaque bâtiment : centre, pente du toit (m), couleur du toit [teinte, sat., lum.]. */
const DECOR = TOITS.map((t, i) => {
  const [cx, cy] = pointInterieur(t)
  const m2 = Math.abs(aire2(t.ring)) / 2 / M / M
  // Toit en croupe sur les emprises convexes de taille modeste, toit plat ailleurs.
  const pente = m2 <= 1800 && convexe(t.ring) ? Math.min(5, Math.max(1.5, Math.sqrt(m2) * 0.2)) : 0
  const ardoise = t.h >= 17 && i % 3 === 0
  const hsl = ardoise ? [214, 12, 46] : [8 + ((i * 7) % 12), 46, 40 + ((i * 5) % 9)]
  return { c: [cx!, cy!] as [number, number], pente, hsl: m2 > 1800 ? [210, 8, 60] : hsl }
})

const router = useRouter()
const basemaps = useBasemaps()
const { prefs, saveScore } = usePreferences()

const shell = ref<InstanceType<typeof GameShell>>()
const map = shallowRef<Map>()
let scene: Layer | null = null
let owl: Overlay | null = null
let cible: Overlay | null = null
let timers: number[] = []
let locked = true
let adj: number[][] = []
let tuiles: CanvasPattern | null = null
let echelleTuiles = 1
/** Nuages animés par ol-ext, qui dérivent au-dessus de la ville. */
let ciel: AnimatedCanvas[] = []
/**
 * Nuage pour l'animation d'ol-ext : boules cotonneuses opaques, et leur ombre portée au sol plus
 * bas sur l'écran (les nuages d'ol-ext, très pâles, disparaissent sur le Plan IGN).
 */
class Nuage extends ParticuleBase {
  image = document.createElement('canvas')
  ombre = document.createElement('canvas')
  constructor(options?: ConstructorParameters<typeof ParticuleBase>[0]) {
    super(options)
    this.set('size', [180, 110])
    for (const [cv, teinte] of [
      [this.image, '255 255 255'],
      [this.ombre, '40 30 70'],
    ] as const) {
      ;[cv.width, cv.height] = [180, 110]
      const g = cv.getContext('2d')!
      for (let k = 0; k < 6; k++) {
        const [x, y, r] = [
          40 + Math.random() * 100,
          45 + Math.random() * 25,
          22 + Math.random() * 18,
        ]
        const d = g.createRadialGradient(x, y, r * 0.3, x, y, r)
        d.addColorStop(0, `rgb(${teinte} / .8)`)
        d.addColorStop(1, `rgb(${teinte} / 0)`)
        g.fillStyle = d
        g.fillRect(0, 0, 180, 110)
      }
    }
  }
  override draw(ctx: CanvasRenderingContext2D) {
    const [x, y] = this.coordinate as [number, number]
    ctx.globalAlpha = 0.22
    ctx.drawImage(this.ombre, x - 30, y + 90)
    ctx.globalAlpha = 0.9
    ctx.drawImage(this.image, x - 90, y - 55)
    ctx.globalAlpha = 1
  }
  override update(dt: number) {
    const o = this.getOverlay()
    const v = ((o.get('speed') as number) * dt) / o._fps
    const a = o.get('angle') as number
    this.coordinate[0]! += v * Math.cos(a)
    this.coordinate[1]! += v * Math.sin(a)
  }
}
/** Vent du sud-ouest (direction vers laquelle il souffle, sur la carte). */
const VENT = Math.PI / 4
/** Pigeons de l'étape (obstacles) : modèle, élément affiché, dernière abscisse à l'écran. */
let volee: { p: Pigeon; el: Overlay; x: number }[] = []
let debutEtape = 0
let anim = 0
const temps = () => (performance.now() - debutEtape) / 1000
/** Rotation de la vue, pour la boussole. */
const cap = ref(0)

/** Position au sol de la chouette, et vol en cours (départ, arrivée, hauteurs, avancement). */
let owlPos: Coordinate = [0, 0]
let vol: { de: Coordinate; vers: Coordinate; ha: number; hb: number; k: number } | null = null
const toit = ref(0)
const etape = ref(0)
const sauts = ref(0)
const minimum = ref(0)
/** Toits portant un pot de moutarde ; pots posés et ramassés à cette étape. */
let pots = new Set<number>()
let poses = 0
const ramasses = ref(0)
/** Toits où se poser valide l'étape. */
let buts = new Set<number>()
/** Sauts minimaux restants depuis chaque toit jusqu'à l'étape. */
let restants: number[] = []
const proches = computed(() => new Set(adj[toit.value] ?? []))
const scores = ref<number[]>([])
const label = ref('')
const prompt = ref('')
const tone = ref<'ok' | 'ko' | null>(null)
const result = ref<{ score: number; previous?: number } | null>(null)

/** Polygones dessinés à la dernière image, du plus lointain au plus proche, pour viser au doigt. */
let dessines: { i: number; polys: number[][] }[] = []
/** Saut visé à la souris, dont on dessine l'arc avant de sauter. */
let apercu: { i: number; vers: Coordinate } | null = null

const attribution = computed(
  () =>
    basemaps.attribution('plan') +
    ' · Bâtiments : IGN BD TOPO' +
    (ETAPES[etape.value] ? ` · Photo : ${ETAPES[etape.value]!.credit}, Wikimedia Commons` : ''),
)
const runningScore = computed(() =>
  scores.value.length
    ? Math.round(scores.value.reduce((a, b) => a + b, 0) / scores.value.length)
    : 0,
)
const reduit = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
const redessiner = () => scene?.changed()

// ---------- Rendu 3D ----------

const canvas = document.createElement('canvas')
canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'
const ombres = document.createElement('canvas')

function couleurToit(i: number): string | CanvasPattern {
  if (i === toit.value) return 'hsl(43 100% 46%)'
  if (!locked && proches.value.has(i)) return 'hsl(48 92% 64%)'
  if (buts.has(i)) return tuiles ?? 'hsl(330 45% 42%)'
  const [h, s, l] = DECOR[i]!.hsl
  return `hsl(${h} ${s}% ${l}%)`
}

function chemin(ctx: CanvasRenderingContext2D, pts: readonly number[]) {
  ctx.beginPath()
  for (let k = 0; k < pts.length; k += 2)
    if (k) ctx.lineTo(pts[k]!, pts[k + 1]!)
    else ctx.moveTo(pts[k]!, pts[k + 1]!)
  ctx.closePath()
}

/** Remplit un polygone d'écran, puis l'éclaire ou l'assombrit selon `lum` (−1 à 1). */
function face(
  ctx: CanvasRenderingContext2D,
  pts: readonly number[],
  fond: string | CanvasPattern,
  lum: number,
) {
  chemin(ctx, pts)
  ctx.fillStyle = fond
  ctx.fill()
  ctx.fillStyle = lum > 0 ? `rgb(255 245 220 / ${lum * 0.28})` : `rgb(20 10 30 / ${-lum * 0.45})`
  ctx.fill()
}

/** Pot de moutarde posé en (x, y), à l'échelle s. */
function pot(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgb(0 0 0 / .25)'
  ctx.beginPath()
  ctx.ellipse(x, y, 7 * s, 2.6 * s, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#e0a300'
  ctx.strokeStyle = '#5a3d0c'
  ctx.lineWidth = 1.5 * s
  ctx.beginPath()
  ctx.roundRect(x - 6 * s, y - 15 * s, 12 * s, 15 * s, 3 * s)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#172033'
  ctx.fillRect(x - 6.5 * s, y - 19 * s, 13 * s, 4.5 * s)
  ctx.fillStyle = '#fff8e6'
  ctx.fillRect(x - 4 * s, y - 10 * s, 8 * s, 5 * s)
}

function rendu(fs: FrameState): HTMLElement {
  const [w, hgt] = fs.size as [number, number]
  const pr = fs.pixelRatio
  const res = fs.viewState.resolution
  const [a, b, c, d, e, f] = fs.coordinateToPixelTransform as number[]
  const plat = (x: number, y: number): [number, number] => [
    a! * x + c! * y + e!,
    b! * x + d! * y + f!,
  ]
  const cam = camera(hgt / 2, M / res)
  const haut = (x: number, y: number, z: number) => versEcran(cam, ...plat(x, y), z)
  for (const cv of [canvas, ombres])
    if (cv.width !== w * pr || cv.height !== hgt * pr) [cv.width, cv.height] = [w * pr, hgt * pr]
  const ctx = canvas.getContext('2d')!
  const octx = ombres.getContext('2d')!
  for (const g of [ctx, octx]) {
    g.setTransform(pr, 0, 0, pr, 0, 0)
    g.clearRect(0, 0, w, hgt)
    g.lineJoin = 'round'
  }
  tuiles?.setTransform(new DOMMatrix().scale(echelleTuiles))

  // Ombre par mètre de hauteur et direction du soleil, à plat (pixels).
  const [ox, oy] = tourner(OMBRE[0] * M, OMBRE[1] * M, fs.viewState.rotation).map(
    (v) => v / res,
  ) as [number, number]
  const sl = Math.hypot(ox, oy)
  const soleil = [-ox / sl, -oy / sl] as const
  const eclairage = (n: readonly number[]) => n[0]! * soleil[0] + n[1]! * soleil[1]

  // Bâtiments visibles, du plus lointain (haut de l'écran) au plus proche.
  const marge = 60 * cam.ppm
  const visibles: { i: number; pts: number[]; prof: number }[] = []
  TOITS.forEach((t, i) => {
    const pts: number[] = []
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (let k = 0; k < t.ring.length; k += 2) {
      const [x, y] = plat(t.ring[k]!, t.ring[k + 1]!)
      pts.push(x, y)
      ;[x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)]
    }
    const sy0 = versEcran(cam, 0, y0, t.h + 6)[1]
    const sy1 = versEcran(cam, 0, y1, 0)[1]
    if (x1 < -marge || x0 > w + marge || sy1 < -marge || sy0 > hgt + marge) return
    visibles.push({ i, pts, prof: plat(...DECOR[i]!.c)[1] })
  })
  visibles.sort((p, q) => p.prof - q.prof)

  // Ombres portées, d'un seul ton, puis posées en transparence.
  octx.fillStyle = '#1c1430'
  for (const { i, pts } of visibles) {
    const h = TOITS[i]!.h
    const sol = (k: number, z: number) => versEcran(cam, pts[k]! + ox * z, pts[k + 1]! + oy * z, 0)
    for (let k = 0; k < pts.length - 2; k += 2) {
      chemin(octx, [...sol(k, 0), ...sol(k + 2, 0), ...sol(k + 2, h), ...sol(k, h)])
      octx.fill()
    }
  }
  ctx.globalAlpha = 0.3
  ctx.drawImage(ombres, 0, 0, w, hgt)
  ctx.globalAlpha = 1

  dessines = []
  for (const { i, pts } of visibles) {
    const t = TOITS[i]!
    const { pente } = DECOR[i]!
    const [cx, cy] = plat(...DECOR[i]!.c)
    const sens = Math.sign(aire2(pts))
    const polys: number[][] = []
    const cotes: { k: number; n: number[]; prof: number }[] = []
    for (let k = 0; k < pts.length - 2; k += 2) {
      const n = normale(pts[k]!, pts[k + 1]!, pts[k + 2]!, pts[k + 3]!, sens)
      cotes.push({ k, n, prof: pts[k + 1]! + pts[k + 3]! })
    }
    cotes.sort((p, q) => p.prof - q.prof)
    // Murs tournés vers la caméra, en pierre de Bourgogne, éclairés selon le soleil.
    for (const { k, n } of cotes) {
      if (n[1]! <= 0) continue
      const [x1, y1, x2, y2] = [pts[k]!, pts[k + 1]!, pts[k + 2]!, pts[k + 3]!]
      const mur = [
        ...versEcran(cam, x1, y1, 0),
        ...versEcran(cam, x2, y2, 0),
        ...versEcran(cam, x2, y2, t.h),
        ...versEcran(cam, x1, y1, t.h),
      ]
      face(ctx, mur, 'hsl(38 30% 72%)', eclairage(n) * 0.8 - 0.3)
      polys.push(mur)
    }
    // Toit en croupe : des pans montent du bord vers un faîtage resserré autour du centre.
    const fond = couleurToit(i)
    const bord: number[] = []
    const faite: number[] = []
    for (let k = 0; k < pts.length; k += 2) {
      bord.push(...versEcran(cam, pts[k]!, pts[k + 1]!, t.h))
      const [x, y] = [cx + (pts[k]! - cx) * 0.3, cy + (pts[k + 1]! - cy) * 0.3]
      faite.push(...versEcran(cam, x, y, t.h + pente))
    }
    if (pente) {
      for (const { k, n } of cotes) {
        const pan = [bord[k]!, bord[k + 1]!, bord[k + 2]!, bord[k + 3]!]
        face(
          ctx,
          [...pan, faite[k + 2]!, faite[k + 3]!, faite[k]!, faite[k + 1]!],
          fond,
          eclairage(n) * 0.7,
        )
      }
      face(ctx, faite, fond, 0.15)
    } else face(ctx, bord, fond, 0)
    polys.push(bord)
    // Contour : clair pour les toits atteignables, cassis pour ceux de l'étape.
    const atteignable = !locked && proches.value.has(i)
    if (atteignable || buts.has(i) || i === toit.value) {
      chemin(ctx, bord)
      ctx.lineWidth = 3
      ctx.strokeStyle = buts.has(i) ? '#7a1f4b' : atteignable ? '#fffbe8' : '#5a3d0c'
      ctx.stroke()
    }
    if (pots.has(i)) pot(ctx, ...versEcran(cam, cx, cy, t.h + pente), Math.min(1.6, cam.ppm / 2.2))
    dessines.push({ i, polys })
  }

  // Ronde des pigeons, en pointillés à leur altitude : mieux vaut ne pas la traverser au mauvais moment.
  ctx.setLineDash([6, 6])
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgb(75 85 99 / .55)'
  for (const { p } of volee) {
    const pts: number[] = []
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * 2 * Math.PI
      pts.push(...haut(p.c[0]! + p.r * M * Math.cos(a), p.c[1]! + p.r * M * Math.sin(a), p.z))
    }
    chemin(ctx, pts)
    ctx.stroke()
  }
  ctx.setLineDash([])

  // Arc du saut visé : rouge si un pigeon le croiserait en partant maintenant.
  if (apercu && !vol && !locked) {
    const [de, vers] = [owlPos, apercu.vers]
    const [ha, hb] = [TOITS[toit.value]!.h, TOITS[apercu.i]!.h]
    const dist = Math.hypot(vers[0]! - de[0]!, vers[1]! - de[1]!) / M
    const danger = collision(
      volee.map((v) => v.p),
      temps(),
      de,
      vers,
      ha,
      hb,
    )
    const pts: number[] = []
    for (let k = 0; k <= 24; k++) {
      const x = de[0]! + ((vers[0]! - de[0]!) * k) / 24
      const y = de[1]! + ((vers[1]! - de[1]!) * k) / 24
      pts.push(...haut(x, y, hauteurVol(ha, hb, dist, k / 24)))
    }
    ctx.beginPath()
    for (let k = 0; k < pts.length; k += 2) ctx.lineTo(pts[k]!, pts[k + 1]!)
    ctx.setLineDash([2, 7])
    ctx.lineCap = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = danger ? '#c8402f' : '#fffbe8'
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Faisceau lumineux au-dessus de l'étape à rejoindre.
  const et = ETAPES[etape.value]
  let sommet: [number, number] | null = null
  if (et && buts.size) {
    const zb = Math.max(0, ...[...buts].map((j) => TOITS[j]!.h))
    const [bx, by] = haut(et.p[0]!, et.p[1]!, zb)
    const ty = haut(et.p[0]!, et.p[1]!, zb + 70)[1]
    const g = ctx.createLinearGradient(0, by, 0, ty)
    g.addColorStop(0, 'rgb(255 214 90 / .7)')
    g.addColorStop(1, 'rgb(255 214 90 / 0)')
    ctx.fillStyle = g
    const lx = 5 * cam.ppm
    ctx.fillRect(bx - lx, ty, 2 * lx, by - ty)
    sommet = haut(et.p[0]!, et.p[1]!, zb + 25)
  }

  // Chouette posée (ou en vol, avec son ombre) : l'élément HTML suit le point projeté.
  let pos: Coordinate = owlPos
  let z = TOITS[toit.value]?.h ?? 0
  if (vol) {
    const k = vol.k
    pos = [
      vol.de[0]! + (vol.vers[0]! - vol.de[0]!) * k,
      vol.de[1]! + (vol.vers[1]! - vol.de[1]!) * k,
    ]
    const dist = Math.hypot(vol.vers[0]! - vol.de[0]!, vol.vers[1]! - vol.de[1]!) / M
    z = vol.ha + (vol.hb - vol.ha) * k
    const zVol = hauteurVol(vol.ha, vol.hb, dist, k)
    const [sx, sy] = haut(pos[0]!, pos[1]!, z)
    ctx.fillStyle = 'rgb(20 10 30 / .3)'
    ctx.beginPath()
    ctx.ellipse(sx, sy, 3 * cam.ppm, 1.2 * cam.ppm, 0, 0, 7)
    ctx.fill()
    z = zVol
  }
  const inv = fs.pixelToCoordinateTransform as number[]
  const versCarte = ([x, y]: [number, number]): Coordinate => [
    inv[0]! * x + inv[2]! * y + inv[4]!,
    inv[1]! * x + inv[3]! * y + inv[5]!,
  ]
  owl?.setPosition(versCarte(haut(pos[0]!, pos[1]!, z)))
  cible?.setPosition(sommet ? versCarte(sommet) : undefined)
  return canvas
}

/** Toit visé par un pixel de la carte : le plus proche de la caméra qui le couvre, ou -1. */
function toitVise(px: readonly number[]): number {
  for (let k = dessines.length - 1; k >= 0; k--)
    if (dessines[k]!.polys.some((p) => dedans(px[0]!, px[1]!, p))) return dessines[k]!.i
  return -1
}

// ---------- Carte et caméra ----------

function buildMap() {
  const target = shell.value?.mapEl
  if (!target) return
  const scene3d = el('toits-scene')
  scene3d.style.setProperty('--cos', String(COS))
  target.append(scene3d, el('toits-brume'))
  const plan = basemaps.state.urls.plan
  const sol = plan ? tileLayer(plan, BASEMAPS.plan.maxZoom, 'toits-sol') : paperLayer('toits-sol')
  scene = new Layer({ render: rendu })
  const m = createMap(scene3d, [sol, scene], true)
  m.addInteraction(new PinchRotate())
  m.on('click', (ev) => clic(ev.pixel))
  scene3d.addEventListener('pointerleave', () => survol([-1, -1]))
  m.on('pointermove', (ev) => {
    if ((ev.originalEvent as PointerEvent).pointerType === 'mouse' && !ev.dragging) survol(ev.pixel)
  })
  // Une direction de la carte d'angle a apparaît à l'écran sous l'angle (rotation − a).
  const vent = () => {
    cap.value = m.getView().getRotation()
    ciel.forEach((o) => o.set('angle', cap.value - VENT))
  }
  if (!reduit()) {
    ciel = [
      new AnimatedCanvas({ className: 'toits-ciel', particule: Nuage, density: 0.08, speed: 0.6 }),
    ]
    ciel.forEach((o) => m.addOverlay(o))
  }
  m.getView().on('change:rotation', vent)
  vent()
  map.value = m
  const motif = tuilesPattern()
  const img = new Image()
  img.onload = () => {
    tuiles = canvas.getContext('2d')!.createPattern(img, 'repeat')
    echelleTuiles = motif.largeur / img.width
    redessiner()
  }
  img.src = motif.url
}

/** Cadre la chouette et l'étape ; `viser` tourne la caméra pour avoir l'étape droit devant. */
function cadrer(viser: boolean) {
  const m = map.value
  const e = ETAPES[etape.value]
  if (!m || !e) return
  const v = m.getView()
  const [dx, dy] = [e.p[0]! - owlPos[0]!, e.p[1]! - owlPos[1]!]
  const rot = viser ? rotationProche(v.getRotation(), rotationVers(dx, dy)) : v.getRotation()
  const [top, , bottom] = shell.value?.padding() ?? [150, 18, 170, 18]
  const [fx, fy] = tourner(dx, dy, rot)
  const libre = Math.max(200, window.innerHeight - top - bottom - 120)
  const res = Math.min(
    v.getResolutionForZoom(16.6),
    Math.max(
      v.getResolutionForZoom(18.1),
      Math.abs(fx) / (window.innerWidth - 120),
      (Math.abs(fy) * COS) / libre,
    ),
  )
  // Le milieu du trajet au centre de la zone libre, entre la consigne et le tiroir.
  const [ox, oy] = tourner(0, (((top - bottom) / 2 + 40) / COS) * res, rot)
  const centre = [owlPos[0]! + dx / 2 - ox, owlPos[1]! + dy / 2 - oy]
  v.animate({ center: centre, resolution: res, rotation: rot, duration: reduit() ? 0 : 900 })
}

function tournerVue(sens: 1 | -1) {
  const v = map.value?.getView()
  v?.animate({ rotation: v.getRotation() + (sens * Math.PI) / 4, duration: reduit() ? 0 : 450 })
}

// ---------- Partie ----------

function startGame() {
  const m = map.value
  if (!m) return
  result.value = null
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  scores.value = []
  etape.value = 0
  vol = null
  toit.value = toitLePlusProche(TOITS, PARCOURS[0]!.p)
  owlPos = pointInterieur(TOITS[toit.value]!)
  if (owl) m.removeOverlay(owl)
  owl = addOverlay(m, el('owl', OWL_SVG), [0, 0], { positioning: 'bottom-center' })
  m.getView().setCenter(owlPos)
  m.getView().setZoom(17.5)
  commencerEtape()
}

function photo(etape: Etape): HTMLElement {
  const sources = photoSources(etape)
  const img = new Image()
  img.alt = etape.nom
  img.onerror = () => {
    const next = sources.shift()
    if (next) img.src = next
    else img.replaceWith(el('photo-fallback', iconSvg('owl')))
  }
  img.src = sources.shift() ?? ''
  return img
}

function commencerEtape() {
  const m = map.value
  const e = ETAPES[etape.value]
  if (!m || !e) return finir()
  sauts.value = 0
  ramasses.value = 0
  buts = new Set(toitsBut(TOITS, e.p))
  restants = sautsRestants(adj, [...buts])
  const route = cheminMin(TOITS, toit.value, e.p) ?? []
  minimum.value = route.length
  lacherPigeons(route)
  pots = new Set(shuffle(toitsAPots(adj, toit.value, [...buts])).slice(0, POTS_PAR_ETAPE))
  poses = pots.size
  tone.value = null
  label.value = `Étape ${etape.value + 1} sur ${ETAPES.length} · ${minimum.value} sauts au mieux · vole jusqu’à`
  prompt.value = e.nom
  if (cible) m.removeOverlay(cible)
  const marque = el('arrow toits-cible', ARROW_HTML)
  marque.dataset.testid = 'toits-cible'
  marque.querySelector('.arrow-photo')?.append(photo(e))
  cible = addOverlay(m, marque, e.p, { positioning: 'bottom-center' })
  locked = false
  cadrer(true)
  redessiner()
}

/** Point du toit i sous le pixel px (ou un point du toit si le pixel tombe sur un mur). */
function arriveeSous(px: readonly number[], i: number): Coordinate {
  const m = map.value!
  const b = TOITS[i]!
  const cam = camera(m.getSize()![1]! / 2, M / m.getView().getResolution()!)
  const sol = m.getCoordinateFromPixel(depuisEcran(cam, px[0]!, px[1]!, b.h))
  return sol && dedans(sol[0]!, sol[1]!, b.ring) ? sol : pointInterieur(b)
}

/** À la souris : aperçu du saut vers le toit survolé, s'il est atteignable. */
function survol(px: readonly number[]) {
  const i = locked ? -1 : toitVise(px)
  apercu =
    i >= 0 && i !== toit.value && proches.value.has(i) ? { i, vers: arriveeSous(px, i) } : null
  const cible = map.value?.getTargetElement() as HTMLElement | undefined
  if (cible) cible.style.cursor = apercu ? 'pointer' : ''
  redessiner()
}

function clic(px: readonly number[]) {
  if (locked) return
  const vers = toitVise(px)
  if (vers < 0) {
    tone.value = 'ko'
    label.value = 'La chouette ne se pose que sur les toits'
    return
  }
  if (vers === toit.value) return
  const a = TOITS[toit.value]!
  const b = TOITS[vers]!
  if (!proches.value.has(vers)) {
    tone.value = 'ko'
    shell.value?.flash(false)
    playSound('ko', prefs.muted)
    label.value =
      b.h > a.h + 10
        ? `Trop haut : ${Math.round(b.h - a.h)} m à grimper`
        : `Trop loin : ${Math.round(ecart(a, b))} m, portée ${Math.round(portee(b.h - a.h))} m`
    return
  }
  locked = true
  sauts.value++
  tone.value = null
  label.value = `${sauts.value} saut${sauts.value > 1 ? 's' : ''} · toit à ${b.h} m`
  apercu = null
  voler(arriveeSous(px, vers), vers, () => {
    if (buts.has(vers)) {
      if (pots.delete(vers)) ramasses.value++
      return etapeAtteinte()
    }
    const pot = pots.delete(vers)
    if (pot) {
      ramasses.value++
      playSound('tick', prefs.muted)
    }
    // Encore combien de sauts au mieux, et si le dernier était un détour (hors pot ramassé).
    const reste = restants[vers]!
    const detour = sauts.value + reste > minimum.value + ramasses.value
    label.value =
      (pot
        ? `Pot de moutarde ! ${ramasses.value}/${poses} · +10 pts`
        : `${sauts.value} saut${sauts.value > 1 ? 's' : ''}${detour ? ' · détour !' : ''}`) +
      ` · encore ${reste} au mieux`
    locked = false
    cadrer(false)
    redessiner()
  })
}

function voler(vers: Coordinate, i: number, fin: () => void) {
  const dur = reduit() ? 1 : 700
  const t0 = performance.now()
  vol = { de: owlPos, vers, ha: TOITS[toit.value]!.h, hb: TOITS[i]!.h, k: 0 }
  // Le choc est calculé au départ, sur un saut de durée normale (même animations réduites).
  const choc = collision(
    volee.map((v) => v.p),
    temps(),
    owlPos,
    vers,
    vol.ha,
    vol.hb,
  )
  owl?.getElement()?.classList.add('fly')
  /** Instant et avancement du choc : la chouette rebrousse alors chemin sur le même arc. */
  let rebond: [number, number] | null = null
  const tick = (now: number) => {
    if (!owl || !vol) return
    if (rebond) vol.k = Math.max(0, rebond[1] - (now - rebond[0]) / dur)
    else vol.k = Math.min(1, (now - t0) / dur)
    if (choc && !rebond && vol.k >= choc.k) {
      rebond = [now, vol.k]
      percute(choc.i)
    }
    redessiner()
    if (rebond ? vol.k > 0 : vol.k < 1) return void requestAnimationFrame(tick)
    owl.getElement()?.classList.remove('fly')
    vol = null
    if (rebond) {
      // Retour sur le toit de départ : le saut est perdu, rien n'est ramassé.
      locked = false
      cadrer(false)
      return redessiner()
    }
    owlPos = vers
    toit.value = i
    fin()
  }
  requestAnimationFrame(tick)
}

/**
 * Le pigeon i a croisé la chouette : il la renvoie sur son toit (saut perdu), lui chipe un pot
 * s'il lui en reste, puis s'envole pour de bon (un pigeon ne frappe qu'une fois).
 */
function percute(i: number) {
  const [v] = volee.splice(i, 1)
  if (v) {
    v.el.getElement()?.classList.add('flee')
    later(() => map.value?.removeOverlay(v.el), 700)
  }
  playSound('ko', prefs.muted)
  shell.value?.flash(false)
  tone.value = 'ko'
  const e = owl?.getElement()
  e?.classList.remove('heurt')
  requestAnimationFrame(() => e?.classList.add('heurt'))
  if (ramasses.value > 0) {
    ramasses.value--
    label.value = `Un pigeon t’a renvoyée et chipé un pot ! ${ramasses.value}/${poses}`
  } else label.value = 'Un pigeon t’a renvoyée sur ton toit : saut perdu !'
}

/** Remplace les pigeons par ceux de la nouvelle étape, qui tournent autour de la `route`. */
function lacherPigeons(route: number[]) {
  const m = map.value
  if (!m) return
  volee.forEach((v) => m.removeOverlay(v.el))
  debutEtape = performance.now()
  // Animations réduites : les pigeons font du surplace, mais restent des obstacles.
  volee = pigeons(TOITS, toit.value, route, pigeonsAEtape(etape.value)).map((p) => ({
    p: reduit() ? { ...p, w: 0 } : p,
    el: addOverlay(m, el('pigeon toits-pigeon', PIGEON_SVG), [0, 0]),
    x: 0,
  }))
  redessiner()
}

/** Place chaque pigeon à l'écran, à son altitude, et le tourne dans le sens de son vol. */
function animerPigeons() {
  anim = requestAnimationFrame(animerPigeons)
  const m = map.value
  const size = m?.getSize()
  const res = m?.getView().getResolution()
  if (!m || !size || !res) return
  if (apercu && volee.length) redessiner()
  const cam = camera(size[1]! / 2, M / res)
  const t = temps()
  for (const v of volee) {
    const px = m.getPixelFromCoordinate(pigeonEn(v.p, t))
    if (!px) continue
    const ecran = versEcran(cam, px[0]!, px[1]!, v.p.z)
    v.el.setPosition(m.getCoordinateFromPixel(ecran))
    v.el.getElement()?.classList.toggle('gauche', ecran[0] < v.x)
    v.x = ecran[0]
  }
}

function etapeAtteinte() {
  const pts = pointsEtape(sauts.value, minimum.value, ramasses.value, poses)
  scores.value.push(pts)
  shell.value?.flash(true)
  playSound('ok', prefs.muted)
  if (pts >= 100) bigText('Sans faute !')
  tone.value = 'ok'
  label.value = `${sauts.value} sauts (au mieux ${minimum.value}) · ${ramasses.value}/${poses} pots · +${pts} pts`
  prompt.value = `${ETAPES[etape.value]!.nom} atteint !`
  redessiner()
  later(() => {
    etape.value++
    commencerEtape()
  }, 1400)
}

function finir() {
  locked = true
  if (cible) map.value?.removeOverlay(cible)
  cible = null
  buts = new Set()
  burst(18)
  bigText('Quelle voltige !')
  playSound('win', prefs.muted)
  prompt.value = 'Parcours des toits terminé !'
  redessiner()
  later(() => {
    const score = finalScore(scores.value, ETAPES.length)
    result.value = { score, previous: saveScore('toits', score) }
  }, 1600)
}

onMounted(async () => {
  adj = graphe(TOITS)
  await basemaps.whenReady()
  buildMap()
  startGame()
  animerPigeons()
  exposeForE2e({
    state: () => ({ etape: etape.value, sauts: sauts.value, toit: toit.value, locked }),
    /** Chemin le plus court vers l'étape en cours (indices de toits). */
    chemin: () => cheminMin(TOITS, toit.value, ETAPES[etape.value]!.p),
    /** Centre la vue sur le toit i et renvoie un pixel de la fenêtre qui le vise, ou null. */
    pixelDuToit: (i: number) => {
      const m = map.value
      if (!m) return null
      m.updateSize()
      m.getView().cancelAnimations()
      m.getView().setCenter(pointInterieur(TOITS[i]!))
      m.renderSync()
      const box = (m.getTargetElement() as HTMLElement).getBoundingClientRect()
      const polys = dessines.find((o) => o.i === i)?.polys
      const bord = polys?.[polys.length - 1]
      if (!bord) return null
      const xs = bord.filter((_, k) => k % 2 === 0)
      const ys = bord.filter((_, k) => k % 2 === 1)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      // Le point du toit le plus central, que ni la consigne ni le tiroir ne recouvrent, de
      // préférence loin du bord (la souris arrondit les coordonnées) : à 3 px, puis sans marge.
      const cible = m.getTargetElement() as HTMLElement
      const points = []
      for (let a = 1; a < 10; a++)
        for (let b = 1; b < 10; b++) points.push([a, b, Math.hypot(a - 5, b - 5)] as const)
      points.sort((p, q) => p[2] - q[2])
      for (const marge of [3, 0])
        for (const [a, b] of points) {
          const [x, y] = [x0 + ((x1 - x0) * a) / 10, y0 + ((y1 - y0) * b) / 10]
          const [cx, cy] = [box.left + x, box.top + y]
          const voisins = [-marge, 0, marge].flatMap((dx) =>
            [-marge, 0, marge].map((dy) => [x + dx, y + dy]),
          )
          if (
            voisins.every((p) => toitVise(p) === i) &&
            cible.contains(document.elementFromPoint(cx, cy))
          )
            return [cx, cy]
        }
      return null
    },
  })
})

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  locked = true
  owl = null
  vol = null
  cancelAnimationFrame(anim)
  volee = []
  ciel.forEach((o) => o.setAnimation(false))
  ciel = []
  map.value?.setTarget(undefined)
  clearE2e()
})
</script>

<template>
  <GameShell
    ref="shell"
    title="De toit en toit"
    :label="label"
    :prompt="prompt"
    :tone="tone"
    :rounds="ETAPES.length"
    :scores="scores"
    :score="runningScore"
    :attribution="attribution"
    @quit="router.push('/')"
  >
    <p class="col-span-2 text-center text-[15px] text-balance text-muted md:text-base">
      Touche un <b class="text-ink">toit doré</b> pour y sauter, grappille les
      <b class="text-ink">pots de moutarde</b> en évitant les <b class="text-ink">pigeons</b> qui te
      renvoient d’où tu viens, et pose-toi sous le <b class="text-cassis">faisceau</b>.
    </p>
    <div class="col-span-2 flex items-center gap-2">
      <UButton
        color="neutral"
        variant="outline"
        class="flex-1 justify-center rounded-full"
        data-testid="tourner-gauche"
        @click="tournerVue(-1)"
        >↺ Tourner</UButton
      >
      <button
        type="button"
        class="toits-boussole"
        aria-label="Remettre l’étape droit devant"
        title="Remettre l’étape droit devant"
        @click="cadrer(true)"
      >
        <svg viewBox="-20 -20 40 40" :style="{ transform: `rotate(${cap}rad)` }" aria-hidden="true">
          <path d="M0-15L5 0H-5z" fill="#c8402f" />
          <path d="M0 15L5 0H-5z" fill="#172033" />
          <text y="-9" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">N</text>
        </svg>
      </button>
      <UButton
        color="neutral"
        variant="outline"
        class="flex-1 justify-center rounded-full"
        data-testid="tourner-droite"
        @click="tournerVue(1)"
        >Tourner ↻</UButton
      >
    </div>
  </GameShell>
  <ResultModal
    v-if="result"
    title="De toit en toit"
    :score="result.score"
    :previous="result.previous"
    @replay="startGame"
    @back="router.push('/')"
  />
</template>
