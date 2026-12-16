#!/usr/bin/env bash
# 새 세션에서 main 에 없는 큰 자료(전국 학원·카탈로그·평생학습·공개강의)를 data-snapshot 갈래에서 받아 푼다.
#   bash scripts/restore-data.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
git fetch -q --depth 1 origin data-snapshot
git --work-tree="$TMP" checkout FETCH_HEAD -- data.tar.xz data.tar.xz.sha256
git reset -q -- data.tar.xz data.tar.xz.sha256 2>/dev/null || true
(cd "$TMP" && sha256sum -c data.tar.xz.sha256)
tar -xJf "$TMP/data.tar.xz"
rm -rf "$TMP"
ls data/processed/nationwide data/processed/catalog-nationwide/catalog.json >/dev/null
echo "자료 복원 완료: $(ls data/processed/nationwide | tail -1)"
