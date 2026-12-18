#!/usr/bin/env bash
# 배우셈 배포: 사이트를 만들고(out/), 배포 전용 갈래(site)에 올리면 GitHub Actions 가 Cloudflare Pages(baeusem, 새 계정)에 배포한다.
#   OPERATOR_NAME=… CONTACT_EMAIL=… bash preview/release.sh
# (이 작업 환경은 Cloudflare 토큰을 요청에 덮어써 넣어 파일 업로드가 막히므로, 실제 업로드는 GitHub 에서 한다)
set -euo pipefail
cd "$(dirname "$0")/.."
: "${OPERATOR_NAME:?OPERATOR_NAME 이 필요합니다}"
: "${CONTACT_EMAIL:=contact@baeusem.com}"
export SITE_URL=https://baeusem.com POLICY_EFFECTIVE_DATE=2026-11-17 INDEXING_ENABLED=true SHOW_UPCOMING=false OPERATOR_NAME CONTACT_EMAIL
# 교육 소식 최신 목록 (실패해도 이전 목록으로 계속)
NODE_USE_ENV_PROXY=1 npx tsx scripts/fetch-news.ts || echo '교육 소식 갱신 실패 — 이전 목록 사용'
# 링크 미리보기 그림 (숫자를 자료와 맞춤). Playwright 가 없으면 저장된 그림을 그대로 쓴다
npx tsx scripts/build-og.ts || echo '미리보기 그림 갱신 실패 — 저장된 그림 사용'
node preview/build-site.mjs
DEPLOY_DIR="${DEPLOY_DIR:-$(cd .. && pwd)/site-deploy}"
# 배포 갈래를 받는 저장소: 이 저장소(mielle3/baeusem)의 site 갈래.
DEPLOY_REPO="${DEPLOY_REPO:-$(git remote get-url origin)}"
[ -d "$DEPLOY_DIR/.git" ] || git init -q -b site "$DEPLOY_DIR"
git -C "$DEPLOY_DIR" remote set-url origin "$DEPLOY_REPO" 2>/dev/null || git -C "$DEPLOY_DIR" remote add origin "$DEPLOY_REPO"
if git -C "$DEPLOY_DIR" fetch -q --depth 1 origin site 2>/dev/null; then
  git -C "$DEPLOY_DIR" checkout -q -B site FETCH_HEAD
else
  # 받는 저장소에 site 갈래가 아직 없음(새 저장소): 옛 배포 기록을 끌고 가지 않게 빈 기록으로 새로 시작
  rm -rf "$DEPLOY_DIR/.git" && git init -q -b site "$DEPLOY_DIR" && git -C "$DEPLOY_DIR" remote add origin "$DEPLOY_REPO"
fi
# 배포 칸을 비우고(.git 제외) 새 결과물을 복사
find "$DEPLOY_DIR" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -a out/. "$DEPLOY_DIR/"
mkdir -p "$DEPLOY_DIR/functions/academies" "$DEPLOY_DIR/functions/api" "$DEPLOY_DIR/lib" "$DEPLOY_DIR/.github/workflows"
cp functions/api/*.ts "$DEPLOY_DIR/functions/api/"
cp "functions/academies/[id].ts" "$DEPLOY_DIR/functions/academies/"
mkdir -p "$DEPLOY_DIR/workers" && rm -rf "$DEPLOY_DIR/workers/mail" && cp -r workers/mail "$DEPLOY_DIR/workers/"   # 정정 요청 메일 Worker(deploy-site.yml이 배포)
cp lib/news.ts lib/*.mjs "$DEPLOY_DIR/lib/"  # 서버 함수가 읽는 lib: 이름을 하나씩 적지 않고 .mjs 모두 (12/15 correction.mjs가 빠져 배포 실패)
cp preview/site-branch/deploy-site.yml "$DEPLOY_DIR/.github/workflows/deploy-site.yml"
cd "$DEPLOY_DIR"
git add -A
if git diff --cached --quiet; then echo '바뀐 것 없음 — 배포 생략'; exit 0; fi
git -c user.name="baeusem-deploy" -c user.email="actions@users.noreply.github.com" commit -qm "배우셈 배포 $(date -u +%Y-%m-%dT%H:%MZ)"
git -c push.negotiate=true push -q origin site
echo "배포 요청 완료: GitHub Actions 'deploy site' 가 Cloudflare Pages(baeusem)에 올립니다"
