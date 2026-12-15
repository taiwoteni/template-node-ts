#!/usr/bin/env bash
# One-time setup for a repo made from template-node-ts.
# Fills in the placeholders, moves the project README and changelog into place,
# then deletes .template/ and this script.
#
# Interactive:      ./scripts/init.sh
# Non-interactive:  PROJECT_NAME=... DESCRIPTION=... ./scripts/init.sh --yes
#   (also OWNER, REPO, HOLDER and PACKAGE_NAME; anything unset falls back to the defaults below)
set -euo pipefail

self="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

if [ ! -d .template ]; then
  echo "Already initialised: .template/ is gone." >&2
  exit 1
fi

assume_yes=0
[ "${1:-}" = "--yes" ] && assume_yes=1

# Defaults: the folder name, the GitHub remote, and git's user.name.
origin="$(git remote get-url origin 2>/dev/null || true)"
default_repo="$(basename "$PWD")"
default_owner=""
if [[ "$origin" =~ github\.com[:/]([^/]+)/([^/]+)$ ]]; then
  default_owner="${BASH_REMATCH[1]}"
  default_repo="${BASH_REMATCH[2]%.git}" # repo names may contain dots, so strip only a final .git
fi
default_holder="$(git config user.name 2>/dev/null || true)"

ask() { # ask VAR "Prompt" default
  local var="$1" prompt="$2" def="$3" current="${!1:-}"
  if [ -n "$current" ]; then return; fi
  if [ "$assume_yes" -eq 1 ]; then printf -v "$var" '%s' "$def"; return; fi
  local answer
  read -r -p "$prompt${def:+ [$def]}: " answer
  printf -v "$var" '%s' "${answer:-$def}"
}

ask REPO "Repository name" "$default_repo"
ask PROJECT_NAME "Project name (README title)" "$REPO"
ask DESCRIPTION "One-line description" ""
ask OWNER "GitHub owner" "$default_owner"
ask HOLDER "Copyright holder" "$default_holder"
YEAR="$(date +%Y)"

# npm package names are lowercase and URL-safe: letters, digits, '-', '.', '_', not starting with '.' or '_'.
npm_name() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | tr -c 'a-z0-9._-' '-' | sed -E 's/^[._]+//'; }
ask PACKAGE_NAME "npm package name" "$(npm_name "$REPO")"
if [[ ! "$PACKAGE_NAME" =~ ^[a-z0-9][a-z0-9._-]*$ ]] || [ "${#PACKAGE_NAME}" -gt 214 ]; then
  echo "'$PACKAGE_NAME' is not a valid npm package name; nothing changed." >&2
  exit 1
fi

for v in REPO PROJECT_NAME DESCRIPTION OWNER HOLDER; do
  if [ -z "${!v}" ]; then
    echo "$v is empty; nothing changed." >&2
    exit 1
  fi
done
export REPO PROJECT_NAME DESCRIPTION OWNER HOLDER YEAR PACKAGE_NAME

# Swap the template's own README and changelog for the project versions.
mv .template/README.md README.md
mv .template/CHANGELOG.md CHANGELOG.md
rmdir .template

# Replace placeholders in every text file. Values are read from the environment,
# so quotes, slashes and ampersands in them are safe.
skip=(--exclude-dir=.git --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=coverage --exclude=init.sh)
grep -rIl "${skip[@]}" -e '{{[A-Z_]*}}' . | while IFS= read -r f; do
  perl -pi -e 's/\{\{(PROJECT_NAME|DESCRIPTION|OWNER|REPO|YEAR|HOLDER)\}\}/$ENV{$1}/g' "$f"
done || true
perl -pi -e 's/^Copyright \(c\) .*/Copyright (c) $ENV{YEAR} $ENV{HOLDER}/' LICENSE

# package.json keeps the template's own description, so the template stays a valid package. The
# project's goes in here, escaped for JSON.
perl -pi -e '
  if (/^  "description": /) {
    my $d = $ENV{DESCRIPTION};
    $d =~ s/(["\\])/\\$1/g;
    $d =~ s/\t/\\t/g;
    $_ = qq(  "description": "$d",\n);
  }
' package.json

# Rename the sample package.
grep -rIl "${skip[@]}" -e 'starter-service' . | while IFS= read -r f; do
  perl -pi -e 's/\bstarter-service\b/$ENV{PACKAGE_NAME}/g' "$f"
done || true

leftover="$(grep -rIn "${skip[@]}" -e '{{[A-Z_]*}}' -e 'starter-service' . || true)"
if [ -n "$leftover" ]; then
  echo "Placeholders left behind:" >&2
  echo "$leftover" >&2
  exit 1
fi

rm -- "$self"

cat <<EOF
Done: ${PROJECT_NAME} is set up.

Next:
  pre-commit install        # secret scan before every commit
  pnpm install              # needs Node 26 and pnpm 12
  make test                 # the Postgres tests need Docker
  make up
  git add -A && git commit -m "Initialise from template-node-ts"
EOF
