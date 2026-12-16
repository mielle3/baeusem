# 외부 연동 목록 (에듀이음)

작성 2026-11-17. 서버 없이 운영하는 동안(PLAN 16장) **모든 외부 자료는 ‘받아서 파일로 만든 뒤 정적 화면이 읽는’ 방식**이다. 실시간 호출은 지도(카카오)와 광고(애드센스)뿐이며, 둘 다 이용자 브라우저에서 직접 불린다.

> **설정은 빌드할 때 들어갑니다.** 홈처럼 미리 만들어 두는 화면이 있어, 환경 변수를 바꾸면 반드시 다시 빌드(`npm run build`)해야 반영됩니다 (2026-11-17 확인).

## 1. 자료 원천

| # | 원천 | 키 | 무엇 | 받는 명령 | 상태 (2026-11-17) |
|---|---|---|---|---|---|
| 1 | 나이스 교육정보 개방포털 학원교습소정보 | `NEIS_API_KEY` (필수) | 전국 학원·교습소 77,973곳 | `npm run data:ingest-nationwide` | 수집 완료 |
| 2 | 공공데이터포털 전국평생학습강좌표준데이터 | 없음 | 평생학습 강좌 29,619개 | `npm run data:ingest-lifelong` | 수집 완료 |
| 3 | 공공데이터포털 파일·표준데이터 (KEDI 기관, 문해, 학점은행, 도서관, 박물관, 청소년시설, 지자체 노인교실·복지관 27개) | 없음 | 배울 곳 12,063곳 | `npm run data:fetch-lifelong-files` → `npm run data:build-institutions` | 수집 완료 |
| 4 | 공공데이터포털 전국대학공개강의(KOCW) 표준데이터 | 없음 | 공개강의 17,235개 | `npm run data:ingest-open-lectures` | 수집 완료 |
| 5 | 카카오 로컬 API (주소→좌표) | `KAKAO_REST_API_KEY` | 학원·기관 좌표 | `npm run data:geocode` | **키 없음 — 대기** (지금 좌표 242곳: 개발용 OSM 표본) |
| 6 | 공공 상담 창구 (대교협·1388·다누리 등 10곳) | 없음 | 연락처·운영시간 | 사람이 확인 (`lib/connect/public-help.ts`) | 확인 2026-11-17, 분기마다 재확인 권장 |

**한 번에 모두**: `NEIS_API_KEY=… KAKAO_REST_API_KEY=… npm run data:refresh-all` — 원천별 결과표, 실패해도 이전 자료 유지 (급감 보류·누락≠폐원 규칙 그대로).

## 2. 브라우저에서 직접 부르는 것

| 연동 | 키 | 쓰는 곳 | 상태 |
|---|---|---|---|
| 카카오 지도 JavaScript SDK | `NEXT_PUBLIC_KAKAO_JS_KEY` (공개 키, **도메인 등록 필요**: eduieum.com) | 학원 찾기 지도·반경 | 코드 준비 (`components/KakaoMap.tsx`), 키 없어 **그려 보지 못함**. 키 없으면 개발용 OpenStreetMap |
| 구글 애드센스 | `ADSENSE_CLIENT` (ca-pub-…), `ADSENSE_SLOT`, `ADS_ENABLED=true` | 안내 글 끝, 지역 요약 끝 (목록 사이에는 넣지 않음, ‘광고’ 표시) | 코드 준비: 소유 확인 메타, `/ads.txt`, 광고 자리 |

## 3. 자동 갱신

- `.github/workflows/edustep-data-refresh.yml` — 매월 2일 03:17(KST) + 수동 실행. `data:refresh-all` → 시험 → 정적 미리보기 빌드 → 결과물 보관(14일) → 요약 파일 커밋.
- **동작 조건**: ① 이 파일이 기본 브랜치(main)에 있어야 예약 실행됨 ② 저장소 Actions 비밀값에 `NEIS_API_KEY`(필수), `KAKAO_REST_API_KEY`(선택) ③ GitHub Actions 사용 한도(비공개 저장소 무료 시간) 확인 — 미확인.
- 배포: Cloudflare Pages 프로젝트 `eduieum` (docs/DEPLOY.md). 비밀값 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`가 있으면 자동 배포.

## 4. 운영자가 할 일 (키·설정)

1. **카카오 개발자 콘솔**에서 앱 만들기 → REST API 키(좌표 변환)·JavaScript 키(지도) 발급 → 플랫폼에 `https://eduieum.com` 등록. 무료 한도·좌표 저장 허용 여부는 약관에서 확인 (미확인).
2. 이 작업 환경에서 좌표 변환을 돌리려면 클라우드 환경 네트워크에 `dapi.kakao.com` 허용 + `KAKAO_REST_API_KEY` 환경 변수.
3. GitHub 저장소 비밀값: `NEIS_API_KEY`, `KAKAO_REST_API_KEY`.
4. 애드센스 승인 뒤: `ADSENSE_CLIENT`, `ADSENSE_SLOT`, `ADS_ENABLED=true`. 심사 기간에는 `SHOW_UPCOMING=false`.

## 5. 연동하지 못한 것 (이유)
- 문화기반시설(XLSX)·보건복지부 노인복지 시설현황(HWPX)·가족센터(HWPX)·다문화센터(PDF): 포털에 내려받기 경로 없음.
- 공공데이터 API(`api.data.go.kr`: K-MOOC, 학점은행 정보공시, 경기도 노인교실 등), 국가평생교육진흥원, 고용24: 이 환경 네트워크 차단 + 인증키 필요.
