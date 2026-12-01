// Génère src/data/toits.json : emprises et hauteurs des bâtiments du centre de Dijon,
// extraites de la BD TOPO (IGN, Licence Ouverte) via le WFS de la Géoplateforme.
// Usage : node scripts/prepare-toits.mjs
import fs from 'node:fs'

// Emprise du jeu « De toit en toit » en EPSG:3857 (jardin Darcy → Notre-Dame, avec marge).
const BBOX = [560130, 5994700, 561340, 5995280]
const PAGE = 1000
const URL_WFS =
  'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature' +
  '&TYPENAMES=BDTOPO_V3:batiment&OUTPUTFORMAT=application/json&SRSNAME=EPSG:3857' +
  `&BBOX=${BBOX.join(',')},EPSG:3857&COUNT=${PAGE}&SORTBY=cleabs`

const features = []
for (let start = 0; ; start += PAGE) {
  const res = await fetch(`${URL_WFS}&STARTINDEX=${start}`)
  if (!res.ok) throw new Error(`WFS : HTTP ${res.status}`)
  const page = (await res.json()).features
  features.push(...page)
  if (page.length < PAGE) break
}

/** Aire (en unités EPSG:3857 au carré) d'un anneau plat [x0, y0, x1, y1…]. */
const area = (flat) => {
  let s = 0
  for (let i = 0; i < flat.length - 2; i += 2) s += flat[i] * flat[i + 3] - flat[i + 2] * flat[i + 1]
  return Math.abs(s) / 2
}

const toits = []
for (const f of features) {
  const h = f.properties.hauteur
  if (!h || f.properties.construction_legere) continue
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  for (const poly of polys) {
    const flat = []
    for (const [x, y] of poly[0]) {
      const rx = Math.round(x)
      const ry = Math.round(y)
      if (flat.at(-2) !== rx || flat.at(-1) !== ry) flat.push(rx, ry)
    }
    // 30 m² réels ≈ 65 unités² à cette latitude : on ignore les cabanons et les fragments.
    if (flat.length >= 8 && area(flat) > 65) toits.push([Math.round(h * 2) / 2, flat])
  }
}

const out = {
  source: 'IGN BD TOPO (bâtiments, hauteur), Licence Ouverte Etalab 2.0',
  toits,
}
fs.writeFileSync('src/data/toits.json', JSON.stringify(out))
console.log('toits.json :', toits.length, 'toits sur', features.length, 'bâtiments')
