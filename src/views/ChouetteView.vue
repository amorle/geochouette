<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import type Map from 'ol/Map'
import type Overlay from 'ol/Overlay'
import { boundingExtent, buffer } from 'ol/extent'
import type { Coordinate } from 'ol/coordinate'
import GameShell from '@/components/GameShell.vue'
import ResultModal from '@/components/ResultModal.vue'
import PhotoImg from '@/components/PhotoImg.vue'
import PhotoCredit from '@/components/PhotoCredit.vue'
import { PARCOURS } from '@/data/parcours'
import { BASEMAPS } from '@/lib/basemaps'
import { addOverlay, createMap, el, paperLayer, tileLayer } from '@/lib/olkit'
import { ARROW_HTML, OWL_SVG, PIGEON_SVG, iconSvg } from '@/lib/icons'
import { photoSources } from '@/lib/photos'
import { CHASE_LIVES, chaseDuration, chasePoints, finalScore, pigeonCount } from '@/lib/scoring'
import { bigText, burst, shake } from '@/lib/effects'
import { playSound } from '@/lib/sfx'
import { useBasemaps } from '@/composables/useBasemaps'
import { usePreferences } from '@/composables/usePreferences'
import { clearE2e, exposeForE2e } from '@/composables/useE2eHook'
import type { Etape } from '@/types'

const STEPS = PARCOURS.length - 1

const router = useRouter()
const basemaps = useBasemaps()
const { prefs, saveScore } = usePreferences()

const shell = ref<InstanceType<typeof GameShell>>()
const map = shallowRef<Map>()
let owl: Overlay | null = null
let owlPos: Coordinate = PARCOURS[0]!.p.slice()
let overlays: Overlay[] = []
let timers: number[] = []
let stepId = 0
let locked = true

const done = ref(0)
const scores = ref<number[]>([])
const lives = ref(CHASE_LIVES)
const label = ref('')
const prompt = ref('')
const tone = ref<'ok' | 'ko' | null>(null)
const photoCredit = ref('')
const result = ref<{ score: number; previous?: number } | null>(null)
/** Étape atteinte dont on affiche la fiche avant de repartir. */
const detail = ref<Etape | null>(null)

const base = computed(() => (basemaps.state.urls.plan ? 'plan' : 'ortho') as 'plan' | 'ortho')
const attribution = computed(
  () =>
    basemaps.attribution(base.value) +
    (photoCredit.value ? ` · Photo : ${photoCredit.value}, Wikimedia Commons` : ''),
)
const runningScore = computed(() =>
  scores.value.length
    ? Math.round(scores.value.reduce((a, b) => a + b, 0) / scores.value.length)
    : 0,
)

const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function clearOverlays() {
  overlays.forEach((o) => map.value?.removeOverlay(o))
  overlays = []
}

/** Image d'une étape, avec repli sur Commons puis sur une icône. */
function photoElement(etape: Etape): HTMLElement {
  const sources = photoSources(etape)
  const img = new Image()
  img.alt = etape.nom
  img.decoding = 'async'
  img.onerror = () => {
    const next = sources.shift()
    if (next) img.src = next
    else img.replaceWith(el('photo-fallback', iconSvg('owl')))
  }
  img.src = sources.shift() ?? ''
  return img
}

function buildMap() {
  const target = shell.value?.mapEl
  if (!target) return
  const urls = basemaps.state.urls
  const layer = urls.plan
    ? tileLayer(urls.plan, BASEMAPS.plan.maxZoom)
    : urls.ortho
      ? tileLayer(urls.ortho, BASEMAPS.ortho.maxZoom)
      : paperLayer()
  map.value = createMap(target, [layer], false)
}

function startGame() {
  const m = map.value
  if (!m) return
  result.value = null
  detail.value = null
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  clearOverlays()
  done.value = 0
  scores.value = []
  lives.value = CHASE_LIVES
  owlPos = PARCOURS[0]!.p.slice()
  if (owl) m.removeOverlay(owl)
  owl = addOverlay(m, el('owl', OWL_SVG), owlPos)
  m.getView().setCenter(owlPos)
  m.getView().setZoom(17.3)
  tone.value = null
  label.value = `${PARCOURS[0]!.nom} · inspiré du parcours de la chouette`
  prompt.value = 'Attention, elle s’envole…'
  later(step, 1600)
}

function step() {
  const m = map.value
  const i = done.value + 1
  if (!m) return
  if (i > STEPS) return endGame()
  const target = PARCOURS[i]!
  const id = ++stepId
  locked = true
  clearOverlays()
  tone.value = null
  label.value = `Étape ${i} sur ${STEPS} · direction`
  prompt.value = target.nom
  const [top, right, bottom, left] = shell.value?.padding() ?? [120, 18, 160, 18]
  m.getView().fit(buffer(boundingExtent([owlPos, target.p]), 30), {
    padding: [top + 50, right + 42, bottom + 50, left + 42],
    maxZoom: 17.6,
    duration: 550,
    callback: () => {
      if (stepId === id) spawn(target, i, id)
    },
  })
}

function spawn(target: Etape, i: number, id: number) {
  const m = map.value
  if (!m) return
  const duration = chaseDuration(i)
  const t0 = performance.now()
  locked = false
  photoCredit.value = target.credit

  const arrow = el('arrow', ARROW_HTML)
  arrow.dataset.testid = 'arrow'
  arrow.style.setProperty('--t', `${duration}s`)
  arrow.querySelector('.arrow-photo')?.append(photoElement(target))
  arrow.addEventListener('pointerdown', (ev) => {
    ev.preventDefault()
    ev.stopPropagation()
    if (locked || stepId !== id) return
    locked = true
    stepId++
    const pts = chasePoints((performance.now() - t0) / 1000, duration)
    done.value++
    scores.value.push(pts)
    clearOverlays()
    const pop = el('fx-pop', `+${pts}`)
    overlays.push(addOverlay(m, pop, target.p, { positioning: 'bottom-center', offset: [0, -46] }))
    shell.value?.flash(true)
    playSound('ok', prefs.muted)
    label.value = 'Bien rattrapée !'
    tone.value = 'ok'
    flyOwl(target.p, () => later(() => (detail.value = target), 250))
  })
  overlays.push(addOverlay(m, arrow, target.p, { stopEvent: true }))

  // Pigeons pièges, placés loin de la flèche et de la chouette
  const size = m.getSize() ?? [400, 800]
  const [top, , bottom] = shell.value?.padding() ?? [120, 18, 160, 18]
  const ap = m.getPixelFromCoordinate(target.p)
  const op = m.getPixelFromCoordinate(owlPos)
  for (let k = 0; k < pigeonCount(i); k++) {
    let q: [number, number] = [0, 0]
    for (let tries = 0; tries < 60; tries++) {
      q = [
        40 + Math.random() * (size[0]! - 80),
        top + 30 + Math.random() * Math.max(10, size[1]! - top - bottom - 60),
      ]
      const farFromArrow = !ap || Math.hypot(q[0] - ap[0]!, q[1] - ap[1]!) >= 115
      const farFromOwl = !op || Math.hypot(q[0] - op[0]!, q[1] - op[1]!) >= 70
      if (farFromArrow && farFromOwl) break
    }
    const coord = m.getCoordinateFromPixel(q)
    if (!coord) continue
    const pigeon = el('pigeon', PIGEON_SVG)
    pigeon.dataset.testid = 'pigeon'
    pigeon.addEventListener('pointerdown', (ev) => {
      ev.preventDefault()
      ev.stopPropagation()
      if (locked || stepId !== id) return
      pigeon.classList.add('flee')
      loseLife('Roucoulou… c’était un pigeon !')
      if (lives.value <= 0) {
        locked = true
        stepId++
        later(endGame, 900)
      }
    })
    overlays.push(addOverlay(m, pigeon, coord, { stopEvent: true }))
  }

  later(() => {
    if (locked || stepId !== id) return
    locked = true
    stepId++
    clearOverlays()
    loseLife('Trop lent ! La chouette s’impatiente')
    later(() => (lives.value <= 0 ? endGame() : step()), 1200)
  }, duration * 1000)
}

function nextStep() {
  detail.value = null
  step()
}

function loseLife(message: string) {
  lives.value--
  shell.value?.flash(false)
  shake([shell.value?.mapEl, shell.value?.topEl])
  playSound('ko', prefs.muted)
  label.value = message
  tone.value = 'ko'
}

function flyOwl(to: Coordinate, done: () => void) {
  const from = owlPos.slice()
  const t0 = performance.now()
  const dx = to[0]! - from[0]!
  const dy = to[1]! - from[1]!
  const len = Math.hypot(dx, dy) || 1
  owl?.getElement()?.classList.add('fly')
  const tick = (now: number) => {
    if (!owl) return
    const k = Math.min(1, (now - t0) / 850)
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
    const arc = Math.sin(Math.PI * e) * len * 0.18
    owlPos = [from[0]! + dx * e - (dy / len) * arc, from[1]! + dy * e + (dx / len) * arc]
    owl.setPosition(owlPos)
    if (k < 1) requestAnimationFrame(tick)
    else {
      owlPos = to.slice()
      owl.getElement()?.classList.remove('fly')
      done()
    }
  }
  requestAnimationFrame(tick)
}

function endGame() {
  clearOverlays()
  const m = map.value
  if (done.value >= STEPS) {
    burst(18)
    bigText('Chouette sauvée !')
    playSound('win', prefs.muted)
    label.value = 'Retour sur son contrefort de Notre-Dame'
    prompt.value = 'La chouette est rentrée !'
    tone.value = 'ok'
    m?.getView().animate({ center: owlPos, zoom: 18, duration: 900 })
  } else {
    label.value = 'Plus de vies'
    prompt.value = 'La chouette a filé…'
    tone.value = 'ko'
    owl?.getElement()?.classList.add('fly')
    const view = m?.getView()
    view?.animate({ zoom: (view.getZoom() ?? 16) - 1.5, duration: 1200 })
  }
  later(() => {
    const score = finalScore(scores.value, STEPS)
    result.value = { score, previous: saveScore('chouette', score) }
  }, 1800)
}

onMounted(async () => {
  await basemaps.whenReady()
  buildMap()
  startGame()
  exposeForE2e({ state: () => ({ done: done.value, lives: lives.value, locked }) })
})

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  stepId++
  owl = null
  map.value?.setTarget(undefined)
  clearE2e()
})
</script>

<template>
  <GameShell
    ref="shell"
    title="Sauve la chouette"
    :label="label"
    :prompt="prompt"
    :tone="tone"
    :count="`${done}/${STEPS}`"
    :lives="{ left: lives, max: CHASE_LIVES }"
    :score="runningScore"
    :attribution="attribution"
    @quit="router.push('/')"
  >
    <p class="col-span-2 text-center text-[15px] text-balance text-muted md:text-base">
      Touche la <b class="text-ink">flèche de bronze</b> avant la fin du compte à rebours. La photo
      montre le lieu où elle t’attend. Les pigeons, on ne les touche pas.
    </p>
  </GameShell>
  <UModal
    v-if="detail"
    :open="true"
    :dismissible="false"
    :close="false"
    :title="detail.nom"
    :ui="{
      content: 'sm:max-w-lg md:max-w-5xl max-h-[calc(100dvh-2rem)]',
      header: 'hidden',
      body: 'p-4 sm:p-6',
    }"
  >
    <template #body>
      <div
        class="grid items-center gap-4 md:grid-cols-[1.25fr_1fr] md:gap-7"
        data-testid="etape-detail"
      >
        <div class="flex min-w-0 flex-col gap-1.5">
          <PhotoImg
            :photo="detail"
            icon="owl"
            :alt="detail.nom"
            class="photo-contain h-[clamp(150px,32dvh,260px)] rounded-2xl md:h-[min(62dvh,560px)]"
          />
          <PhotoCredit :photo="detail" />
        </div>
        <div class="flex min-w-0 flex-col gap-3 md:gap-4">
          <p class="text-xs font-extrabold tracking-widest text-cassis uppercase">
            Étape {{ done }} sur {{ STEPS }} · +{{ scores.at(-1) }} pts
          </p>
          <h2 class="font-display text-[26px] leading-tight font-extrabold md:text-[32px]">
            {{ detail.nom }}
          </h2>
          <p class="text-[15.5px] leading-relaxed md:text-[17px]">{{ detail.txt }}</p>
          <UButton
            size="xl"
            block
            class="font-extrabold"
            data-testid="etape-next"
            @click="nextStep"
          >
            {{ done >= STEPS ? 'Ramener la chouette' : 'Étape suivante' }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
  <ResultModal
    v-if="result"
    title="Sauve la chouette"
    :score="result.score"
    :previous="result.previous"
    @replay="startGame"
    @back="router.push('/')"
  />
</template>
