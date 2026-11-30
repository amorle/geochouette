<script setup lang="ts">
import { computed, ref } from 'vue'
import type { HeatLevel } from '@/lib/geo'

/**
 * Mise en page commune aux jeux : carte plein écran, barre du haut (retour, progression, score),
 * carte « consigne », tiroir du bas et effets d'ambiance (bordure chaude, flash).
 */
const props = withDefaults(
  defineProps<{
    title: string
    label: string
    prompt: string
    tone?: 'ok' | 'ko' | null
    /** Nombre total de manches et scores déjà obtenus (une pastille par manche). */
    rounds?: number
    scores?: readonly number[]
    /** Texte de progression (ex. « 4/11 ») quand les pastilles seraient trop nombreuses. */
    count?: string
    lives?: { left: number; max: number } | null
    score: number
    attribution: string
    heat?: HeatLevel | null
  }>(),
  { tone: null, rounds: 0, scores: () => [], count: '', lives: null, heat: null },
)
defineEmits<{ quit: [] }>()

const mapEl = ref<HTMLDivElement>()
const promptEl = ref<HTMLElement>()
const trayEl = ref<HTMLElement>()
const topEl = ref<HTMLElement>()
const flashClass = ref('')

const dots = computed(() =>
  Array.from({ length: props.rounds }, (_, i) => {
    const s = props.scores[i]
    if (s === undefined) return i === props.scores.length ? 'now' : ''
    return s >= 70 ? 'good' : s >= 30 ? 'mid' : 'bad'
  }),
)

/** Marges à laisser autour de la zone de jeu (consigne en haut, tiroir en bas). */
function padding(): [number, number, number, number] {
  const top = (promptEl.value?.getBoundingClientRect().bottom ?? 120) + 14
  const bottom =
    window.innerHeight - (trayEl.value?.getBoundingClientRect().top ?? window.innerHeight) + 14
  return [top, 18, bottom, 18]
}

function flash(ok: boolean) {
  flashClass.value = ''
  requestAnimationFrame(() => (flashClass.value = ok ? 'fx-flash-ok' : 'fx-flash-ko'))
}

defineExpose({ mapEl, topEl, padding, flash })
</script>

<template>
  <div class="fixed inset-0 overflow-hidden bg-paper">
    <div ref="mapEl" class="absolute inset-0" data-testid="map" />
    <div
      class="pointer-events-none fixed inset-0 z-4 transition-shadow duration-300"
      :class="heat === null ? '' : `heat-${heat}`"
    />
    <div class="pointer-events-none fixed inset-0 z-4" :class="flashClass" />

    <div ref="topEl" class="game-top">
      <div class="glass mx-auto flex w-full max-w-5xl items-center gap-2.5 rounded-full p-1.5">
        <UButton
          color="neutral"
          variant="solid"
          class="size-9.5 shrink-0 justify-center rounded-full"
          aria-label="Retour aux jeux"
          @click="$emit('quit')"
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
        <span class="min-w-0 flex-1 truncate font-display text-[15px] font-semibold md:text-lg">{{
          title
        }}</span>
        <span v-if="rounds" class="flex shrink-0 gap-1" aria-hidden="true">
          <i v-for="(d, i) in dots" :key="i" class="dot" :class="d" />
        </span>
        <span v-if="count" class="shrink-0 text-sm font-extrabold tabular-nums">{{ count }}</span>
        <span
          v-if="lives"
          class="shrink-0 text-[15px] tracking-wider text-ko"
          :aria-label="`${lives.left} vies sur ${lives.max}`"
        >
          {{ '♥'.repeat(lives.left) }}{{ '♡'.repeat(Math.max(0, lives.max - lives.left)) }}
        </span>
        <span
          class="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white tabular-nums"
          data-testid="score"
        >
          <b class="font-display text-[17px] text-moutarde-500">{{ score }}</b> pts
        </span>
      </div>

      <section
        ref="promptEl"
        class="glass prompt mx-auto w-full max-w-2xl rounded-2xl px-4 pt-2.5 pb-3"
        :class="tone ? `prompt-${tone}` : ''"
        aria-live="polite"
      >
        <slot name="thumb" />
        <p class="text-[13px] font-bold text-muted">{{ label }}</p>
        <h1
          class="mt-0.5 font-display text-2xl leading-tight font-extrabold text-balance md:text-3xl"
          data-testid="prompt"
        >
          {{ prompt }}
        </h1>
      </section>
    </div>

    <footer ref="trayEl" class="glass game-tray">
      <div class="mx-auto grid min-h-28 w-full max-w-2xl grid-cols-2 content-center gap-2">
        <slot />
      </div>
      <p class="text-center text-[10.5px] text-muted">{{ attribution }}</p>
    </footer>
  </div>
</template>
