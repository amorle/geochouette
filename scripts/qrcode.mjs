// Génère docs/qrcode.svg vers l'adresse publique du jeu.
// Usage : node scripts/qrcode.mjs [url]   (par défaut : GitHub Pages du dépôt amorle/geochouette)
import fs from 'node:fs'
import QRCode from 'qrcode'

const url = process.argv[2] ?? 'https://amorle.github.io/geochouette/'
const svg = await QRCode.toString(url, {
  type: 'svg',
  margin: 2,
  errorCorrectionLevel: 'M',
  color: { dark: '#172033', light: '#ffffff' },
})
fs.mkdirSync('docs', { recursive: true })
fs.writeFileSync('docs/qrcode.svg', svg)
console.log(`docs/qrcode.svg → ${url}`)
