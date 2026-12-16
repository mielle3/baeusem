#!/usr/bin/env bash
# 자료를 새로 받은 뒤, 큰 자료를 압축해 data-snapshot 갈래에 올린다 (main 은 건드리지 않음).
#   bash scripts/save-data.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DIRS="data/raw/nationwide data/processed/nationwide data/processed/catalog-nationwide data/raw/lifelong data/processed/lifelong data/raw/lifelong-files data/raw/open-lectures data/processed/open-lectures data/raw/fees data/raw/colleges"
W="$(mktemp -d)"
tar -cf - $DIRS | xz -T0 -6 > "$W/data.tar.xz"
(cd "$W" && sha256sum data.tar.xz > data.tar.xz.sha256)
git clone -q --depth 1 --branch data-snapshot "$(git remote get-url origin)" "$W/repo"
cp "$W/data.tar.xz" "$W/data.tar.xz.sha256" "$W/repo/"
cd "$W/repo"
git add -A
git -c user.name="baeusem-data" -c user.email="actions@users.noreply.github.com" commit -qm "자료 스냅샷 $(date -u +%Y-%m-%d)" || { echo '바뀐 것 없음'; exit 0; }
git push -q origin data-snapshot
echo "자료 스냅샷 올림 ($(du -h "$W/data.tar.xz" | cut -f1))"
