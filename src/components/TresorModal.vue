<script setup lang="ts">
import PhotoImg from './PhotoImg.vue'
import PhotoCredit from './PhotoCredit.vue'
import { iconSvg } from '@/lib/icons'
import type { Tresor } from '@/types'

/**
 * Fiche d'un trésor : avant la recherche, seulement la photo (pas de nom ni d'indice) ;
 * après, le nom, l'histoire et des anecdotes. Une colonne sur téléphone, deux sur grand écran.
 */
defineProps<{
  tresor: Tresor
  mode: 'intro' | 'legend'
  round: number
  total: number
  /** Pour la fiche « légende » : nombre d'essais, points, trouvé ou non. */
  taps?: number
  points?: number
  found?: boolean
  last?: boolean
  /** Revoir la photo en cours de partie. */
  again?: boolean
}>()
defineEmits<{ next: [] }>()
</script>

<template>
  <UModal
    :open="true"
    :dismissible="false"
    :close="false"
    :title="mode === 'intro' ? 'Où se trouve ce lieu ?' : tresor.nom"
    :ui="{
      content: 'sm:max-w-lg md:max-w-5xl max-h-[calc(100dvh-2rem)]',
      header: 'hidden',
      body: 'p-4 sm:p-6',
    }"
  >
    <template #body>
      <div
        class="grid items-center gap-4 md:grid-cols-[1.25fr_1fr] md:gap-7"
        :data-testid="`tresor-${mode}`"
      >
        <div class="flex min-w-0 flex-col gap-1.5">
          <PhotoImg
            :photo="tresor"
            :icon="tresor.ico"
            :alt="mode === 'intro' ? 'Photo du lieu à retrouver' : tresor.nom"
            class="h-[clamp(150px,32dvh,260px)] rounded-2xl md:h-[min(62dvh,560px)]"
            :class="mode === 'legend' ? 'h-[clamp(120px,24dvh,200px)]' : ''"
          />
          <PhotoCredit :photo="tresor" />
        </div>

        <div class="flex min-w-0 flex-col gap-3 md:gap-4">
          <template v-if="mode === 'intro'">
            <p class="text-xs font-extrabold tracking-widest text-cassis uppercase">
              Trésor {{ round }} sur {{ total }}
            </p>
            <h2 class="font-display text-[26px] leading-tight font-extrabold md:text-[32px]">
              Où se trouve ce lieu ?
            </h2>
            <p class="text-[15px] text-muted md:text-base">
              Observe bien la photo, puis renifle la carte pour le retrouver. Son nom et son
              histoire te seront révélés une fois trouvé.
            </p>
            <UButton
              size="xl"
              block
              class="font-extrabold"
              data-testid="intro-go"
              @click="$emit('next')"
            >
              {{ again ? 'Retour à la carte' : 'Je renifle !' }}
            </UButton>
          </template>

          <template v-else>
            <div class="flex items-center gap-3">
              <!-- eslint-disable-next-line vue/no-v-html -- SVG interne -->
              <span
                class="grid size-13 shrink-0 place-items-center rounded-2xl bg-moutarde-500 text-ink [&>svg]:size-8"
                v-html="iconSvg(tresor.ico)"
              />
              <div class="min-w-0">
                <p class="text-xs font-extrabold tracking-widest text-cassis uppercase">
                  <template v-if="found"
                    >Trouvé en {{ taps }} essai{{ (taps ?? 0) > 1 ? 's' : '' }} · +{{
                      points
                    }}
                    pts</template
                  >
                  <template v-else>Pas trouvé · 0 pt</template>
                </p>
                <h2 class="font-display text-[22px] leading-tight font-extrabold md:text-[32px]">
                  {{ tresor.nom }}
                </h2>
              </div>
            </div>
            <p class="text-[15.5px] leading-relaxed md:text-[17px]">{{ tresor.txt }}</p>
            <ul class="flex flex-col gap-2">
              <li
                v-for="fact in tresor.facts"
                :key="fact"
                class="fact text-[14.5px] leading-snug md:text-base"
              >
                {{ fact }}
              </li>
            </ul>
            <UButton
              size="xl"
              color="neutral"
              block
              class="font-extrabold"
              data-testid="legend-next"
              @click="$emit('next')"
            >
              {{ last ? 'Voir mon score' : 'Trésor suivant' }}
            </UButton>
          </template>
        </div>
      </div>
    </template>
  </UModal>
</template>
