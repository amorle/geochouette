<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { photoSources } from '@/lib/photos'
import { iconSvg } from '@/lib/icons'
import type { IconName, PhotoRef } from '@/types'

const props = withDefaults(defineProps<{ photo: PhotoRef; alt?: string; icon?: IconName }>(), {
  alt: '',
  icon: 'pin',
})

const sources = computed(() => photoSources(props.photo))
const index = ref(0)
watch(
  () => props.photo.id,
  () => (index.value = 0),
)

const src = computed(() => sources.value[index.value])
const onError = () => index.value++
const onLoad = (e: Event) => {
  if ((e.target as HTMLImageElement).naturalWidth < 2) index.value++
}
</script>

<template>
  <div class="photo">
    <img
      v-if="src"
      :key="src"
      :src="src"
      :alt="alt"
      decoding="async"
      @error="onError"
      @load="onLoad"
    />
    <!-- eslint-disable-next-line vue/no-v-html -- SVG interne, sans donnée externe -->
    <div v-else class="photo-fallback" v-html="iconSvg(icon)" />
  </div>
</template>
