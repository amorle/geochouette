<script setup lang="ts">
import { ref } from 'vue'
import LegoIntro from '@/components/LegoIntro.vue'

// Pas d'intro pour les tests de bout en bout.
const intro = ref(!new URLSearchParams(window.location.search).has('e2e'))
</script>

<template>
  <UApp :tooltip="{ delayDuration: 300 }">
    <RouterView />
    <LegoIntro v-if="intro" @done="intro = false" />
  </UApp>
</template>
