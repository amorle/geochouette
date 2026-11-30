---
name: commit-par-fonctionnalite
description: Commiter GéoChouette fonctionnalité par fonctionnalité — dès qu'une fonctionnalité est terminée et passe les tests, un commit à elle seule, sans embarquer le travail en cours d'autres fichiers. À utiliser à la fin de chaque fonctionnalité, correction ou évolution demandée, sans attendre qu'on le demande.
---

# Un commit par fonctionnalité qui passe les tests

Une fonctionnalité terminée = un commit. Ne pas accumuler plusieurs sujets dans un commit, ni
attendre la fin de la session.

## 1. Tester

```bash
npm run check                      # format, lint, types, Vitest, build : doit être vert
npx playwright test <fichier>      # e2e concernés (voir le skill tester-le-jeu)
```

- Logique nouvelle dans `src/lib/` → son test dans `src/lib/__tests__/` dans le même commit.
- Un test e2e rouge : vérifier s'il l'était déjà sur `HEAD` (dans un worktree, voir §3) avant de
  conclure. Ne jamais commiter une régression ; signaler un échec préexistant dans le message de
  fin à l'utilisateur, pas le masquer.

## 2. Ne commiter que la fonctionnalité

La copie de travail contient souvent du travail en cours de l'utilisateur dans d'autres fichiers,
parfois dans les mêmes fichiers que la fonctionnalité.

- `git status` et `git diff` d'abord ; n'ajouter que les fichiers de la fonctionnalité
  (`git add <fichiers>`), jamais `git add -A` ni `git commit -a`.
- Fichier partagé avec un autre travail : indexer une version qui ne contient que ses propres
  changements (`git show HEAD:<f>` + les seules modifications de la fonctionnalité, puis
  `git update-index --add --cacheinfo 100644,$(git hash-object -w <tmp>),<f>`), sans toucher la
  copie de travail.
- `components.d.ts` / `auto-imports.d.ts` sont régénérés par Vite : n'y garder que les lignes des
  composants de la fonctionnalité.
- **Pas de `git stash`** pendant que `npm run dev` tourne : Vite réécrit `components.d.ts` et le
  `stash pop` échoue.

## 3. Vérifier le commit isolé

Ce qui est testé dans la copie de travail n'est pas forcément ce qui est commité. Après le commit :

```bash
git worktree add /tmp/<dossier> HEAD
ln -s "$PWD/node_modules" /tmp/<dossier>/node_modules
(cd /tmp/<dossier> && npm run check)
git worktree remove /tmp/<dossier>
```

Rouge → corriger et `git commit --amend` tant que rien n'est poussé.

## 4. Message

Français, impératif, Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`), une
ligne de titre puis, si utile, le pourquoi en quelques lignes. Terminer par la ligne
`Co-Authored-By` demandée par l'environnement. Ne pas pousser sans qu'on le demande.
