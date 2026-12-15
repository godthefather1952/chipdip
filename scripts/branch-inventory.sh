#!/usr/bin/env bash
# Generate docs/plan/BRANCH_INVENTORY.csv from the remote-tracking refs.
#
# Usage:
#   scripts/branch-inventory.sh [output.csv]
#
# Read-only: never modifies branches, tags or working tree.
set -euo pipefail

OUT="${1:-docs/plan/BRANCH_INVENTORY.csv}"
DEV="${CHIPDIP_TRUNK:-origin/develop}"
WAVE="${CHIPDIP_WAVE:-origin/track/creator-windows-wave4-integration}"
PROD="${CHIPDIP_PROD:-origin/track/production-distribution}"

git rev-parse --verify -q "$DEV" >/dev/null || { echo "missing trunk ref: $DEV" >&2; exit 1; }

csv_escape() {
  # Escape double quotes and wrap in quotes.
  printf '"%s"' "$(printf '%s' "$1" | sed 's/"/""/g')"
}

family_of() {
  case "$1" in
    track/bc09*) echo "bc09" ;;
    track/bc0*) echo "build" ;;
    track/dsp-*) echo "dsp" ;;
    track/agent-*) echo "agent" ;;
    track/creator-*) echo "creator" ;;
    track/phase1*) echo "phase1" ;;
    track/production-*) echo "production" ;;
    track/standalone*) echo "standalone" ;;
    track/clap*) echo "clap" ;;
    track/macos*|track/vst3*) echo "macos-vst3" ;;
    track/w0[1-7]*) echo "wave-scratch" ;;
    track/repair-*|track/a8-*|track/a10-*) echo "repair" ;;
    docs/*|track/briefs*) echo "docs" ;;
    diagnostic*) echo "diagnostic" ;;
    track/npm*|track/ci-*) echo "ci-security" ;;
    track/intelligence*|track/match*) echo "intelligence" ;;
    track/mvp*) echo "mvp" ;;
    track/auv2*) echo "auv2" ;;
    track/native*) echo "native" ;;
    track/lane-*) echo "lane" ;;
    track/security*) echo "security" ;;
    track/multi*|multi-format*) echo "integration" ;;
    *) echo "other" ;;
  esac
}

main() {
  mkdir -p "$(dirname "$OUT")"
  printf 'branch,sha,ahead_of_develop,behind_develop,contained_in,status,family,tip_date,last_subject\n' > "$OUT"

  git for-each-ref --format='%(refname:short)' refs/remotes/origin \
    | grep -vE '^(origin|origin/HEAD)$' \
    | LC_ALL=C sort \
    | while IFS= read -r ref; do
        name="${ref#origin/}"
        sha="$(git rev-parse "$ref")"
        ahead="$(git rev-list --count "$DEV..$ref" 2>/dev/null || echo '?')"
        behind="$(git rev-list --count "$ref..$DEV" 2>/dev/null || echo '?')"

        if git merge-base --is-ancestor "$ref" "$DEV" 2>/dev/null; then
          contained="develop"
        elif git merge-base --is-ancestor "$ref" "$WAVE" 2>/dev/null; then
          contained="wave4"
        elif git merge-base --is-ancestor "$ref" "$PROD" 2>/dev/null; then
          contained="production-distribution"
        else
          contained="none"
        fi

        case "$name" in
          develop) status="trunk" ;;
          main) status="baseline" ;;
          *) case "$contained" in
               develop) status="merged" ;;
               wave4) status="contained-in-wave4" ;;
               production-distribution) status="contained-in-production" ;;
               *) status="orphan" ;;
             esac ;;
        esac

        family="$(family_of "$name")"
        tip_date="$(git log -1 --format='%ad' --date=short "$ref" 2>/dev/null || echo '?')"
        subject="$(git log -1 --format='%s' "$ref" 2>/dev/null || echo '')"

        printf '%s,%s,%s,%s,%s,%s,%s,%s,%s\n' \
          "$(csv_escape "$name")" "$sha" "$ahead" "$behind" "$contained" "$status" "$family" "$tip_date" \
          "$(csv_escape "$subject")" >> "$OUT"
      done

  echo "wrote $OUT" >&2
}

main "$@"
