<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type Map from 'ol/Map'
import PhotoImg from '@/components/PhotoImg.vue'
import { TRESORS } from '@/data/tresors'
import { PARCOURS } from '@/data/parcours'
import { BASEMAPS } from '@/lib/basemaps'
import { METROPOLE_EXTENT, createMap, outlineLayer, paperLayer, tileLayer } from '@/lib/olkit'
import { commonsPage } from '@/lib/photos'
import { iconSvg } from '@/lib/icons'
import { tuilesPattern } from '@/lib/effects'
import { useBasemaps } from '@/composables/useBasemaps'
import { usePreferences } from '@/composables/usePreferences'
import type { GameId, IconName, PhotoRef } from '@/types'

interface GameCard {
  id: GameId
  to: string
  name: string
  desc: string
  icon: IconName
  cover: PhotoRef
}

const GAMES: GameCard[] = [
  {
    id: 'nez',
    to: '/nez',
    name: 'Ça monte au nez !',
    desc: 'Un lieu dijonnais en photo, à retrouver sur la carte. Le pot de moutarde te dit si tu chauffes, jusqu’à ce que ça monte au nez.',
    icon: 'pot',
    cover: TRESORS.find((t) => t.id === 'maille') ?? TRESORS[0]!,
  },
  {
    id: 'chouette',
    to: '/chouette',
    name: 'Sauve la chouette',
    desc: 'La chouette s’est envolée ! Touche les flèches de bronze du parcours avant elle, et méfie-toi des pigeons.',
    icon: 'owl',
    cover: PARCOURS[PARCOURS.length - 1]!,
  },
  {
    id: 'toits',
    to: '/toits',
    name: 'De toit en toit',
    desc: 'Incarne la chouette et file du jardin Darcy à Notre-Dame en sautant de toit en toit, sur les vrais bâtiments de Dijon en 3D, en grappillant les pots de moutarde.',
    icon: 'roof',
    cover: PARCOURS.find((e) => e.id === 'parcours-tour') ?? PARCOURS[0]!,
  },
]

const basemaps = useBasemaps()
const { prefs } = usePreferences()
const bgEl = ref<HTMLDivElement>()
const bgMap = shallowRef<Map>()
const tuiles = ref({ url: '', largeur: 0, hauteur: 0 })
const logo = `${import.meta.env.BASE_URL}logo_atolcd_marque_tagline_cmjn.svg`
let drifting = false

const total = computed(() => GAMES.reduce((sum, g) => sum + (prefs.records[g.id] ?? 0), 0))
const credits = computed(() => {
  const seen = new Set<string>()
  return [...TRESORS, ...PARCOURS.slice(1)].filter((p) => !seen.has(p.photo) && seen.add(p.photo))
})

const SPOTS = [TRESORS[0]!.p, PARCOURS[1]!.p, PARCOURS[4]!.p, PARCOURS[10]!.p]

function drift(i = 0) {
  const view = bgMap.value?.getView()
  if (!view || !drifting) return
  view.animate(
    { center: SPOTS[i % SPOTS.length], duration: 22000, easing: (t) => t },
    (ok) => ok && drift(i + 1),
  )
}

onMounted(async () => {
  tuiles.value = tuilesPattern()
  await basemaps.whenReady()
  if (!bgEl.value) return
  const ortho = basemaps.state.urls.ortho
  const layers = ortho
    ? [tileLayer(ortho, BASEMAPS.ortho.maxZoom)]
    : [paperLayer(), outlineLayer(false)]
  const m = createMap(bgEl.value, layers, false)
  bgMap.value = m
  if (ortho) {
    m.getView().setCenter(SPOTS[0])
    m.getView().setZoom(14.5)
    drifting = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    drift(1)
  } else {
    m.getView().fit(METROPOLE_EXTENT, { padding: [40, 20, window.innerHeight * 0.45, 20] })
  }
})

onBeforeUnmount(() => {
  drifting = false
  bgMap.value?.setTarget(undefined)
})
</script>

<template>
  <div ref="bgEl" class="fixed inset-0" aria-hidden="true" />
  <main class="home-scroll fixed inset-0 overflow-y-auto">
    <div
      class="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-[calc(18px+env(safe-area-inset-top))] pb-8 md:gap-6 md:px-8 md:pt-10"
    >
      <div
        class="tuiles-bandeau"
        :style="{
          backgroundImage: `url(${tuiles.url})`,
          backgroundSize: `${tuiles.largeur}px ${tuiles.hauteur}px`,
          height: `${tuiles.hauteur}px`,
        }"
      />

      <section class="glass flex flex-col gap-2 rounded-2xl p-5 md:p-8">
        <p class="text-xs font-extrabold tracking-widest text-cassis uppercase">
          GeoDataDays 2027 · Dijon
        </p>
        <div class="flex items-center justify-between gap-3">
          <h1
            class="min-w-0 font-display text-[clamp(30px,8vw,64px)] leading-none font-extrabold text-balance"
          >
            Géo<span class="text-tuile">Chouette</span>
          </h1>
          <a href="https://www.atolcd.com" target="_blank" rel="noopener" class="shrink-0">
            <img :src="logo" alt="Atol CD" class="logo-atolcd" data-testid="logo-atolcd" />
          </a>
        </div>
        <p class="max-w-prose text-muted md:text-lg">
          Trois défis cartographiques autour des légendes de Dijon : renifler les trésors de la
          ville avec un pot de moutarde, rattraper la chouette sur son parcours de bronze et voler
          avec elle de toit en toit. Chaque jeu est noté sur 100.
        </p>
        <div class="mt-1 flex flex-wrap items-center gap-2.5">
          <span
            class="rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white"
            data-testid="total"
          >
            <b class="font-display text-lg text-moutarde-500 tabular-nums">{{ total }}</b> /
            {{ GAMES.length * 100 }} pts
          </span>
          <UButton
            color="neutral"
            variant="soft"
            class="rounded-full"
            @click="prefs.muted = !prefs.muted"
          >
            {{ prefs.muted ? 'Son coupé' : 'Son activé' }}
          </UButton>
          <UBadge v-if="!basemaps.state.ready" color="neutral" variant="soft" size="lg"
            >Chargement des fonds IGN…</UBadge
          >
        </div>
        <UAlert
          v-if="basemaps.state.ready && !basemaps.state.urls.ortho && !basemaps.state.urls.plan"
          color="warning"
          variant="soft"
          title="Fonds IGN injoignables"
          description="Le jeu reste jouable sur une carte simplifiée. Vérifie la connexion ou le proxy pour retrouver la photo aérienne et le Plan IGN."
          class="mt-2"
        />
      </section>

      <ul class="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
        <li v-for="g in GAMES" :key="g.id">
          <RouterLink :to="g.to" class="game-card glass group" :data-testid="`card-${g.id}`">
            <div class="relative h-40 overflow-hidden md:h-56">
              <PhotoImg
                :photo="g.cover"
                :icon="g.icon"
                class="size-full transition-transform duration-500 group-hover:scale-105"
              />
              <span
                class="absolute top-3 right-3 rounded-xl bg-white/95 px-2.5 py-1.5 text-right shadow"
              >
                <b class="block font-display text-xl leading-none tabular-nums">{{
                  prefs.records[g.id] ?? '–'
                }}</b>
                <small class="text-[10px] font-bold tracking-wider text-muted uppercase"
                  >record</small
                >
              </span>
            </div>
            <div class="flex flex-1 flex-col gap-2 p-4 md:p-5">
              <div class="flex items-center gap-2.5">
                <!-- eslint-disable-next-line vue/no-v-html -- SVG interne -->
                <span
                  class="grid size-9 place-items-center rounded-xl bg-moutarde-500 text-ink [&>svg]:size-5"
                  v-html="iconSvg(g.icon)"
                />
                <h2 class="font-display text-xl font-semibold md:text-2xl">{{ g.name }}</h2>
              </div>
              <p class="text-[15px] text-muted">{{ g.desc }}</p>
              <span class="mt-auto pt-2 font-bold text-ink">Jouer →</span>
            </div>
          </RouterLink>
        </li>
      </ul>

      <RouterLink
        to="/visite"
        class="game-card glass group h-auto! flex-row! items-center gap-3 p-4 md:p-5"
        data-testid="card-visite"
      >
        <!-- eslint-disable-next-line vue/no-v-html -- SVG interne -->
        <span
          class="grid size-11 shrink-0 place-items-center rounded-xl bg-cassis text-white [&>svg]:size-6"
          v-html="iconSvg('pin')"
        />
        <span class="flex min-w-0 flex-1 flex-col">
          <b class="font-display text-lg md:text-xl">Première fois à Dijon ?</b>
          <span class="text-[15px] text-muted"
            >La visite express : l’essentiel du centre historique dans l’ordre le plus court, à
            pied, depuis la gare.</span
          >
        </span>
        <span class="shrink-0 font-bold text-ink">Visiter →</span>
      </RouterLink>

      <details class="glass rounded-2xl px-4 py-3 text-sm text-muted">
        <summary class="cursor-pointer font-bold">Crédits photos (Wikimedia Commons)</summary>
        <ul class="mt-2 grid gap-1 pl-4 md:grid-cols-2">
          <li v-for="p in credits" :key="p.photo" class="list-disc">
            <a :href="commonsPage(p.photo)" target="_blank" rel="noopener" class="underline">{{
              p.nom
            }}</a>
            :
            {{ p.credit }}
          </li>
        </ul>
      </details>
      <p class="px-1 text-xs text-muted">
        Fonds de carte : IGN Géoplateforme (Plan IGN, BD ORTHO). Contours des communes : IGN Admin
        Express. Bâtiments : IGN BD TOPO. Moteur cartographique : OpenLayers. Une application Atol
        CD pour les GeoDataDays 2027.
      </p>
    </div>
  </main>
</template>
