import type { IconName } from '@/types'

/** Tracés SVG 24×24 (trait), dessinés pour l'appli. */
export const ICON_PATHS: Record<IconName, string> = {
  pin: '<path d="M12 21s-7-7.6-7-12a7 7 0 0 1 14 0c0 4.4-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  pot: '<path d="M6 8h12l-1.2 12.5H7.2z"/><path d="M8 3.5h8V8H8z"/><path d="M9.5 13.5h5"/>',
  owl: '<path d="M6 8L7.5 3.5 11 7h2l3.5-3.5L18 8c1.2 3 1.2 7 0 9.5-1.2 2.6-3.6 3.5-6 3.5s-4.8-.9-6-3.5c-1.2-2.5-1.2-6.5 0-9.5z"/><circle cx="9.6" cy="11.5" r="1.7"/><circle cx="14.4" cy="11.5" r="1.7"/><path d="M11.2 14.6L12 16l.8-1.4"/>',
  bell: '<path d="M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5z"/><path d="M10.5 19.5a1.6 1.6 0 0 0 3 0M12 3v2.5"/>',
  grape:
    '<circle cx="9" cy="11" r="2.3"/><circle cx="14" cy="11" r="2.3"/><circle cx="11.5" cy="15" r="2.3"/><circle cx="11.5" cy="19.2" r="2"/><path d="M11.5 8.5V4.5c1.5 0 3.5 1 4 2.5"/>',
  tower: '<path d="M8 21V8l4-5 4 5v13zM6 21h12M10.5 12h3M10.5 16h3"/>',
  bear: '<path d="M4 16c0-4 3-7 8-7 4 0 6 2 7 4l2 .5-1 2.5h-2v4h-2v-3h-6v3H8v-3.5C5.5 17 4 17 4 16z"/><circle cx="18" cy="12.5" r=".6"/>',
  wave: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  roof: '<path d="M3 11l9-6 9 6M5 10v10h14V10M9 20v-5h6v5"/>',
  well: '<path d="M5 20h14M7 20V11h10v9M12 11V5M9 7.5h6M8 15h8"/>',
}

export const iconSvg = (name: IconName): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`

/** Illustrations du jeu de la chouette. */
export const OWL_SVG =
  '<svg viewBox="0 0 40 44" width="58" height="64" aria-hidden="true"><path d="M8 11L11 2l6 6q3-1.5 6 0l6-6 3 9q4 8 2 18-2.5 13-14 13T6 29Q4 19 8 11z" fill="#b8862b" stroke="#5a3d0c" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M11 30q9 6 18 0" stroke="#5a3d0c" stroke-width="1.6" fill="none"/><path d="M13 35q7 4 14 0" stroke="#5a3d0c" stroke-width="1.4" fill="none"/>' +
  '<circle cx="14" cy="18" r="6" fill="#fff"/><circle cx="26" cy="18" r="6" fill="#fff"/><circle cx="14.6" cy="18.6" r="2.9" fill="#172033"/><circle cx="25.4" cy="18.6" r="2.9" fill="#172033"/>' +
  '<path d="M18 23l2 4 2-4z" fill="#e0a300"/></svg>'

export const PIGEON_SVG =
  '<svg viewBox="0 0 44 32" aria-hidden="true"><path d="M8 17L1 12l3 9z" fill="#7b8794"/><ellipse cx="21" cy="19" rx="15" ry="10" fill="#a3acb6" stroke="#4b5563" stroke-width="2"/>' +
  '<path d="M14 16q6-5 12 0" stroke="#6b7280" stroke-width="1.6" fill="none"/><circle cx="33" cy="10" r="6.5" fill="#8a95a1" stroke="#4b5563" stroke-width="2"/>' +
  '<circle cx="35" cy="9" r="1.7" fill="#111"/><path d="M39 10l4.5 1.5-4.5 1.3z" fill="#e0a300"/><path d="M17 28l-1 3M24 28l1 3" stroke="#c2410c" stroke-width="1.8"/></svg>'

export const ARROW_HTML =
  '<div class="arrow-photo"></div><svg class="arrow-ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="45"/></svg>' +
  '<svg class="arrow-tri" viewBox="0 0 34 30" aria-hidden="true"><path d="M17 2L32 28H2z" fill="#b8862b" stroke="#5a3d0c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="17" cy="19" r="3.6" fill="#5a3d0c"/></svg>'
