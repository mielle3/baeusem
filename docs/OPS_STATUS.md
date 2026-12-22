# 운영 등록 현황 — 배우셈 (baeusem.com)

2026-11-18 사이트 이름을 에듀이음 → 배우셈으로 바꾸고 **새 Cloudflare 계정에서 새로 시작**한다.
eduieum.com 과 기존 계정은 손대지 않는다 (이름 변경 전 배포본으로 되돌려 둠, 연결·이동 없음).

**호규상에게 할 일을 적기 전에 이 표부터 본다. 여기 '완료'인 것은 다시 부탁하지 않는다**(2026-12-15 호규상 "잘 알면서 또 하라는 건 왜 그러는거야? 기억을 못해?" — 이미 끝난 사이트맵 제출·문의 메일 확인을 다시 부탁함). 사이트맵은 주소(sitemap.xml)가 같으면 내용이 늘어도 다시 제출하지 않는다(검색엔진이 다시 읽어 감).

## 미해결 (작업을 시작할 때 이것부터 본다)

호규상 2026-12-22 "문제들이나 해야 할 일들은 꼭 기억하고 메모하여 ops에 적거나 md에 기록하여 꼭 해결할 수 있도록 시스템으로 만들어둘 것".
규칙: 문제를 찾거나 할 일이 생기면 **그 자리에서** 아래 표에 한 줄 넣는다(언제·무엇·막힌 까닭·다음 할 일). 끝내면 줄을 지우고 맨 아래 '끝낸 것'에 날짜·커밋과 함께 옮긴다. 세션 끝 보고 전에 이 표를 다시 맞춘다. 허브 Daily ops에도 같은 줄을 보낸다.

| 생긴 날 | 무엇 | 막힌 까닭 / 지금 상태 | 다음 할 일 |
|---|---|---|---|
| 12-22 | 학원 교습비 없는 지역: 인천·세종·충북 | 인천은 포털에 누리집 링크만 있고 파일은 교육지원청마다 따로(동부 dongbu.ice.go.kr, 강화 ganghwa.ice.go.kr, 나머지는 못 찾음)이고 프로그램 요청에는 68바이트 빈 화면만 줌. 충북은 www.cbe.go.kr 학원·교습소 정보공개(mi=11470, cntntsId=35603)인데 이 환경에서 안 열려 파일 자리를 못 봄. 세종은 www.sje.go.kr nttSn=3073870인데 이 환경·GitHub 모두 연결 안 됨 | 파일을 브라우저로 받아 오면 바로 붙일 수 있음(호규상 PC에서 받기 또는 접속 허용) |
| 12-22 | 경남 학원 과정에 교습 기간(몇 개월)이 안 나옴 | 표본(S10-9290)에서 금액·시간은 나오는데 기간이 비어 있음. 원문 열 이름이나 표기가 다른 듯(추정) | 받은 gne 파일의 머리줄·기간 표기를 보고 scripts/ingest-fees.ts COLS·filePeriod에 더하기 |
| 12-22 | 정정 요청 광고가 12/21 거르기 배포 뒤에도 텔레그램까지 왔는지 | 들어온 시각을 확인 못 함. 12/22 판정 개편(dcfa586) 뒤 실제 Worker는 같은 글을 거름(x-baeusem-result: filtered) | 다음에 광고가 오면 받은 시각과 Worker 판(a4f78be7 이후인지)을 대조 |
| 12-22 | booknstudy 글 2편(정시·모두의카드) 콘텐츠 장부 등록 | 12-22 BOOKNSTUDY 섹션(워드프레스 연결됨)에 발행을 넘김. 원고·그림 docs/blog/2026-12-22/ (84de0c1). 앞으로 booknstudy 글은 호규상이 아니라 그 섹션이 올린다(호규상 12/22). 16:27 답: 아직 안 올림, 그 세션에서 호규상 확인을 기다림. booknstudy는 경제 분류를 없앰(그 섹션 전달) → 모두의카드 글은 분류를 일상으로 바꿀지 호규상 확인 필요 | 그 섹션이 보낸 주소 2개를 열어 그림까지 확인하고 허브 ledger.py add |
| 12-22 | 저장소의 fee-sources.json·region-stats.json이 실제 사이트보다 옛것 | 코드만 배포는 결과를 저장소에 커밋하지 않음 | 다음 전체 받기 성공 때 자동으로 맞춰짐. 전체 받기는 data.go.kr 끊김으로 12/19·12/22 실패 → 받기 재시도 간격 늘리기 검토 |

끝낸 것:
- 12-22 전체 받기에서 포털 하나만 끊겨도 배포가 멈추던 것: 지난 자료를 먼저 꺼내 두고 받아, 못 받은 원천은 지난 자료로 배포하고 실행은 맨 끝에서 실패로 표시. 교습비 파일은 따로 보관(ff7e536). 전체 받기로는 아직 돌려 보지 않음
- 12-22 경남 학원 교습비: 경상남도교육청 누리집 xlsx → 6,037곳 맞춤, 검색 노출 학원 94,250 → 100,270곳 (a91ae97, 실행 51118382585)
- 12-22 서울 학원 교습비: 서울시교육청 공개 xls 9개 → 13,604곳 맞춤, 검색 노출 학원 80,705 → 94,250곳 (cffd944, 실행 51115904154)
- 12-22 대전 학원 교습비: 포털에 파일이 없어(누리집 첨부) 교육청 게시판 원천 'dje'를 만듦 → 2,545곳 맞춤, 검색 노출 학원 78,206 → 80,705곳 (33d74b9, 실행 50949637743)
- 12-22 경기·부산 학원 교습비: xlsx 이름공간·'위치' 열 → 28,566곳 (실행 46bab2b)

**새 세션·모바일에서 이어서 할 때는 `docs/RESUME.md` 부터.** 큰 자료는 `data-snapshot` 갈래에 있다(`bash scripts/restore-data.sh`).

| 항목 | 상태 |
|---|---|
| 도메인 baeusem.com | 가비아에서 구입, 네임서버 → 새 Cloudflare 계정(molly·nash) 연결 완료. CNAME @·www → baeusem.pages.dev, **DNS only** (2026-11-18) |
| Cloudflare Pages | 새 계정(6fc5a41e…)에 `baeusem`(사이트)·`baeusem-news`(구글 뉴스) 생성·배포 완료. baeusem.com·www 연결 완료 |
| 배포 방식 | `bash preview/release.sh` → 배포 전용 갈래 `site` 에 결과물 push → GitHub Actions `deploy site` 가 Pages 에 업로드 (작업 환경에서 직접 업로드는 토큰 덮어쓰기로 막힘) |
| GitHub 저장소 | **mielle3/baeusem (Public, 2026-12-16 옮김)** — 옛 저장소 mielle3/eduieum(Private)은 옛 기록 보관용. Actions 비밀값 CLOUDFLARE_API_TOKEN·CLOUDFLARE_ACCOUNT_ID 넣음(2026-12-16), NEIS_API_KEY 넣음(2026-12-19 호규상, 옮길 때 빠져 월간 갱신·전체 빌드가 학원 자료 없이 실패하던 것), 첫 배포 성공(808efee). eduieum 워크플로 세 개 끔 |
| 통계 | Cloudflare Web Analytics(새 계정, JS Snippet 방식) + 구글 애널리틱스 속성 "배우셈"(구글 태그 GTM-M6CTQZ5J) 연결 완료 (2026-11-18). 운영자 기기는 https://baeusem.com/?notrack=1 로 제외 |
| 검색 등록 | **완료, 다시 부탁하지 않음.** 2026-12-15 사이트맵을 묶음 목록으로 바꿈(같은 주소 sitemap.xml, 559쪽+학원 138,425곳) — 호규상이 서치어드바이저 재제출도 이미 함. 네이버(메타 태그, 사이트맵·RSS·수집 요청) · 구글(도메인 속성 Cloudflare 확인, 사이트맵 성공 401개) · 다음(robots PIN, 문서·RSS·사이트맵 수집 요청) 완료 (2026-11-19). 다음 웹마스터도구는 사이트 주소+PIN 로그인 방식 |
| 구글 드라이브 동기화 | 새 구글 클라우드 프로젝트 `baeusem`: Drive API·동의 화면(배우셈, 프로덕션)·웹 클라이언트(baeusem.com·www) 완료, 사이트 반영 (2026-11-18) |
| 애드센스 | 게시자 ca-pub-6258291609365399 — 메타 태그·ads.txt 반영 (2026-11-19). **2026-12-13 심사 거절**(메일 '사이트에서 발견된 문제를 수정해야 합니다', 이유는 애드센스 계정 '사이트' 화면에만 있음, 2026-12-20 메일 확인). 이유는 아직 모름. 추정 원인(자동 생성 쪽이 많고 내용이 적음, 준비 중 쪽 노출)부터 고침(2026-12-20 호규상 "추정 원인부터 고쳐"): 신고 교습비 없는 학원 쪽·학사 일정과 급식 없는 학교 쪽·'추후 서비스 예정' 쪽을 noindex·사이트맵 제외(쪽은 열림, 기준 lib/seo.ts). 이유 확인 뒤 다시 신청. 광고 표시는 승인 뒤 ADS_ENABLED=true |
| 배경 질감 이미지 | 운영자 본인 디자인 |

내부 저장 이름(eduieum:…, eduieum-records.json)은 바꾸지 않는다 — 바꾸면 기존 기록을 못 찾는다.

## 문의 메일 (2026-11-19 완료, 다시 확인을 부탁하지 않음)
- Cloudflare(새 계정) baeusem.com → Email Routing 사용: `contact@baeusem.com` → 운영자 Gmail로 전달 (규칙 Active, 받을 주소 Verified). Catch-all은 꺼 둠(Drop, Disabled).
- 정정 요청 (2026-12-18 메일로 바꿈, 호규상): 학원·대학 상세 「정보가 다르면 정정 요청」 → POST baeusem.com/api/correction(Pages 함수, 1분 제한) → Worker `baeusem-mail`(mail.baeusem.com 전용 주소, workers/mail, send_email) → 운영자 텔레그램(주, 2026-12-19 호규상 "텔레그램으로 오게", 비밀값 TELEGRAM_BOT_TOKEN·대화방 lib/correction.mjs TELEGRAM_CHAT_ID) + Gmail(기록용). Pages 도메인에서는 Worker 경로가 Pages보다 먼저 돌지 않아(12/18 확인) 함수가 넘긴다. 받는 주소는 저장소에 두지 않음: Worker 비밀값 `MAIL_TO`(Cloudflare Workers & Pages → baeusem-mail → Settings, 12/19 호규상이 넣음, 배포해도 남음). 12/19 07:18 KST 시험 요청이 Gmail 받은편지함에 도착함. 배포 열쇠는 Cloudflare 「baeusem-deploy」(Settings → API tokens): Pages 편집 + Workers Scripts 편집 + Workers Routes 편집 + Email Routing 권한(12/18 넣음, 그런데 주소 읽기는 Authentication error 10000). 텔레그램 길은 지움. 12/21 광고 거르기(숨은 칸·유흥·도박 낱말·본문 번호 되풀이·링크 셋 넘음, lib/correction.mjs isSpam)를 Worker에 넣고, Worker 배포를 main 워크플로(data-refresh.yml Pages 배포 단계)로 옮김(예전 site 갈래에만 있어 12/18 뒤 안 올라감). 비밀값 MAIL_TO·TELEGRAM_BOT_TOKEN은 배포해도 남음.
- 사이트 문의 주소 기본값 `contact@baeusem.com` (preview/release.sh, data-refresh.yml). 다시 설정할 것 없음.

## 진행 중인 일 (2026-11-20 기준, 집·모바일에서 이어서 할 것)
| 일 | 상태 | 다음 |
|---|---|---|
| eduieum.com 끄기 | **완료 (2026-11-21 확인)**: eduieum.com A 기록 없음, www.eduieum.com·eduieum.pages.dev 이름 자체가 없음(NXDOMAIN) → 사이트·옛 Pages 프로젝트 모두 내려감. 구글 서치 콘솔 접두어 삭제 요청 제출함 | 서치 콘솔·네이버·다음·빙의 eduieum.com 속성 삭제 여부는 운영자 확인(삭제 요청이 "삭제됨"이 된 뒤 지우기). 도메인은 만료까지 보유 |
| 로고 | 의뢰서 `docs/LOGO_BRIEF.md` (운영자가 GPT로 시안 제작) | 시안 받으면 SVG로 다시 그려 머리말 로고·파비콘·홈 화면 아이콘·미리보기 그림(scripts/build-og.ts)에 반영. 지금은 파비콘 없음 |
| 애드센스 | 운영자 말(2026-11-26): 검토 신청은 12월 1일에 할 예정 (사이트 연결·ads.txt·메타 태그는 준비됨) | 승인 메일 오면 `ADS_ENABLED=true` 로 빌드·배포. 광고 자리는 안내 글·지역 화면에만 있음. **자동 광고는 끄거나 `/academies/*` 를 제외 페이지로** (학원 상세는 교습비 미공개 곳이 많아 광고를 싣지 않는 편이 안전). 검색 제외(noindex)와 광고 정책은 별개 |
| 블로그 | `docs/blog/` 3편 준비(숫자 3중 확인) | 운영자가 네이버 블로그에 올림. 회색 상자 2개 빼고, 사진은 편집기에서 다시 올림 |
| 이번 주 교육부 발표 정리 | 첫 글 `moe-2026-11-3` (11.15~20) 게시. 교육 소식 화면 위에 최신 정리 글로 가는 버튼 | **매주 1편**: 정책브리핑 교육부 보도자료 첨부(HWPX·PDF)를 직접 읽고, 학부모 관련 내용만 배우셈 말로 다시 씀(문장 옮겨 싣지 않음, 원문 링크). slug `moe-YYYY-MM-주차`, group '교육부 발표 정리'. 정책브리핑은 공공누리 표시가 없어 원문 전재·자동 요약은 하지 않음 |

## 자료 해석 주의 (2026-11-23 확인)
- 나이스 학원교습소정보의 교습비(PSNBY_THCC_CNTNT)는 **교습소만** 채워져 있다. 학원 95,221곳은 비어 있음, 금액 있는 28,444곳은 모두 교습소.
- 그래서 사이트의 교습비 숫자(지역·학년·과목별)는 모두 교습소 기준. 안내 글·지역 화면·데이터 안내·블로그·보도자료에 그렇게 표기함. 새 글을 쓸 때도 '학원 N곳'이 아니라 '교습소 N곳', '학원비'가 아니라 '교습비(교습소 기준)'로 쓴다.

## 저장소 옮기기 (2026-12-16, 호규상 "옮기는 작업")
- 원본을 mielle3/baeusem(공개)에 새 기록 한 커밋(2ec0564)으로 옮김. 옛 기록·옛 배포 갈래는 eduieum에 남김(공개 저장소에 옛 기록을 싣지 않음).
- 끝남(2026-12-16): ①~⑤ 모두. 옛 순서 기록: ① 호규상이 baeusem 저장소에 Actions 비밀값 `CLOUDFLARE_API_TOKEN`(권한 Account / Cloudflare Pages / Edit)·`CLOUDFLARE_ACCOUNT_ID` ② baeusem의 news refresh·data refresh 다시 켜기(비밀값 전까지 꺼 둠) ③ baeusem에서 `release.sh` 배포 한 번(새 site 갈래, 빈 기록에서 시작) → baeusem.com 확인 ④ eduieum 워크플로 세 개 끄기(deploy site 423167120 · news refresh 422005084 · data refresh 422005083) ⑤ 허브 sections.json repo 바꿈(옮긴 날 함).
- 공개 저장소라 Actions 분량을 쓰지 않는다.
- 대학 상세 보강 (2026-12-19 호규상 "대학에 대한 클릭율이 높아… 대학순위와 관련된 내용도 해당 학교에"): 장학금(한국장학재단_대학별 장학금 수혜 현황 15038576, 2025년 기준 → `scripts/ingest-univ-scholarship.ts --file`, `data/processed/univ-scholarship.json`, 받은 파일로 넣음·월간 자동 갱신에는 아직 없음)과 2026 중앙일보 대학평가 순위(1~30위, `lib/data/univ-rankings.ts`)를 학교 상세에 붙임. 등록금·취업률은 전국 공시 파일을 공공데이터포털에서 찾지 못함(등록금 15073386은 2022년 자료·외부 주소, 대학알리미 사이트는 이 작업 환경에서 연결 끊김) — 확인 필요.
- 대학 연혁·사진 (2026-12-19 호규상 "짧은 연혁 및 정보", "이미지를 볼 수 있는 기회를 늘려", "오른편 공간에 일정한 크기의 학교 이미지"): 연혁은 위키데이터(scripts/fetch-univ-history.ts → data/processed/univ-history.json, 218곳: 개교·이름 변화·전신·홈페이지 링크). 사진 모음은 위키미디어 공용 분류(scripts/fetch-univ-gallery.ts → data/processed/univ-gallery.json, 그림은 공용 축소본을 바로 띄우고 장마다 저작자·이용 허락). 머리 오른쪽 4:3 칸에 대표 사진·로고(없으면 본교만 모음 첫 장), 아래 「캠퍼스 사진」 칸은 눌러 크게 보기. 두 스크립트는 월간 갱신에 넣지 않았다(손으로 다시 돌림). 대학 쪽에 '비슷한 대학과 견주기'(같은 종류·재학생 규모), 목록 검색어는 학과 이름에서도 찾는다(universities/dept-names.json, ingest-universities가 만든다). 등록금·취업률은 아직 없다: data.go.kr 대학별 등록금 파일은 2022년판, 한국교육개발원 학과별 졸업 후 상황(2026. 1.)은 학교 이름 칸이 없고, 대학알리미는 이 작업 환경에서 접속이 안 된다(2026-12-20 확인).
- 학원 교습비 공개 파일 (2026-12-22): 경기(xlsx 이름공간 접두어를 못 읽어 0곳)·부산('위치' 주소 열을 몰라 0곳)을 고쳐 경기 23,385·부산 5,181곳에 교습비가 붙음 → 검색 노출 학원 49,888 → 78,206곳(사이트맵). 코드만 배포도 받은 자료(캐시)로 교습비 맞춤·학원 목록·지역 요약을 다시 만든다(refresh-all --only fees,catalog,regions). 저장소의 fee-sources.json·region-stats.json은 다음 전체 받기에서 새로 커밋된다. 아직 파일이 없는 곳: 서울(교육지원청별 파일만, 동작관악·성동광진 받아 봄)·인천·대전(15029333 받기 실패)·세종(15126452 받기 실패)·충북(15126367 받기 실패)·경남.
- 초·중·고 학교 쪽 /schools/:code (2026-12-20 호규상 "할 일 진행"): 나이스 학교기본정보(scripts/ingest-schools.ts → data/processed/schools/, 커밋 안 함)를 배포할 때마다 받는다(코드만 배포 포함, 요청 13번). 학원 상세처럼 서버 함수(functions/schools/[code].ts)가 school.html 틀에 lib/school-page.mjs로 그리고, 앱 화면도 같은 HTML을 쓴다. 주소·전화·설립일·개교기념일·홈페이지 + 그 시군구 학년별 교습소 교습비 중간값. 지역 화면에 학교급별 목록, 학교 쪽에 같은 동네 같은 학교급 링크, 이름 찾기 /schools(data/schools-index.json), 사이트맵 sitemap-schools.xml. '다가오는 학사 일정'은 나이스 학사일정(scripts/ingest-school-schedule.ts, 앞으로 100일, 방학·개학·시험·행사만)을 주 1회 받아 Actions 캐시(school-sched-주번호)에 두고, 실패해도 배포는 한다. 키가 없으면 교육청·학교급마다 5곳 표본만 받는다(로컬 미리보기). 학교 찾기와 지역 화면에 시도·학교급별 겨울방학 시작일(가장 많은 날·범위·학교 수, data/school-breaks.json)을 보인다. 학교 쪽 '점심 급식'은 나이스 급식식단정보(scripts/ingest-school-meals.ts, 받는 날부터 7일, 알레르기 번호 등 뺌)를 주 1회 받아 캐시(school-meals-주번호)에 둔다. 주마다 받는 것(학사 일정·급식)이 새로 들어가도록 매주 월요일 03:43 KST에 코드만 배포가 돈다(data-refresh.yml 두 번째 cron). 학원 쪽(서버 화면·앱 화면 같은 HTML, lib/academy-page.mjs nearSchoolsHtml)에는 같은 동의 학교를 '가까운 학교'로 잇는다(동은 lib/dong.mjs, 학원·학교 공용).
