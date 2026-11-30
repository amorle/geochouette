/** Règles de score, isolées pour être testées. */

export const NEZ_ROUNDS = 5
export const NEZ_MAX_TAPS = 10

/** 100 points au premier essai, 10 de moins par essai supplémentaire, 10 au minimum. */
export function nezPoints(taps: number, found: boolean): number {
  if (!found) return 0
  return Math.max(10, 100 - 10 * (Math.max(1, taps) - 1))
}

export const CHASE_LIVES = 3

/** Temps laissé pour toucher la flèche de l'étape (1 = première), en secondes. */
export function chaseDuration(step: number): number {
  return Math.max(1.7, 4.2 - (step - 1) * 0.24)
}

/** De 100 points (toucher immédiat) à 40 points (dernier moment). */
export function chasePoints(elapsedSeconds: number, durationSeconds: number): number {
  const left = Math.max(0, 1 - elapsedSeconds / durationSeconds)
  return Math.round(40 + 60 * left)
}

/** Nombre de pigeons pièges à l'étape donnée. */
export function pigeonCount(step: number): number {
  if (step < 3) return 0
  if (step < 7) return 1
  return 2
}

/** Score final sur 100 : moyenne sur le nombre total de manches (les manches manquées comptent 0). */
export function finalScore(scores: readonly number[], total: number): number {
  if (total <= 0) return 0
  const sum = scores.reduce((a, b) => a + b, 0)
  return Math.min(100, Math.round(sum / total))
}
