#!/usr/bin/env bash
# Publie le projet sur votre compte GitHub et active GitHub Pages.
# Prérequis : git et GitHub CLI (https://cli.github.com), puis « gh auth login ».
set -e
DEPOT="${1:-iise-delegation}"
cd "$(dirname "$0")"
[ -d .git ] || { git init -b main && git add . && git commit -m "Application de gestion de la délégation IISE 2027"; }
gh repo create "$DEPOT" --public --source=. --remote=origin --push
USER=$(gh api user --jq .login)
gh api -X POST "repos/$USER/$DEPOT/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true
echo ""
echo "Dépôt     : https://github.com/$USER/$DEPOT"
echo "Application (disponible dans 1 à 2 minutes) : https://$USER.github.io/$DEPOT/"
echo "Installation / QR : https://$USER.github.io/$DEPOT/install.html"
