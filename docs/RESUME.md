# 새 세션에서 이어서 작업하기 (집·모바일·새 컨테이너)

이 컨테이너는 쓰고 나면 사라진다. 작업에 필요한 것은 모두 GitHub 저장소 `mielle3/eduieum` 에 있다.
먼저 `docs/OPS_STATUS.md`(등록·설정 현황)를 읽고, 이미 끝난 일을 운영자에게 다시 시키지 않는다.

## 1. 저장소와 자료 준비 (5분)

```bash
git clone https://github.com/mielle3/eduieum && cd eduieum   # 세션에 저장소가 없으면 먼저 add_repo(mielle3/eduieum)
npm ci
bash scripts/restore-data.sh      # data-snapshot 갈래의 큰 자료(41MB 압축)를 풀어 놓음
npm test                          # 시험 63개
```

- `restore-data.sh` 로 받은 자료는 2026-11-17 수집분이다. 안내 글(lib/guides.ts)의 숫자는 이 자료로 계산했다.
  자료를 새로 받으면 숫자가 바뀌므로, 안내 글 숫자도 함께 다시 맞춘다. 다 되면 `bash scripts/save-data.sh` 로 스냅샷을 갱신한다.
- 2026-11-20 확인: 새로 받은 저장소에서 복원한 뒤 만든 사이트가 운영 중인 결과물과 554개 화면 모두 같았다(RSS의 만든 시각만 다름).

## 2. 고치고 미리 보기

```bash
node preview/build-site.mjs                 # out/ 에 정적 사이트
node scripts/preview-server.cjs $PWD/out 8800 &   # Cloudflare Pages 와 같은 방식으로 띄움
node scripts/check-clipping.cjs             # 5개 너비(960/1100/1280/768/390) 글자 잘림 검사
```

디자인·문구 규칙: `docs/COPY_GUIDE.md` (글자 크기 8단계·굵기 4단계, 상투어 금지, 원래 CSS 규칙을 고치고 덧칠하지 않기).

## 3. 배포

```bash
OPERATOR_NAME='<사이트 소개 화면에 나오는 운영자 이름>' bash preview/release.sh
```

- 링크 미리보기 그림(`scripts/build-og.ts`, 안내 글·지역 화면별)을 자료에 맞춰 다시 만든 뒤 빌드 → 배포 전용 갈래 `site` 에 push → GitHub Actions `deploy site` 가 Cloudflare Pages(baeusem)에 올린다 (1~2분).
- 문의 메일은 기본값 contact@baeusem.com. 운영자 이름은 https://baeusem.com/about 에 나온 이름을 그대로 쓴다.
- 배포 뒤 https://baeusem.com 에서 바뀐 화면을 직접 열어 확인하고, `main` 에도 커밋·push 한다.

## 4. 작업 환경에 필요한 것

| 항목 | 어디에 |
|---|---|
| 접속 허용 주소 | 작업 환경(내아이평생교육프로그램)에 baeusem.com·baeusem.pages.dev·baeusem-news.pages.dev·open.neis.go.kr·news.google.com 등 등록됨 |
| Cloudflare·NEIS·카카오 키 | GitHub 저장소 Secrets(CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, NEIS_API_KEY, KAKAO_REST_API_KEY). 배포·월간 자료 갱신은 GitHub Actions 가 이 키로 한다. 세션 안에 키를 둘 필요 없음 |
| 자료 전체 새로 받기 | GitHub Actions `data refresh (monthly)` (매월 2일 자동, 수동 실행 가능) |

## 5. 산출물 보관 위치

- 블로그 글: `docs/blog/` (예: 2026-11-20_학년별-수학학원비.docx)
- 보도자료 초안: `docs/PRESS_RELEASE_2026-11.md`
