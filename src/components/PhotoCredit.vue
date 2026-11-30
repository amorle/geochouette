<script setup lang="ts">
import { commonsPage } from '@/lib/photos'
import type { PhotoRef } from '@/types'

defineProps<{ photo: PhotoRef }>()
</script>

<template>
  <p class="text-[11px] leading-snug text-muted">
    Photo : {{ photo.credit }} ·
    <a :href="commonsPage(photo.photo)" target="_blank" rel="noopener" class="underline"
      >Wikimedia Commons</a
    >
  </p>
</template>
