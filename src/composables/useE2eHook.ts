/**
 * Expose un petit objet `window.__jcd` pour les tests de bout en bout (Playwright),
 * uniquement en développement ou quand l'URL contient `?e2e`.
 */
export function e2eEnabled(): boolean {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).has('e2e')
}

export function exposeForE2e(api: Record<string, unknown>): void {
  if (!e2eEnabled()) return
  ;(window as unknown as { __jcd?: Record<string, unknown> }).__jcd = api
}

export function clearE2e(): void {
  delete (window as unknown as { __jcd?: unknown }).__jcd
}
