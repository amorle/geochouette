#!/usr/bin/env bash
# Crée le dépôt privé amorle/geochouette, pousse le code et active GitHub Pages (via Actions).
# Prérequis : gh connecté au compte amorle (`gh auth login`).
set -euo pipefail

OWNER="${OWNER:-amorle}"
REPO="${REPO:-geochouette}"

gh auth status >/dev/null || { echo "Connecte-toi d'abord : gh auth login"; exit 1; }

# gh doit être connecté avec le compte propriétaire du dépôt (gh peut gérer plusieurs comptes).
GH_USER="$(gh api user --jq .login)"
if [ "$GH_USER" != "$OWNER" ]; then
  echo "gh est connecté en tant que « $GH_USER », pas « $OWNER »."
  echo "Bascule de compte : gh auth switch -u $OWNER   (ou gh auth login pour l'ajouter)"
  exit 1
fi

# Push avec le seul jeton de gh : ignore les identifiants GitHub déjà enregistrés
# (trousseau macOS, autre compte), qui provoquent sinon un « Permission denied … 403 ».
push_main() {
  git -c credential.helper= -c "credential.helper=!gh auth git-credential" push -u origin main
}

if gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Le dépôt $OWNER/$REPO existe déjà : simple push."
  if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "https://github.com/$OWNER/$REPO.git"
  else
    git remote add origin "https://github.com/$OWNER/$REPO.git"
  fi
  push_main
else
  # gh crée le dépôt et ajoute le remote origin (HTTPS) ; le push passe par push_main.
  gh repo create "$OWNER/$REPO" --private --source=. --remote=origin \
    --description "GéoChouette : jeux cartographiques autour des légendes de Dijon (GeoDataDays 2027, Atol CD)"
  push_main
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
