<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import type Map from 'ol/Map'
import type Overlay from 'ol/Overlay'
import Feature from 'ol/Feature'
import Polygon from 'ol/geom/Polygon'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Style } from 'ol/style'
import { boundingExtent, buffer } from 'ol/extent'
import type { Coordinate } from 'ol/coordinate'
import GameShell from '@/components/GameShell.vue'
import ResultModal from '@/components/ResultModal.vue'
import { PARCOURS } from '@/data/parcours'
import toitsJson from '@/data/toits.json'
import { BASEMAPS } from '@/lib/basemaps'
import { COLORS, addOverlay, createMap, el, paperLayer, tileLayer } from '@/lib/olkit'
import { ARROW_HTML, OWL_SVG, iconSvg } from '@/lib/icons'
import { photoSources } from '@/lib/photos'
import { finalScore } from '@/lib/scoring'
import {
  ETAPES_TOITS,
  RAYON_ETAPE,
  chargerToits,
  cheminMin,
  ecart,
  decalage,
  distanceToit,
  pointVisible,
  pointsEtape,
  portee,
  toitLePlusProche,
  toitSous,
  voisins,
} from '@/lib/toits'
import { bigText, burst } from '@/lib/effects'
import { playSound } from '@/lib/sfx'
import { useBasemaps } from '@/composables/useBasemaps'
import { usePreferences } from '@/composables/usePreferences'
import { clearE2e, exposeForE2e } from '@/composables/useE2eHook'
import type { Etape } from '@/types'

const ETAPES = PARCOURS.slice(1, 1 + ETAPES_TOITS)
const TOITS = chargerToits(toitsJson.toits as [number, number[]][])

const router = useRouter()
const basemaps = useBasemaps()
const { prefs, saveScore } = usePreferences()

const shell = ref<InstanceType<typeof GameShell>>()
const map = shallowRef<Map>()
let layer: VectorLayer<VectorSource> | null = null
let owl: Overlay | null = null
let cible: Overlay | null = null
let timers: number[] = []
let locked = true

/** Position au sol de la chouette et toit sur lequel elle est posée. */
let owlPos: Coordinate = [0, 0]
const toit = ref(0)
/** Toits atteignables en un saut depuis le toit actuel. */
const proches = computed(() => new Set(voisins(TOITS, toit.value)))
const etape = ref(0)
const sauts = ref(0)
const minimum = ref(0)
const scores = ref<number[]>([])
const label = ref('')
const prompt = ref('')
const tone = ref<'ok' | 'ko' | null>(null)
const result = ref<{ score: number; previous?: number } | null>(null)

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

/** Coordonnée affichée d'un point au sol posé sur un toit de hauteur h. */
const surLeToit = (p: Coordinate, h: number): Coordinate => [p[0]!, p[1]! + decalage(h)]

/** Dessin 2,5D d'un bâtiment : murs extrudés puis toit, décalés vers le haut de l'écran. */
function dessiner(
  pixels: Coordinate[][],
  state: {
    context: CanvasRenderingContext2D
    feature: unknown
    resolution: number
    pixelRatio: number
  },
) {
  const ctx = state.context
  const i = (state.feature as Feature).get('i') as number
  const t = TOITS[i]!
  const ring = pixels[0]!
  const dy = (decalage(t.h) / state.resolution) * state.pixelRatio
  const cur = i === toit.value
  const ok = !locked && proches.value.has(i)
  const but = ETAPES[etape.value] && distanceToit(ETAPES[etape.value]!.p, t) <= RAYON_ETAPE

  for (let k = 0; k < ring.length - 1; k++) {
    const [ax, ay] = ring[k]! as [number, number]
    const [bx, by] = ring[k + 1]! as [number, number]
    // Murs plus clairs face au sud, plus sombres sur les côtés.
    const face = Math.abs(bx - ax) / (Math.hypot(bx - ax, by - ay) || 1)
    ctx.fillStyle = `hsl(32 22% ${38 + face * 22}%)`
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.lineTo(bx, by - dy)
    ctx.lineTo(ax, ay - dy)
    ctx.closePath()
    ctx.fill()
  }
  ctx.beginPath()
  ring.forEach(([x, y], k) => (k ? ctx.lineTo(x!, y! - dy) : ctx.moveTo(x!, y! - dy)))
  ctx.closePath()
  ctx.fillStyle = cur
    ? COLORS.moutarde
    : ok
      ? '#f3d47a'
      : `hsl(12 42% ${44 + Math.min(t.h, 40) * 0.45}%)`
  ctx.fill()
  ctx.lineWidth = (cur || ok || but ? 3 : 1) * state.pixelRatio
  ctx.strokeStyle = but ? COLORS.cassis : ok ? COLORS.moutarde : 'rgb(60 30 20 / .55)'
  ctx.stroke()
}

function buildMap() {
  const target = shell.value?.mapEl
  if (!target) return
  const plan = basemaps.state.urls.plan
  const base = plan ? tileLayer(plan, BASEMAPS.plan.maxZoom) : paperLayer()
  base.setOpacity(0.55)
  const features = TOITS.map((t, i) => {
    const pts: Coordinate[] = []
    for (let k = 0; k < t.ring.length; k += 2) pts.push([t.ring[k]!, t.ring[k + 1]!])
    const f = new Feature(new Polygon([pts]))
    f.set('i', i)
    return f
  })
  layer = new VectorLayer({
    source: new VectorSource({ features }),
    style: new Style({ renderer: dessiner as never }),
    renderOrder: (a, b) => (a.get('i') as number) - (b.get('i') as number),
    renderBuffer: 200,
  })
  const m = createMap(target, [base, layer], true)
  m.on('click', (e) => sauter(toitSous(TOITS, e.coordinate), e.coordinate))
  map.value = m
}

function placerChouette() {
  owl?.setPosition(surLeToit(owlPos, TOITS[toit.value]!.h))
}

function startGame() {
  const m = map.value
  if (!m) return
  result.value = null
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  scores.value = []
  etape.value = 0
  toit.value = toitLePlusProche(TOITS, PARCOURS[0]!.p)
  owlPos = pointVisible(TOITS, toit.value) ?? PARCOURS[0]!.p.slice()
  if (owl) m.removeOverlay(owl)
  owl = addOverlay(m, el('owl', OWL_SVG), [0, 0], { positioning: 'bottom-center' })
  placerChouette()
  m.getView().setCenter(owlPos)
  m.getView().setZoom(18)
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
  minimum.value = cheminMin(TOITS, toit.value, e.p)?.length ?? 0
  tone.value = null
  label.value = `Étape ${etape.value + 1} sur ${ETAPES.length} · de toit en toit jusqu’à`
  prompt.value = e.nom
  if (cible) m.removeOverlay(cible)
  const marque = el('arrow toits-cible', ARROW_HTML)
  marque.dataset.testid = 'toits-cible'
  marque.querySelector('.arrow-photo')?.append(photo(e))
  cible = addOverlay(m, marque, e.p, { positioning: 'bottom-center' })
  const [top, right, bottom, left] = shell.value?.padding() ?? [120, 18, 160, 18]
  m.getView().fit(buffer(boundingExtent([surLeToit(owlPos, TOITS[toit.value]!.h), e.p]), 40), {
    padding: [top + 70, right + 30, bottom + 30, left + 30],
    maxZoom: 18.3,
    duration: reduit() ? 0 : 600,
  })
  locked = false
  layer?.changed()
}

function sauter(vers: number, clic: Coordinate) {
  if (locked) return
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
  // Point au sol sous le toit touché.
  const arrivee: Coordinate = [clic[0]!, clic[1]! - decalage(b.h)]
  voler(arrivee, vers, () => {
    const e = ETAPES[etape.value]!
    if (distanceToit(e.p, b) <= RAYON_ETAPE) return etapeAtteinte()
    locked = false
    layer?.changed()
  })
}

function voler(vers: Coordinate, i: number, fin: () => void) {
  const from = surLeToit(owlPos, TOITS[toit.value]!.h)
  const to = surLeToit(vers, TOITS[i]!.h)
  const dur = reduit() ? 1 : 650
  const t0 = performance.now()
  owl?.getElement()?.classList.add('fly')
  layer?.changed()
  const tick = (now: number) => {
    if (!owl) return
    const k = Math.min(1, (now - t0) / dur)
    const arc = Math.sin(Math.PI * k) * Math.hypot(to[0]! - from[0]!, to[1]! - from[1]!) * 0.25
    owl.setPosition([from[0]! + (to[0]! - from[0]!) * k, from[1]! + (to[1]! - from[1]!) * k + arc])
    if (k < 1) return void requestAnimationFrame(tick)
    owl.getElement()?.classList.remove('fly')
    owlPos = vers
    toit.value = i
    placerChouette()
    fin()
  }
  requestAnimationFrame(tick)
}

function etapeAtteinte() {
  const pts = pointsEtape(sauts.value, minimum.value)
  scores.value.push(pts)
  shell.value?.flash(true)
  playSound('ok', prefs.muted)
  tone.value = 'ok'
  label.value = `${sauts.value} sauts (minimum ${minimum.value}) · +${pts} pts`
  prompt.value = `${ETAPES[etape.value]!.nom} atteint !`
  layer?.changed()
  later(() => {
    etape.value++
    commencerEtape()
  }, 1400)
}

function finir() {
  locked = true
  if (cible) map.value?.removeOverlay(cible)
  burst(18)
  bigText('Quelle voltige !')
  playSound('win', prefs.muted)
  prompt.value = 'Parcours des toits terminé !'
  layer?.changed()
  later(() => {
    const score = finalScore(scores.value, ETAPES.length)
    result.value = { score, previous: saveScore('toits', score) }
  }, 1600)
}

onMounted(async () => {
  await basemaps.whenReady()
  buildMap()
  startGame()
  exposeForE2e({
    state: () => ({ etape: etape.value, sauts: sauts.value, toit: toit.value, locked }),
    /** Chemin le plus court vers l'étape en cours (indices de toits). */
    chemin: () => cheminMin(TOITS, toit.value, ETAPES[etape.value]!.p),
    /** Centre la vue sur un point visible du toit i et renvoie son pixel à l'écran. */
    pixelDuToit: (i: number) => {
      const p = pointVisible(TOITS, i)
      const m = map.value
      if (!p || !m) return null
      const c = surLeToit(p, TOITS[i]!.h)
      m.getView().setCenter(c)
      m.renderSync()
      return m.getPixelFromCoordinate(c)
    },
  })
})

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  locked = true
  owl = null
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
      Touche un <b class="text-ink">toit en jaune</b> pour y sauter : on plane loin vers le bas, on
      grimpe mal. Pose-toi sur un toit <b class="text-cassis">bordé de cassis</b>, près de la photo.
    </p>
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
