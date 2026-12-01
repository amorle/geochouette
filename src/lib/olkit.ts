/** Briques OpenLayers partagées par les jeux. */
import Map from 'ol/Map'
import View from 'ol/View'
import Feature from 'ol/Feature'
import Overlay, { type Positioning } from 'ol/Overlay'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import XYZ from 'ol/source/XYZ'
import VectorSource from 'ol/source/Vector'
import Polygon from 'ol/geom/Polygon'
import MultiPolygon from 'ol/geom/MultiPolygon'
import { Fill, Stroke, Style } from 'ol/style'
import { defaults as defaultInteractions } from 'ol/interaction/defaults'
import type BaseLayer from 'ol/layer/Base'
import type { Coordinate } from 'ol/coordinate'
import type { Extent } from 'ol/extent'
import metropoleJson from '@/data/metropole.json'
import type { MetropoleData } from '@/types'

const metropole = metropoleJson as MetropoleData

export const COLORS = {
  ink: '#172033',
  moutarde: '#e0a300',
  cassis: '#7a1f4b',
  ok: '#2f8f5b',
  ko: '#c8402f',
} as const

const PAPER = ['#f4e6c4', '#e9d9cf', '#dfe6d3', '#e6dde9', '#f1dcc9', '#d9e2e6']

function toGeometry(type: 'Polygon' | 'MultiPolygon', coords: unknown) {
  const geom =
    type === 'Polygon'
      ? new Polygon(coords as number[][][])
      : new MultiPolygon(coords as number[][][][])
  return geom.transform('EPSG:4326', 'EPSG:3857')
}

export const OUTLINE = toGeometry(metropole.outline.type, metropole.outline.coords)
export const METROPOLE_EXTENT: Extent = OUTLINE.getExtent()

export function tileLayer(url: string, maxZoom: number, className?: string): TileLayer<XYZ> {
  return new TileLayer({ source: new XYZ({ url, maxZoom, transition: 250 }), className })
}

/** Fond « papier » dessiné à partir des communes, quand les fonds IGN sont injoignables. */
export function paperLayer(className?: string): VectorLayer<VectorSource> {
  const features = metropole.communes.map((c, i) => {
    const f = new Feature(toGeometry(c.type, c.coords))
    f.setStyle(
      new Style({
        fill: new Fill({ color: PAPER[i % PAPER.length] }),
        stroke: new Stroke({ color: '#fff', width: 2 }),
      }),
    )
    return f
  })
  return new VectorLayer({ source: new VectorSource({ features }), className })
}

export function outlineLayer(onPhoto: boolean): VectorLayer<VectorSource> {
  const f = new Feature(OUTLINE.clone())
  f.setStyle([
    ...(onPhoto ? [new Style({ stroke: new Stroke({ color: 'rgba(0,0,0,.55)', width: 5 }) })] : []),
    new Style({ stroke: new Stroke({ color: onPhoto ? '#fff' : COLORS.ink, width: 2.5 }) }),
  ])
  return new VectorLayer({ source: new VectorSource({ features: [f] }) })
}

export function createMap(target: HTMLElement, layers: BaseLayer[], interactive: boolean): Map {
  return new Map({
    target,
    layers,
    controls: [],
    interactions: interactive
      ? defaultInteractions({
          altShiftDragRotate: false,
          pinchRotate: false,
          doubleClickZoom: false,
          shiftDragZoom: false,
        })
      : [],
    view: new View({ center: [0, 0], zoom: 11, minZoom: 9, maxZoom: 19 }),
  })
}

/** Ajoute un élément HTML posé sur la carte, et le retourne pour le retirer plus tard. */
export function addOverlay(
  map: Map,
  element: HTMLElement,
  position: Coordinate,
  options: { positioning?: Positioning; stopEvent?: boolean; offset?: number[] } = {},
): Overlay {
  const overlay = new Overlay({
    element,
    position,
    positioning: options.positioning ?? 'center-center',
    stopEvent: options.stopEvent ?? false,
    offset: options.offset,
  })
  map.addOverlay(overlay)
  return overlay
}

/** Crée un élément HTML à partir d'une classe et d'un contenu (SVG maîtrisé uniquement). */
export function el(className: string, html = ''): HTMLDivElement {
  const div = document.createElement('div')
  div.className = className
  div.innerHTML = html
  return div
}
