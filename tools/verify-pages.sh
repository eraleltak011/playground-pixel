#!/usr/bin/env bash
# BASE_URL can point at either GitHub Pages or a local HTTP server serving _site.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
base="${BASE_URL:-https://eraleltak011.github.io/playground-pixel}"
base="${base%/}"
paths="$(node tools/catalog.mjs)"
attempts="${VERIFY_ATTEMPTS:-12}"
pause="${VERIFY_PAUSE:-10}"
fail=0
jobs=()
check() {
  local url="$1" code i
  for ((i=1; i<=attempts; i++)); do
    code="$(curl -LsS --max-time 8 -o /dev/null -w '%{http_code}' "$url" 2>/dev/null)" || code="000"
    if [[ "$code" == "200" ]]; then printf 'OK   %s\n' "$url"; return 0; fi
    if ((i<attempts)); then sleep "$pause"; fi
  done
  printf 'FAIL %s (%s)\n' "$url" "$code" >&2
  return 1
}
while IFS= read -r path; do
  [[ -n "$path" ]] || continue
  check "$base$path" &
  jobs+=("$!")
done <<< "$paths"
for pid in "${jobs[@]}"; do wait "$pid" || fail=1; done
exit "$fail"
