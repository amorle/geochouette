<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import type Map from 'ol/Map'
import type Overlay from 'ol/Overlay'
import Feature from 'ol/Feature'
import LineString from 'ol/geom/LineString'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Stroke, Style } from 'ol/style'
import { fromLonLat } from 'ol/proj'
import PhotoImg from '@/components/PhotoImg.vue'
import PhotoCredit from '@/components/PhotoCredit.vue'
import { PARCOURS } from '@/data/parcours'
import { TRESORS } from '@/data/tresors'
import { BASEMAPS } from '@/lib/basemaps'
import { COLORS, addOverlay, createMap, el, paperLayer, tileLayer } from '@/lib/olkit'
import { bilanVisite, ordreOptimal } from '@/lib/visite'
import { useBasemaps } from '@/composables/useBasemaps'
import type { Etape, Tresor } from '@/types'

/** Lieux plus éloignés du centre, proposés en option. */
const OPTIONS = TRESORS.filter((t) => t.id === 'puits' || t.id === 'lac')

function calculer(lieux: (Etape | Tresor)[]) {
  const pts = lieux.map((e) => e.p)
  const ordre = ordreOptimal(pts)
  return { etapes: ordre.map((i) => lieux[i]!), ...bilanVisite(pts, ordre) }
}
const COURTE = calculer(PARCOURS)
const LONGUE = calculer([...PARCOURS, ...OPTIONS])
const fmtKm = (m: number) => (m / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const plusKm = fmtKm(LONGUE.metres - COURTE.metres)

const router = useRouter()
const basemaps = useBasemaps()
const mapEl = ref<HTMLDivElement>()
const panelEl = ref<HTMLElement>()
const map = shallowRef<Map>()
const avecOptions = ref(false)
const visite = computed(() => (avecOptions.value ? LONGUE : COURTE))
const courant = ref(0)
const etape = computed(() => visite.value.etapes[courant.value]!)
const km = computed(() => fmtKm(visite.value.metres))
const duree = computed(() => {
  const min = visite.value.minutes
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`
})
const localise = ref<'off' | 'on' | 'ko'>('off')
let pins: Overlay[] = []
let moi: Overlay | null = null
let suivi: number | null = null
const trace = new Feature<LineString>()
trace.setStyle([
  new Style({ stroke: new Stroke({ color: 'rgba(255,255,255,.9)', width: 8 }) }),
  new Style({ stroke: new Stroke({ color: COLORS.cassis, width: 4, lineDash: [10, 8] }) }),
])

const attribution = computed(() =>
  basemaps.attribution(basemaps.state.urls.plan ? 'plan' : 'ortho'),
)
const reduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Marges laissées autour de la carte : panneau en bas (téléphone) ou à gauche (ordinateur). */
function padding(): [number, number, number, number] {
  const r = panelEl.value?.getBoundingClientRect()
  if (r && window.innerWidth >= 768) return [80, 30, 30, r.right + 30]
  return [80, 30, (r ? window.innerHeight - r.top : 200) + 20, 30]
}

function centrer() {
  const [x, y] = etape.value.p
  map.value?.getView().fit([x!, y!, x!, y!], {
    padding: padding(),
    maxZoom: 17.5,
    duration: reduit() ? 0 : 600,
  })
}

/** Trace l'itinéraire et ses repères numérotés, puis cadre tout le parcours. */
function dessiner() {
  const m = map.value
  if (!m) return
  const etapes = visite.value.etapes
  trace.setGeometry(new LineString(etapes.map((e) => e.p)))
  pins.forEach((o) => m.removeOverlay(o))
  pins = etapes.map((e, k) => {
    const pin = document.createElement('button')
    pin.className = k === courant.value ? 'visite-pin actif' : 'visite-pin'
    pin.textContent = String(k + 1)
    pin.setAttribute('aria-label', `Étape ${k + 1} : ${e.nom}`)
    pin.dataset.testid = 'visite-pin'
    pin.addEventListener('click', () => (courant.value = k))
    return addOverlay(m, pin, e.p, { stopEvent: true })
  })
  m.updateSize()
  m.getView().cancelAnimations()
  m.getView().fit(trace.getGeometry()!.getExtent(), { padding: padding(), maxZoom: 17 })
}

watch(courant, (i) => {
  pins.forEach((p, k) => p.getElement()?.classList.toggle('actif', k === i))
  centrer()
})

watch(avecOptions, () => {
  courant.value = 0
  // Après le watcher de `courant`, pour que le cadrage global l'emporte sur le centrage.
  nextTick(dessiner)
})

function localiser() {
  if (suivi !== null || !navigator.geolocation) return
  suivi = navigator.geolocation.watchPosition(
    ({ coords }) => {
      const p = fromLonLat([coords.longitude, coords.latitude])
      if (!moi && map.value) moi = addOverlay(map.value, el('visite-moi'), p)
      moi?.setPosition(p)
      if (localise.value !== 'on') map.value?.getView().animate({ center: p, duration: 400 })
      localise.value = 'on'
    },
    () => (localise.value = 'ko'),
    { enableHighAccuracy: true },
  )
}

onMounted(async () => {
  await basemaps.whenReady()
  if (!mapEl.value) return
  const urls = basemaps.state.urls
  const fond = urls.plan
    ? tileLayer(urls.plan, BASEMAPS.plan.maxZoom)
    : urls.ortho
      ? tileLayer(urls.ortho, BASEMAPS.ortho.maxZoom)
      : paperLayer()
  map.value = createMap(
    mapEl.value,
    [fond, new VectorLayer({ source: new VectorSource({ features: [trace] }) })],
    true,
  )
  dessiner()
})

onBeforeUnmount(() => {
  if (suivi !== null) navigator.geolocation.clearWatch(suivi)
  map.value?.setTarget(undefined)
})
</script>

<template>
  <div class="fixed inset-0 overflow-hidden bg-paper">
    <div ref="mapEl" class="absolute inset-0" data-testid="map" />

    <div class="game-top">
      <div class="glass mx-auto flex w-full max-w-5xl items-center gap-2.5 rounded-full p-1.5">
        <UButton
          color="neutral"
          variant="solid"
          class="size-9.5 shrink-0 justify-center rounded-full"
          aria-label="Retour à l’accueil"
          @click="router.push('/')"
        >
          <svg
            viewBox="0 0 24 24"
            class="size-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </UButton>
        <span class="min-w-0 flex-1 truncate font-display text-[15px] font-semibold md:text-lg"
          >Visite express de Dijon</span
        >
        <span
          class="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white tabular-nums"
          data-testid="visite-bilan"
        >
          {{ km }} km · {{ duree }}
        </span>
      </div>
    </div>

    <section ref="panelEl" class="glass visite-panel" data-testid="visite-etape">
      <div class="flex items-center gap-2">
        <UButton
          color="neutral"
          variant="soft"
          :disabled="courant === 0"
          aria-label="Étape précédente"
          @click="courant--"
          >←</UButton
        >
        <p class="flex-1 text-center text-xs font-extrabold tracking-widest text-cassis uppercase">
          Étape {{ courant + 1 }} sur {{ visite.etapes.length }}
        </p>
        <UButton
          :disabled="courant === visite.etapes.length - 1"
          aria-label="Étape suivante"
          data-testid="visite-suivante"
          @click="courant++"
          >→</UButton
        >
      </div>
      <h2 class="font-display text-2xl leading-tight font-extrabold" data-testid="visite-nom">
        {{ etape.nom }}
      </h2>
      <PhotoImg
        :photo="etape"
        icon="pin"
        :alt="etape.nom"
        class="visite-photo photo-contain rounded-xl"
      />
      <PhotoCredit :photo="etape" />
      <p class="text-[15px] leading-relaxed">{{ etape.txt }}</p>
      <div class="flex flex-wrap items-center gap-2">
        <UButton color="neutral" variant="soft" size="sm" @click="centrer"
          >Voir sur la carte</UButton
        >
        <UButton
          v-if="localise !== 'on'"
          color="neutral"
          variant="soft"
          size="sm"
          @click="localiser"
          >Me localiser</UButton
        >
        <span v-if="localise === 'ko'" class="text-xs text-ko">Position indisponible</span>
      </div>
      <USwitch
        v-model="avecOptions"
        data-testid="visite-options"
        label="Ajouter le puits de Moïse et le lac Kir"
        :description="`+${plusKm} km hors du centre : vélo ou bus conseillé pour ce détour.`"
      />
      <p class="text-[11px] text-muted">
        Parcours optimisé à pied (distance estimée, {{ visite.etapes.length }} arrêts de quelques
        minutes), départ à 5 min de la gare. {{ attribution }}
      </p>
    </section>
  </div>
</template>
