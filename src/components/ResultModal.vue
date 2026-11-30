<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{ title: string; score: number; previous?: number }>()
defineEmits<{ replay: []; back: [] }>()

const CIRC = 389.6
const shown = ref(0)
const arc = ref(CIRC)

const message = computed(() => {
  if (props.previous === undefined) return 'Premier score enregistré pour ce jeu.'
  if (props.score > props.previous) return `Nouveau record ! L'ancien était de ${props.previous}.`
  return `Ton record reste de ${props.previous}.`
})
const color = computed(() =>
  props.score >= 70 ? '#2f8f5b' : props.score >= 40 ? '#e0a300' : '#c8402f',
)

onMounted(() => {
  requestAnimationFrame(() => (arc.value = CIRC * (1 - props.score / 100)))
  const tick = () => {
    shown.value = Math.min(props.score, shown.value + Math.max(1, Math.round(props.score / 30)))
    if (shown.value < props.score) requestAnimationFrame(tick)
  }
  tick()
})
</script>

<template>
  <UModal
    :open="true"
    :dismissible="false"
    :close="false"
    :title="title"
    :ui="{ content: 'sm:max-w-md' }"
  >
    <template #body>
      <div class="flex flex-col items-center gap-3 text-center" data-testid="result">
        <div class="relative size-40">
          <svg viewBox="0 0 150 150" class="size-full -rotate-90" aria-hidden="true">
            <circle cx="75" cy="75" r="62" fill="none" stroke-width="12" class="stroke-black/10" />
            <circle
              cx="75"
              cy="75"
              r="62"
              fill="none"
              stroke-width="12"
              stroke-linecap="round"
              :stroke="color"
              :stroke-dasharray="CIRC"
              :stroke-dashoffset="arc"
              class="transition-[stroke-dashoffset] duration-1000 ease-out"
            />
          </svg>
          <span
            class="absolute inset-0 grid place-items-center font-display text-5xl font-extrabold tabular-nums"
            data-testid="final-score"
            >{{ shown }}</span
          >
        </div>
        <p class="text-muted">{{ message }}</p>
        <div class="grid w-full grid-cols-2 gap-2">
          <UButton size="xl" color="neutral" block @click="$emit('replay')">Rejouer</UButton>
          <UButton size="xl" color="neutral" variant="outline" block @click="$emit('back')"
            >Autres jeux</UButton
          >
        </div>
      </div>
    </template>
  </UModal>
</template>
