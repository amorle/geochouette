<script setup lang="ts">
import { computed, useId } from 'vue'
import type { HeatLevel } from '@/lib/geo'

const props = defineProps<{ level: HeatLevel | null }>()
const clipId = `pot-${useId()}`

/** Hauteur de remplissage : le pot se remplit avec le piquant. */
const fillY = computed(() => 64 - (((props.level ?? -0.3) + 0.3) / 5.3) * 46)
const fillColor = computed(() =>
  props.level === 5 ? '#c8402f' : props.level === 4 ? '#d9571c' : '#e0a300',
)
</script>

<template>
  <svg viewBox="0 0 60 70" class="h-18 w-16 shrink-0 md:h-20 md:w-18" aria-hidden="true">
    <defs>
      <clipPath :id="clipId"><path d="M12 19H48L45 63Q30 68 15 63Z" /></clipPath>
    </defs>
    <rect x="13" y="6" width="34" height="12" rx="3" fill="#172033" />
    <g :clip-path="`url(#${clipId})`">
      <rect width="60" height="70" fill="#fbf6ea" />
      <rect class="pot-fill" x="0" :y="fillY" width="60" height="70" :fill="fillColor" />
    </g>
    <path
      d="M12 19H48L45 63Q30 68 15 63Z"
      fill="none"
      stroke="#172033"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <text x="30" y="44" text-anchor="middle" font-size="9.5" font-weight="800" fill="#172033">
      DIJON
    </text>
  </svg>
</template>
