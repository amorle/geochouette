// Génère src/data/metropole.json à partir des contours IGN Admin Express (via france-geojson)
// et de la liste officielle des communes (@etalab/decoupage-administratif).
// Usage : node scripts/prepare-data.mjs <communes-21-cote-d-or.geojson> <communes.json avec populations>
import fs from 'node:fs'
import * as turf from '@turf/turf'

const [, , communesFile] = process.argv
const communes = JSON.parse(fs.readFileSync(communesFile, 'utf8'))
const features = communes.map((c) => ({
  type: 'Feature',
  properties: {},
  geometry: { type: c.type, coordinates: c.coords },
}))
const union = turf.union(turf.featureCollection(features))
const outline =
  union.geometry.type === 'Polygon'
    ? { type: 'Polygon', coords: [union.geometry.coordinates[0]] }
    : { type: 'MultiPolygon', coords: union.geometry.coordinates.map((p) => [p[0]]) }
const out = {
  source: 'IGN Admin Express (contours simplifiés, france-geojson) · Insee (populations)',
  communes: communes.map(({ code, nom, pop, km2, type, coords }) => ({ code, nom, pop, km2, type, coords })),
  outline,
}
fs.writeFileSync('src/data/metropole.json', JSON.stringify(out))
console.log('metropole.json :', communes.length, 'communes')
