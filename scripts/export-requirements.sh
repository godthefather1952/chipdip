#!/usr/bin/env bash
# Export the permanent requirement index to CSV for planning/tooling.
#
# Source: docs/master-plan-v4/REQUIREMENTS.md
# Usage:  scripts/export-requirements.sh [output.csv]
set -euo pipefail

SRC="${CHIPDIP_REQUIREMENTS:-docs/master-plan-v4/REQUIREMENTS.md}"
OUT="${1:-docs/plan/requirements.csv}"

[ -f "$SRC" ] || { echo "missing $SRC" >&2; exit 1; }
mkdir -p "$(dirname "$OUT")"

awk -F'|' '
  function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
  function q(s) { gsub(/"/, "\"\"", s); return "\"" s "\"" }
  BEGIN { print "id,requirement,phase,status,depends_on,specification" }
  /^\| *ID *\|/ { next }
  /^\| *[A-Z][A-Z0-9-]* *\|/ {
    printf "%s,%s,%s,%s,%s,%s\n", q(trim($2)), q(trim($3)), trim($4), trim($5), q(trim($6)), q(trim($7))
  }
' "$SRC" > "$OUT"

echo "wrote $OUT" >&2
