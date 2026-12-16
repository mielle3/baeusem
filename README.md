# EduStep (가칭) — 학원 비교 + 우리 아이 교육 기록

> 공개 전 개발 중. 모든 페이지 `noindex`. 장사하셈(myshoplan.com)과 별개의 앱이며 배포 설정이 없습니다.

기획: [docs/PLAN.md](docs/PLAN.md) · 데이터 필드: [docs/DATA_MAPPING.md](docs/DATA_MAPPING.md)

## 실행

```bash
cd edustep
npm install
npm run dev          # http://localhost:3100
```

| 명령 | 내용 |
| --- | --- |
| `npm test` | 비용 계산·NEIS 파싱·수집 안전장치·학년 계산 단위 테스트 |
| `npm run typecheck` | 타입 검사 |
| `npm run build` / `npm start` | 운영 빌드 / 실행 (포트 3100) |
| `node preview/build.mjs <출력.html>` | claude.ai 링크로 보는 단일 페이지 미리보기 만들기 (서버 없이 동작) |
| `npm run data:build-sample` | 저장된 NEIS 원문 표본으로 `data/processed/academies.json` 다시 만들기 |
| `NEIS_API_KEY=… npm run data:ingest-nationwide` | 전국 17개 교육청 수집 → 요약 + 화면용 시군구 조각(`data/processed/catalog-nationwide/`). 끊겨도 이어 받음 |
| `npm run data:build-catalog -- --from … --summary …` | 정규화 자료로 화면용 조각만 다시 만들기 |
| `EDUSTEP_CATALOG=data/processed/catalog-nationwide node preview/build.mjs out/index.html` | 전국 조각을 쓰는 미리보기 (화면 + `out/data/` 파일) |
| `npm run data:ingest-lifelong` | 전국 평생학습 강좌 받기 (키 없음) |
| `npm run data:fetch-lifelong-files` → `npm run data:build-institutions` | 배울 곳(기관·도서관·노인대학 등) 원문 받기 → `data/processed/institutions.json` |
| `npm run data:ingest-open-lectures` | 대학 공개강의(KOCW) 받기 |
| `npx tsx scripts/report-unclassified.ts` | 분야를 못 정한 강좌 검토표 → `docs/review/unclassified-courses.csv` |
| `NEIS_API_KEY=… npm run data:ingest` | 실제 수집 (기본: 경기 시흥시·안산시, 입시·검정 및 보습). `-- --zones 시흥시,부천시` |

## 환경 변수 (모두 선택)

| 이름 | 용도 |
| --- | --- |
| `NEIS_API_KEY` | 수집 스크립트 전용. 저장소에 넣지 않음 |
| `CONTACT_EMAIL` | 정정 요청·문의 받을 주소 |
| `OPERATOR_NAME` | 운영 주체 표기 |
| `INDEXING_ENABLED` | `true`일 때만 검색 노출 (공개 승인 후) |

## 구조

```
app/            화면·API (Next.js App Router)
components/     비교 담기, 비교함, 정정 요청, my/ (우리 아이 기록)
lib/data/       NEIS 파싱·정규화, 수집 반영 판단, 데이터 읽기
lib/fees/       비용 계산 규칙 (명세 9장)
lib/my/         개인 기록 스키마, 학년 계산, 월 교육비·주간 일정
data/raw/       원천 응답 원문 (수집 시각·조건 포함)
data/processed/ 마지막 정상 배치, 이전 배치(되돌리기용), 실행 기록
scripts/        수집 스크립트
```
