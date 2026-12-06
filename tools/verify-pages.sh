#!/usr/bin/env bash
# tools/verify-pages.sh
# デプロイ後の公開 URL を全部 200 確認する。Actions の verify ジョブとローカル確認の両方で使う。
# 使い方: BASE_URL=https://eraleltak011.github.io/playground-pixel bash tools/verify-pages.sh
# 反映待ちを考慮して、1 URL あたり最大 2 分（10 秒 x 12 回）リトライする。
set -euo pipefail

BASE_URL="${BASE_URL:-https://eraleltak011.github.io/playground-pixel}"
BASE_URL="${BASE_URL%/}"

paths="$(node -e "const c = require('./apps.json'); console.log(['/', ...c.apps.map((a) => '/apps/' + a.id + '/')].join('\n'))")"

fail=0
for path in $paths; do
  url="$BASE_URL$path"
  ok=0
  for _ in $(seq 1 12); do
    code="$(curl -s -o /dev/null -w '%{http_code}' "$url" || echo 000)"
    if [ "$code" = "200" ]; then ok=1; break; fi
    sleep 10
  done
  if [ "$ok" -eq 1 ]; then
    echo "OK   $url"
  else
    echo "FAIL $url"
    fail=1
  fi
done
exit "$fail"
