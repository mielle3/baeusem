## 통합 허브 연동 (2026-11-29~)
이 섹션은 통합 허브 `mielle3/command-center`의 지시를 받는다. 섹션 id: `eduieum`
1. 작업 시작 때 허브 저장소를 pull(없으면 add_repo 후 clone)하고 `orders/`에서 `## @eduieum`와 `## @all` 아래 열린 지시(`- [ ]`)를 먼저 확인한다.
2. 지시를 끝내면 허브의 그 줄을 `- [x] 지시 → 결과 한 줄 (커밋 주소)`로 바꿔 커밋·푸시한다.
3. 다른 섹션에 넘길 일이 생기면 직접 그 섹션을 고치지 말고 허브 `orders/오늘.md`에 `## @상대섹션id`로 적는다.
4. 공통 규칙은 허브 `COMMON_RULES.md`. 이 파일의 섹션 규칙이 우선한다.
5. 예약 작업을 만들거나 바꾸면 허브 `SCHEDULE.md`도 같이 고친다.
6. 허브에 짧게 보고한다(허브 COMMON_RULES 12번): 일이 끝나면 그때 한 번, 그리고 매일 12:53·20:53 허브 요청 때. 세 줄(한 일 / 진행·막힘 / 호규상). 받는 곳은 허브 세션 `session_01P13BeTHcVxvt1r6Yi6L2z8`.
7. 콘텐츠 장부(허브 COMMON_RULES 13번): 글감을 정하기 전에 허브에서 `python3 scripts/ledger.py check 낱말`로 7일 안 겹침을 보고(있으면 덧붙이기), 새 쪽·글을 내면 `python3 scripts/ledger.py add eduieum "배우셈" "제목" "대상" 주소`로 장부에 넣어 허브에 커밋·푸시한다.

# 배우셈(baeusem.com) 작업 규칙

- 12/21 '이번 주 오류 수정만'은 12/22 호규상 "무료 초기화 있음. 업데이트 종일 진행."으로 풀림. 업데이트를 이어 간다.
- 호칭: 운영자는 "호규상"이라고 부른다(2026-11-29 지시).
- 일의 순서는 합리적인 순서로 정해 바로 진행한다. "무엇부터 할까요"를 묻지 않는다(호규상 11/29 "자꾸 내게 묻지 말 것. 기억해").
- 땜질하지 않고 원인부터 고친다(허브 COMMON_RULES 11번, 호규상 11/29): 원인을 세 줄 안으로 적고 원인 자리에서 고친다. 덮는 규칙·인라인 스타일·같은 처리 여러 곳 넣기 금지, 고친 뒤 같은 원인이 닿는 곳과 재발 점검까지.
- 빌드 `node preview/build-site.mjs` → `out/`. 배포 `OPERATOR_NAME='김도현' bash preview/release.sh` 후 커밋·푸시하고 실제 사이트에서 확인한다.
- 배포 전 확인: `python3 scripts/check-korean.py out`(한국어 문장 부호·날짜·AI 투, `pip install kiwipiepy beautifulsoup4`)·`python3 scripts/check-humanize.py out`(안내 글 AI 말투 게이트: risk_band low, 문장 꼴 소제목 0)·`node scripts/check-clipping.cjs`·`node scripts/check-antipatterns.cjs`(굵은 강조선·겹친 카드·대비·제목 단계·반복 틀, 12/26)·`node scripts/check-spacing.cjs`(오와 열: 쌓인 단추 줄 좌우 끝 포함)(미리보기 서버 `node scripts/preview-server.cjs $PWD/out 8800`), `npm test`, `npx tsc --noEmit -p .`.
- 글쓰기 순서(허브 지시 2027-01-02, 호규상 "글 좀 잘 쓰자. AI스러움을 제거하기 위한 모든 플러그인 등 방안을 네게 제안했잖아."): 새 안내 글·글감은 초안(사실·짜임) → `/humanize-korean` → `detect` 재진단 → 위 점검. 도구는 허브 `tools/humanize`에서 `.claude/`에 설치(허브 판이 바뀌면 README 명령을 `--force`로 다시).
- 간격은 눈금(`--s0`~`--s7`)과 관계 원칙만 쓴다(`docs/COPY_GUIDE.md` 「간격」). 눈금 밖 값은 시험이 막는다.
- 오와 열(줄·크기 맞춤)을 호규상이 가장 민감하게 본다: 나란히 놓인 것은 픽셀로 재서 맞추고, 글자 옆 그림은 글자 먹 높이에 맞춘다. 말하기 전에 먼저 맞춘다(`docs/COPY_GUIDE.md` 「오와 열」).
- 디자인·문구 규칙: `docs/COPY_GUIDE.md`(색 3가지 이내, Pretendard만, 원래 CSS 규칙을 고치고 덮어쓰기 층을 만들지 않음).
- 교습비 통계는 교습소 기준이다. 학원 금액은 NEIS 자료에 없다(시도교육청 공개 파일에는 있음, 2026-12-15 확인).
- 학원 상세 13만여 곳은 모두 열려 있고, 검색 노출은 신고 교습비가 있는 곳만 한다(2026-12-13 애드센스 거절 뒤 호규상 12/20 "추정 원인부터 고쳐", 앞 12/15 "다 노출"을 바꿈). 학교는 학사 일정·급식이 있는 곳만, '추후 서비스 예정' 쪽은 안내를 숨긴 동안 뺀다. 기준은 `lib/seo.ts` 머리 설명. 서버 함수 `functions/academies/[id].ts`가 그리고 사이트맵은 `sitemap-academies-*.xml`.
- 콘텐츠·블로그 연동: `docs/CONTENT_PLAN.md`. 운영 현황: `docs/OPS_STATUS.md`. 제휴: `docs/AFFILIATE_PLAN.md`.
- **미해결 목록**: 작업을 시작할 때 `docs/OPS_STATUS.md` 맨 위 「미해결」 표부터 보고, 문제·할 일이 생기면 그 자리에서 적고, 끝내면 '끝낸 것'으로 옮긴다. 같은 줄을 허브 Daily ops에도 보낸다(호규상 12/22 "꼭 해결할 수 있도록 시스템으로 만들어둘 것").
- 호규상에게 할 일을 적기 전에 `docs/OPS_STATUS.md`에서 이미 끝난 일인지 본다. 끝난 일은 다시 부탁하지 않는다(호규상 12/15 "잘 알면서 또 하라는 건 왜 그러는거야? 기억을 못해?").
