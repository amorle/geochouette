import { reactive, readonly } from 'vue'
import { BASEMAPS, probeBasemaps, type BasemapKey } from '@/lib/basemaps'

interface BasemapState {
  ready: boolean
  urls: Record<BasemapKey, string | null>
}

const state = reactive<BasemapState>({ ready: false, urls: { plan: null, ortho: null } })
let pending: Promise<void> | null = null

/** Détecte une seule fois les fonds IGN joignables, partagé par toute l'appli. */
export function useBasemaps() {
  if (!pending) {
    pending = probeBasemaps().then((urls) => {
      state.urls = urls
      state.ready = true
    })
  }
  const attribution = (...keys: BasemapKey[]) =>
    keys
      .filter((k) => state.urls[k])
      .map((k) => BASEMAPS[k].attribution)
      .concat('IGN Admin Express')
      .join(' · ')
  return { state: readonly(state), whenReady: () => pending as Promise<void>, attribution }
}
