# 에듀이음 배포 (Cloudflare Pages, 서버 없음)

> **2026-11-16 배포 완료**: Pages 프로젝트 `eduieum` (zip 직접 올리기) → https://eduieum.pages.dev · 사용자 도메인 **https://eduieum.com**, www.eduieum.com Active·SSL. 가비아 네임서버 → josh/sonia.ns.cloudflare.com, Cloudflare 도메인 Active. 아직 검색 노출 끔(공개 전).
> 2026-11-17 공개용 빌드: 운영자·문의(운영자 제공 값, 저장소에는 쓰지 않고 빌드 때만 넣음)·시행일 2026-11-17·`INDEXING_ENABLED=true`·`SHOW_UPCOMING=false` → 사이트맵 124개. 자동 빌드에도 쓰려면 GitHub 저장소 Variables에 `OPERATOR_NAME`·`CONTACT_EMAIL`·`POLICY_EFFECTIVE_DATE`·`INDEXING_ENABLED`·`SHOW_UPCOMING`을 넣는다.
> 첫 화면 깜빡임 수정: 미리 그린 HTML 위에 동작만 붙임(hydrate). 조건 붙은 주소·없는 주소는 한 번에 바꿔 끼움.

작성 2026-11-17. 사이트는 **정적 파일만**으로 돌아간다(서버·DB 없음, PLAN 16장). Cloudflare 계정은 떠나셈 때 만든 것, 도메인 eduieum.com은 가비아에서 구매.

## 0. 파일 만들기 (자료를 받아 둔 환경에서)
```
cd edustep
SITE_URL=https://eduieum.com npm run site:build      # → out/ (약 130MB, 파일 657개, 큰 파일 25MB 미만)
```
- 화면 282개를 미리 그려 둔다(지역 요약 240·안내 글 21 등). 학원·강좌 검색 결과는 브라우저가 /data/ 파일을 받아 채운다.
- 설정은 이때 들어간다: `INDEXING_ENABLED`(공개 전엔 넣지 않음 → 모두 noindex), `SHOW_UPCOMING`, `ADSENSE_CLIENT`·`ADSENSE_SLOT`·`ADS_ENABLED`, `NEXT_PUBLIC_KAKAO_JS_KEY`, `OPERATOR_NAME`·`CONTACT_EMAIL`·`POLICY_EFFECTIVE_DATE`.
- `404.html`을 두지 않는다 → 없는 주소(예: /academies/…)는 Cloudflare Pages가 index.html을 주고 앱이 주소를 읽어 그린다.

## 1. 처음 올리기 — 방법 A: 대시보드에 zip 올리기 (가장 쉬움, 명령어 없음)
1. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Pages** → **Upload assets**(직접 올리기).
2. 프로젝트 이름 `eduieum` → 만들기.
3. 받은 `eduieum-site.zip`(out 폴더를 압축한 것)을 끌어다 놓고 **Deploy**.
4. 임시 주소 `https://eduieum.pages.dev` 로 열리는지 확인 (이름이 이미 쓰였으면 다른 이름이 붙음).
   - 대시보드 직접 올리기의 파일 수·크기 한도는 화면 안내를 확인 (지금 657개·최대 8.5MB).

## 1. 처음 올리기 — 방법 B: 명령어 (PC에서, 장사하셈 때처럼)
```
npx wrangler login
npx wrangler pages project create eduieum --production-branch main
npm run site:deploy                 # = npx wrangler pages deploy out --project-name eduieum
```

## 2. eduieum.com 연결 (가비아 도메인)
루트 도메인(eduieum.com)을 Pages에 붙이려면 **도메인을 Cloudflare에서 관리**해야 한다(myshoplan.com과 같은 방식).
1. Cloudflare 대시보드 → **Add a domain** → `eduieum.com` → Free 요금제.
2. Cloudflare가 보여 주는 **네임서버 2개**를 적어 둔다.
3. 가비아 → My가비아 → 도메인 관리 → eduieum.com → **네임서버 설정** → 위 2개로 바꾼다 (반영까지 몇 분~최대 하루).
4. Cloudflare → Workers & Pages → `eduieum` → **Custom domains** → `eduieum.com` 추가 (필요하면 `www.eduieum.com`도).
5. SSL/TLS → Edge Certificates → **Always Use HTTPS** 켜기.
- 장사하셈 경험(DEPLOY_GUIDE): 주황 구름(Proxied)이면 한국 접속이 미국 LA 거점을 거쳐 느려졌다 → 연결 뒤 한국에서 속도를 재 보고, 느리면 같은 방법(DNS only) 검토.

## 3. 다시 올리기 (자료·화면을 고친 뒤)
- 방법 A: out 폴더를 다시 압축해 같은 프로젝트에 **Create deployment**로 올린다.
- 방법 B: `npm run site:build && npm run site:deploy`.
- 자동: `.github/workflows/edustep-data-refresh.yml` 이 매월 자료를 새로 받고 사이트를 만든다. 저장소 비밀값에 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 넣으면 배포까지 한다. (main 브랜치에 반영돼야 동작)

## 4. 공개(검색 노출) 켜기 — 애드센스 체크리스트를 먼저
- [예시] 값(운영자·문의·시행일)을 실제 값으로 → `INDEXING_ENABLED=true` 로 다시 빌드·배포 → 서치 콘솔에 `https://eduieum.com/sitemap.xml` 제출.

## 명령으로 바로 배포 (2026-11-16부터)
- 필요한 값: `CLOUDFLARE_API_TOKEN`(권한: Account / Cloudflare Pages / Edit), `CLOUDFLARE_ACCOUNT_ID` — 저장소에 넣지 않는다 (작업 환경에만).
- 작업 환경 네트워크 허용 목록에 `api.cloudflare.com` 필요.
- `npm run site:build` (운영자 설정값과 함께) → `npm run site:deploy`
