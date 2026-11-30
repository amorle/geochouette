#!/usr/bin/env bash
# Crée le dépôt privé amorle/geochouette, pousse le code et active GitHub Pages (via Actions).
# Prérequis : gh connecté au compte amorle (`gh auth login`).
set -euo pipefail

OWNER="${OWNER:-amorle}"
REPO="${REPO:-geochouette}"

gh auth status >/dev/null || { echo "Connecte-toi d'abord : gh auth login"; exit 1; }

if gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Le dépôt $OWNER/$REPO existe déjà : simple push."
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
  git push -u origin main
else
  gh repo create "$OWNER/$REPO" --private --source=. --remote=origin --push \
    --description "GéoChouette : jeux cartographiques autour des légendes de Dijon (GeoDataDays 2027, Atol CD)"
fi

echo "Activation de GitHub Pages (source : GitHub Actions)…"
if gh api -X POST "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 \
  || gh api -X PUT "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1; then
  echo "Pages activé. Le déploiement démarre avec le workflow « Publication GitHub Pages »."
  echo "Suivi : gh run watch --repo $OWNER/$REPO"
  echo "Adresse : https://$OWNER.github.io/$REPO/"
else
  echo "⚠️  Impossible d'activer Pages sur ce dépôt privé."
  echo "   GitHub Pages pour un dépôt privé demande GitHub Pro, Team ou Enterprise."
  echo "   Le code est bien en ligne ; Pages s'activera en relançant ce script après"
  echo "   passage à un compte payant ou en rendant le dépôt public :"
  echo "   gh repo edit $OWNER/$REPO --visibility public --accept-visibility-change-consequences"
fi
