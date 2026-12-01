# CLAUDE.md — GéoChouette

Jeux cartographiques autour des légendes de Dijon (GeoDataDays 2027, Atol CD). Deux jeux :
« Ça monte au nez ! » (chaud-froid à la moutarde) et « Sauve la chouette » (poursuite sur le
parcours de la chouette). Langue de l'interface, des commentaires et des commits : **français**.

## Commandes

- `npm run dev` : développement · `npm run build` : types + build
- `npm run check` : format, lint, types, tests unitaires, build (à lancer avant tout commit)
- `npm run test:e2e` : Playwright (téléphone Pixel 7 + ordinateur 1366×800), réseau simulé
- `npm run captures` : captures d'écran dans `captures/` (voir le skill `tester-le-jeu`)

## Architecture

- `src/lib/` : **logique pure, sans Vue**, couverte par des tests (`src/lib/__tests__/`).
  Toute règle de jeu (score, durée, niveau de piquant) va dans `scoring.ts` ou `geo.ts`, jamais
  en dur dans une vue.
- `src/data/` : lieux typés (`Tresor`, `Etape` dans `src/types.ts`). Coordonnées en EPSG:3857 via
  `LL(lat, lon)`. `metropole.json` est généré par `scripts/prepare-data.mjs`.
- `src/composables/` : `useBasemaps` (détection unique des fonds IGN), `usePreferences` (son,
  records en localStorage, protégé par try/catch), `useE2eHook` (`window.__jcd` en dev ou avec `?e2e`).
- `src/components/GameShell.vue` : habillage commun (carte plein écran, barre, consigne, tiroir).
  Il expose `mapEl`, `padding()` (marges à passer à `view.fit`) et `flash()`.
- Vues de jeu : `src/views/NezView.vue`, `src/views/ChouetteView.vue`. Elles nettoient leurs
  timers et la carte dans `onBeforeUnmount`.

## Règles du projet

- **Pas de nom ni de description du lieu avant qu'il soit trouvé** dans « Ça monte au nez ! » :
  seulement la photo. Le nom, `txt` et `facts` n'apparaissent que sur la fiche « légende ».
  Le test e2e `nez.spec.ts` le vérifie.
- Chaque photo a un crédit « Auteur, licence » vérifié sur sa page Commons (skill
  `verifier-lieux-et-credits`). Pas de photo sans licence libre confirmée.
- Responsive : une colonne sur téléphone, deux colonnes (fiches) à partir de `md` (768 px).
  Tester les deux formats (projets Playwright `mobile` et `desktop`).
- Le jeu doit rester jouable sans réseau IGN (fond « papier ») et sans photos (icônes de repli).
- Respecter `prefers-reduced-motion` pour tout nouvel effet.

## Pièges connus

- Nuxt UI en mode Vue : `auto-imports.d.ts` et `components.d.ts` sont générés par le plugin Vite
  et inclus dans `tsconfig.app.json`. Lancer `npm run build-only` une fois si vue-tsc ne trouve pas
  `UButton`, `UModal`…
- Éviter `UIcon` et les icônes Iconify : elles se chargent depuis une API externe. Utiliser
  `src/lib/icons.ts` (SVG internes).
- Tailwind v4 : limiter les classes arbitraires (`[...]`, `clamp()`) dans les SFC, qui peuvent
  casser le HMR ; préférer une classe dans `src/assets/main.css`.
- Noms de couches Géoplateforme : seuls Plan IGN v2 et BD ORTHO sont utilisés ; en ajouter un
  passe par `BASEMAPS` dans `src/lib/basemaps.ts` (plusieurs variantes possibles, la première qui
  répond l'emporte).
- `npm install` avec npm 10 peut échouer (« Cannot read properties of null (reading 'edgesOut') ») :
  utiliser `npx npm@11 install`.
- GitHub Pages sert le site sous `/geochouette/` : le workflow de déploiement passe `BASE_PATH` à Vite. Les ressources
  publiques se référencent via `import.meta.env.BASE_URL`.

## Commits

Messages en français, à l'impératif, préfixés selon Conventional Commits
(`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Une PR = un sujet ; le hook `pre-push` (`.githooks/`, `npm run check` + e2e) doit passer ; la CI ne fait que build et déployer.
