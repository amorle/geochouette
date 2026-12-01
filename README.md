# GéoChouette

Deux jeux cartographiques autour des légendes de Dijon, imaginés par **Atol CD** pour les
**GeoDataDays 2027 à Dijon**.

<p align="center">
  <a href="https://amorle.github.io/geochouette/">
    <img src="docs/qrcode.svg" alt="QR code vers https://amorle.github.io/geochouette/" width="220" />
  </a>
  <br />
  <strong><a href="https://amorle.github.io/geochouette/">amorle.github.io/geochouette</a></strong>
</p>

> Le dépôt est privé pour le moment. Le QR code pointe vers l'adresse GitHub Pages, active dès que
> Pages est disponible pour le dépôt (compte GitHub payant pour un dépôt privé, ou dépôt public).

## Les jeux

**Ça monte au nez !** Une photo d'un lieu dijonnais s'affiche, sans son nom. Le joueur touche la
photo aérienne de l'IGN pour le retrouver ; un pot de moutarde se remplit et l'écran rougit à mesure
qu'il s'approche, de « Mayonnaise » à « Extra-forte », jusqu'au « ÇA MONTE AU NEZ ! ». Le nom,
l'histoire et des anecdotes du lieu sont révélés une fois trouvé. Cinq lieux par partie, dix essais
par lieu.

**Sauve la chouette.** La chouette de Notre-Dame s'est envolée et file de lieu en lieu, sur onze
étapes inspirées du parcours de la chouette. Il faut toucher chaque flèche de bronze, qui montre la
photo du lieu, avant la fin du compte à rebours, sans toucher les pigeons. Trois vies.

Chaque jeu est noté sur 100 ; les records sont gardés dans le navigateur.

## Démarrer

Prérequis : Node.js 22 (voir `.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:5173
```

| Commande                                  | Rôle                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run dev`                             | Serveur de développement Vite                                                                 |
| `npm run build`                           | Vérification des types + build de production dans `dist/`                                     |
| `npm run test:unit`                       | Tests unitaires (Vitest)                                                                      |
| `npm run test:e2e`                        | Parties complètes jouées dans Chromium, format téléphone et ordinateur (Playwright)           |
| `npm run captures`                        | Captures d'écran des écrans clés dans `captures/`                                             |
| `npm run lint` / `npm run lint:fix`       | oxlint + ESLint                                                                               |
| `npm run format` / `npm run format:check` | Prettier                                                                                      |
| `npm run check`                           | Format, lint, types, tests unitaires, build (lancé par le hook `pre-push` avec les tests e2e) |
| `npm run qrcode -- <url>`                 | Régénère `docs/qrcode.svg` (adresse GitHub Pages par défaut)                                  |

## Pile technique

Vue 3 + TypeScript (strict), Vite, [Nuxt UI](https://ui.nuxt.com) en mode Vue (Tailwind CSS v4),
[OpenLayers](https://openlayers.org) pour la carte, Vue Router (routage par hash, compatible
GitHub Pages). Qualité : ESLint + oxlint, Prettier, vue-tsc, Vitest, Playwright, hook `pre-push`, déploiement GitHub Actions.

```
src/
  data/          lieux (tresors.ts, parcours.ts) et contours de la métropole
  lib/           logique pure et testée : scores, distances, fonds IGN, photos, OpenLayers
  composables/   état partagé : fonds IGN détectés, préférences et records
  components/    habillage de jeu, fiches lieu, résultat, pot de moutarde, photos
  views/         accueil et les deux jeux
e2e/             tests Playwright (réseau simulé : aucune dépendance à l'IGN ni à Commons)
```

## Données et crédits

- Fonds de carte : IGN Géoplateforme (Plan IGN, BD ORTHO), service WMTS public sans clé. Si les
  tuiles sont injoignables, le jeu bascule sur une carte simplifiée dessinée à partir des communes.
- Contours des communes : IGN Admin Express (version simplifiée de
  [france-geojson](https://github.com/gregoiredavid/france-geojson)).
- Photos : Wikimedia Commons, auteur et licence affichés sous chaque photo et listés sur l'accueil.
  Pour un stand sans réseau fiable, déposez vos propres photos dans `public/photos/<id>.jpg` :
  elles sont prioritaires.

## Déploiement

Les tests tournent en local (hook `pre-push`, installé par `npm install`). Chaque push sur `main` build puis publie `dist/` sur GitHub Pages
(`.github/workflows/deploy.yml`). Première mise en ligne depuis un poste avec `gh` : `./publier.sh`.
