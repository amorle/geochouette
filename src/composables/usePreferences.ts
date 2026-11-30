import { reactive, watch } from 'vue'
import type { GameId } from '@/types'

const STORAGE_KEY = 'jeux-cartes-dijon'

interface Preferences {
  muted: boolean
  records: Partial<Record<GameId, number>>
}

function load(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Preferences>
      return { muted: !!parsed.muted, records: parsed.records ?? {} }
    }
  } catch {
    /* stockage indisponible */
  }
  return { muted: false, records: {} }
}

const prefs = reactive<Preferences>(load())

watch(
  prefs,
  (value) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    } catch {
      /* stockage indisponible : les records restent en mémoire */
    }
  },
  { deep: true },
)

/** Son et meilleurs scores, conservés dans ce navigateur. */
export function usePreferences() {
  /** Enregistre un score et retourne l'ancien record (undefined s'il n'y en avait pas). */
  const saveScore = (game: GameId, score: number): number | undefined => {
    const previous = prefs.records[game]
    if (previous === undefined || score > previous) prefs.records[game] = score
    return previous
  }
  return { prefs, saveScore }
}
