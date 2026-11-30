/** Petits sons synthétisés (WebAudio) et vibrations ; silencieux si l'API est absente. */

export type Sound = 'ok' | 'ko' | 'tick' | 'win'

let ctx: AudioContext | null = null

const NOTES: Record<Sound, number[]> = {
  ok: [660, 990],
  ko: [240, 150],
  tick: [700],
  win: [523, 659, 784, 1046],
}

export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* non disponible */
  }
}

export function playSound(kind: Sound, muted: boolean): void {
  vibrate(kind === 'ko' ? [40, 40, 40] : 25)
  if (muted) return
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx ??= new Ctor()
    const audio = ctx
    NOTES[kind].forEach((freq, i) => {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      const t = audio.currentTime + i * 0.09
      osc.type = kind === 'ko' ? 'square' : 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(kind === 'ko' ? 0.05 : 0.14, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.25)
    })
  } catch {
    /* son indisponible : on ignore */
  }
}
