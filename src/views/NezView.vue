<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import type Map from 'ol/Map'
import type Overlay from 'ol/Overlay'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { boundingExtent, buffer } from 'ol/extent'
import { Circle, Fill, Stroke, Style, Text } from 'ol/style'
import type { Coordinate } from 'ol/coordinate'
import GameShell from '@/components/GameShell.vue'
import MustardPot from '@/components/MustardPot.vue'
import PhotoImg from '@/components/PhotoImg.vue'
import TresorModal from '@/components/TresorModal.vue'
import ResultModal from '@/components/ResultModal.vue'
import { TRESORS } from '@/data/tresors'
import {
  distanceMeters,
  heatLevel,
  offsetDegrees,
  trend,
  type HeatLevel,
  type Trend,
} from '@/lib/geo'
import { NEZ_MAX_TAPS, NEZ_ROUNDS, finalScore, nezPoints } from '@/lib/scoring'
import { BASEMAPS } from '@/lib/basemaps'
import { COLORS, addOverlay, createMap, el, paperLayer, tileLayer } from '@/lib/olkit'
import { iconSvg } from '@/lib/icons'
import { bigText, burst, shake } from '@/lib/effects'
import { playSound, vibrate } from '@/lib/sfx'
import { shuffle } from '@/lib/random'
import { useBasemaps } from '@/composables/useBasemaps'
import { usePreferences } from '@/composables/usePreferences'
import { clearE2e, exposeForE2e } from '@/composables/useE2eHook'
import type { Tresor } from '@/types'

const HEAT = [
  { nom: 'Mayonnaise', sub: 'Aucun goût. Tu es loin, très loin.', color: '#efe3bf' },
  { nom: 'Douce', sub: 'Ça picote à peine.', color: '#f2d36b' },
  { nom: 'Mi-forte', sub: 'Les narines frémissent.', color: '#e8b923' },
  { nom: 'Forte', sub: 'Les yeux commencent à piquer !', color: '#e09200' },
  { nom: 'Extra-forte', sub: 'Ça brûle, tu y es presque !', color: '#d9571c' },
  { nom: 'Ça monte au nez !', sub: '', color: '#c8402f' },
] as const
const TREND_TEXT: Record<Trend, string> = {
  chaud: 'Ça chauffe !',
  froid: 'Ça refroidit…',
  pareil: 'Pareil',
}

const router = useRouter()
const basemaps = useBasemaps()
const { prefs, saveScore } = usePreferences()

const shell = ref<InstanceType<typeof GameShell>>()
const map = shallowRef<Map>()
const marks = new VectorSource()
let overlays: Overlay[] = []
let timers: number[] = []

const queue = ref<Tresor[]>([])
const round = ref(0)
const scores = ref<number[]>([])
const taps = ref(0)
const level = ref<HeatLevel | null>(null)
const trendText = ref('')
const label = ref('')
const prompt = ref('')
const tone = ref<'ok' | 'ko' | null>(null)
const modal = ref<'intro' | 'legend' | null>(null)
const reviewing = ref(false)
const lastFound = ref(false)
const lastPoints = ref(0)
const result = ref<{ score: number; previous?: number } | null>(null)
let locked = true
let previousDistance: number | null = null

const current = computed(() => queue.value[round.value - 1])
const runningScore = computed(() =>
  scores.value.length
    ? Math.round(scores.value.reduce((a, b) => a + b, 0) / scores.value.length)
    : 0,
)
const photoBase = computed(() => (basemaps.state.urls.ortho ? 'ortho' : 'plan') as 'ortho' | 'plan')
const attribution = computed(() => basemaps.attribution(photoBase.value))

const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function buildMap() {
  const target = shell.value?.mapEl
  if (!target) return
  const urls = basemaps.state.urls
  const base = urls.ortho
    ? tileLayer(urls.ortho, BASEMAPS.ortho.maxZoom)
    : urls.plan
      ? tileLayer(urls.plan, BASEMAPS.plan.maxZoom)
      : paperLayer()
  const m = createMap(target, [base, new VectorLayer({ source: marks })], true)
  m.on('click', (e) => onTap(e.coordinate))
  map.value = m
}

const allExtent = () => buffer(boundingExtent(TRESORS.map((t) => t.p)), 250)

function startGame() {
  result.value = null
  queue.value = shuffle(TRESORS).slice(0, NEZ_ROUNDS)
  round.value = 0
  scores.value = []
  nextRound()
}

function clearMarks() {
  marks.clear()
  overlays.forEach((o) => map.value?.removeOverlay(o))
  overlays = []
}

function nextRound() {
  if (round.value >= NEZ_ROUNDS) return finishGame()
  round.value++
  taps.value = 0
  level.value = null
  trendText.value = ''
  previousDistance = null
  tone.value = null
  clearMarks()
  label.value = `Trésor ${round.value} sur ${NEZ_ROUNDS} · touche la photo pour la revoir`
  prompt.value = 'Retrouve ce lieu'
  map.value
    ?.getView()
    .fit(allExtent(), { padding: shell.value?.padding(), duration: round.value > 1 ? 700 : 0 })
  reviewing.value = false
  modal.value = 'intro'
  locked = false
}

function onTap(p: Coordinate) {
  const t = current.value
  if (locked || modal.value || !t) return
  taps.value++
  const d = distanceMeters(p, t.p)
  const l = heatLevel(d, t.r)
  const tr = trend(previousDistance, d)
  previousDistance = d
  trendText.value = tr ? TREND_TEXT[tr] : ''
  level.value = l

  const dot = new Feature(new Point(p))
  dot.setStyle(
    new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: HEAT[l].color }),
        stroke: new Stroke({ color: COLORS.ink, width: 2 }),
      }),
      text: new Text({
        text: String(taps.value),
        font: '800 10px Figtree, sans-serif',
        fill: new Fill({ color: COLORS.ink }),
      }),
    }),
  )
  marks.addFeature(dot)

  if (l === 5) return endRound(true)
  if (l >= 3) shake([shell.value?.mapEl, shell.value?.topEl])
  playSound(l >= 3 ? 'ok' : 'tick', prefs.muted)
  vibrate(l * 15)
  if (taps.value >= NEZ_MAX_TAPS) endRound(false)
}

function endRound(found: boolean) {
  const t = current.value
  const m = map.value
  if (!t || !m) return
  locked = true
  lastFound.value = found
  lastPoints.value = nezPoints(taps.value, found)
  scores.value.push(lastPoints.value)
  overlays.push(addOverlay(m, el('treasure-pin', iconSvg(t.ico)), t.p))
  overlays.push(addOverlay(m, el('fx-ring'), t.p))
  if (found) {
    shake([shell.value?.mapEl, shell.value?.topEl], true)
    burst()
    bigText('ÇA MONTE AU NEZ !')
    playSound('win', prefs.muted)
    label.value = `Trouvé en ${taps.value} essai${taps.value > 1 ? 's' : ''}`
    tone.value = 'ok'
  } else {
    playSound('ko', prefs.muted)
    level.value = null
    label.value = 'Dix essais, le nez est saturé'
    tone.value = 'ko'
  }
  prompt.value = t.nom
  m.getView().animate({ center: t.p, zoom: t.r > 100 ? 14.5 : 17, duration: 900 })
  later(() => (modal.value = 'legend'), found ? 1700 : 1300)
}

function onModalNext() {
  if (modal.value === 'legend') {
    modal.value = null
    nextRound()
  } else {
    modal.value = null
  }
}

function finishGame() {
  const score = finalScore(scores.value, NEZ_ROUNDS)
  const previous = saveScore('nez', score)
  if (score >= 70) playSound('win', prefs.muted)
  result.value = { score, previous }
}

function reviewPhoto() {
  if (locked || modal.value) return
  reviewing.value = true
  modal.value = 'intro'
}

onMounted(async () => {
  await basemaps.whenReady()
  buildMap()
  startGame()
  exposeForE2e({
    /** Centre la vue près du trésor et renvoie le pixel (client) du trésor décalé de dLon/dLat degrés. */
    pixelNearTarget: (dLon: number, dLat: number) => {
      const t = current.value
      const m = map.value
      if (!t || !m) return null
      const q = offsetDegrees(t.p, dLon, dLat)
      // Le recadrage animé du tour précédent peut laisser la vue zoomée : le point serait hors écran.
      m.getView().cancelAnimations()
      m.getView().fit(allExtent(), { padding: shell.value?.padding() })
      m.getView().setCenter(offsetDegrees(t.p, dLon / 2, dLat / 2))
      m.renderSync()
      const px = m.getPixelFromCoordinate(q)
      const rect = m.getTargetElement()?.getBoundingClientRect()
      if (!rect) return null
      return px ? [px[0]! + rect.left, px[1]! + rect.top] : null
    },
    state: () => ({ round: round.value, taps: taps.value, level: level.value, modal: modal.value }),
  })
})

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  map.value?.setTarget(undefined)
  clearE2e()
})
</script>

<template>
  <GameShell
    ref="shell"
    title="Ça monte au nez !"
    :label="label"
    :prompt="prompt"
    :tone="tone"
    :rounds="NEZ_ROUNDS"
    :scores="scores"
    :score="runningScore"
    :attribution="attribution"
    :heat="level"
    @quit="router.push('/')"
  >
    <template #thumb>
      <button
        v-if="current"
        type="button"
        class="float-right ml-2.5 size-15 overflow-hidden rounded-xl border-2 border-white shadow-md md:size-18"
        aria-label="Revoir la photo du lieu"
        data-testid="thumb"
        @click="reviewPhoto"
      >
        <PhotoImg :photo="current" :icon="current.ico" class="size-full" />
      </button>
    </template>

    <div class="col-span-2 flex items-center gap-3.5" data-testid="nez-tray">
      <MustardPot :level="level" />
      <div class="min-w-0">
        <p
          class="font-display text-2xl leading-tight font-extrabold md:text-[28px]"
          data-testid="heat-name"
        >
          {{ level === null ? 'Renifle la carte' : HEAT[level].nom }}
        </p>
        <p class="text-[14.5px] text-muted">
          {{
            level === null
              ? 'Touche un endroit : le pot de moutarde te dira si tu chauffes.'
              : HEAT[level].sub
          }}
        </p>
        <p
          class="mt-1.5 flex gap-2.5 text-[12.5px] font-extrabold tracking-wide text-muted uppercase"
        >
          <span
            >Essai <b class="text-ink">{{ taps }}</b> / {{ NEZ_MAX_TAPS }}</span
          >
          <span class="text-tuile">{{ trendText }}</span>
        </p>
      </div>
    </div>
  </GameShell>

  <TresorModal
    v-if="modal && current"
    :tresor="current"
    :mode="modal"
    :round="round"
    :total="NEZ_ROUNDS"
    :taps="taps"
    :points="lastPoints"
    :found="lastFound"
    :last="round >= NEZ_ROUNDS"
    :again="reviewing"
    @next="onModalNext"
  />
  <ResultModal
    v-if="result"
    title="Ça monte au nez !"
    :score="result.score"
    :previous="result.previous"
    @replay="startGame"
    @back="router.push('/')"
  />
</template>
