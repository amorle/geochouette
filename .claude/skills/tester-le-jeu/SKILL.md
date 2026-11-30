---
name: tester-le-jeu
description: Tester GéoChouette après une modification — tests unitaires, parties complètes jouées par Playwright sur téléphone et ordinateur, captures d'écran à relire. À utiliser avant tout commit qui touche aux jeux, à l'interface ou aux données.
---

# Tester le jeu

## 1. Vérifications rapides (toujours)

```bash
npm run check
```

Enchaîne Prettier, oxlint + ESLint, vue-tsc, Vitest et le build. Corriger avant d'aller plus loin.
Une règle de jeu modifiée (score, durée, distances) doit avoir son test dans `src/lib/__tests__/`.

## 2. Parties complètes (dès qu'une vue, un composant ou une donnée change)

```bash
npm run test:e2e                     # tous les tests, projets mobile + desktop
npx playwright test nez --project=mobile   # un seul fichier / format
```

Les tests construisent l'appli, la servent avec `vite preview`, et **simulent le réseau**
(`e2e/fixtures.ts`) : tuiles IGN et photos Commons remplacées par des images unies. Toute erreur
JavaScript dans la page fait échouer le test.

Pour jouer comme un humain, la page expose `window.__jcd` quand l'URL contient `?e2e` :

- Ça monte au nez : `__jcd.pixelNearTarget(dLon, dLat)` centre la carte près du lieu et renvoie
  le pixel du lieu décalé de dLon/dLat degrés (0, 0 = sur le lieu). `__jcd.state()` donne la manche,
  les essais, le niveau et la fiche ouverte.
- Sauve la chouette : `__jcd.state()` ; les flèches (`data-testid="arrow"`) et pigeons
  (`data-testid="pigeon"`) réagissent à `dispatchEvent('pointerdown')` (ils bougent, un `click`
  Playwright attendrait qu'ils soient immobiles).

Scénarios à couvrir quand on ajoute une fonctionnalité : partie gagnée, partie perdue (essais ou
vies épuisés), réseau IGN absent (`test.use({ network: { ign: false, photos: false } })`).

## 3. Relecture visuelle (interface, responsive)

```bash
npm run captures     # écrit captures/mobile-*.png et captures/desktop-*.png
```

Regarder chaque capture (outil de lecture d'image) et vérifier :

- rien n'est coupé ni ne déborde ; la consigne et le tiroir ne cachent pas la zone de jeu ;
- fiches lieu : une colonne sur téléphone, photo à gauche et texte à droite sur ordinateur ;
- **avant d'avoir trouvé, la fiche ne montre que la photo** (ni nom, ni histoire) ;
- contrastes lisibles sur la photo aérienne (texte blanc à liseré sombre).

Une seule passe de corrections, puis relancer les captures une fois.

## 4. En conditions réelles (optionnel)

`npm run dev` puis ouvrir `http://localhost:5173` sur ordinateur et sur un téléphone du même réseau
(`npm run dev -- --host`). Vérifier que les vrais fonds IGN et les photos Commons s'affichent :
ce que les tests simulés ne peuvent pas garantir.
