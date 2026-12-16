# NEIS 학원교습소정보 필드 매핑

- 엔드포인트: `https://open.neis.go.kr/hub/acaInsTiInfo` (Type=json)
- 확인: 2026-11-16 07:44 KST 실제 응답 (원문 `data/raw/neis-sample-2026-11-16.json`, 10곳)
- 요청 조건: `ATPT_OFCDC_SC_CODE=J10`(경기도교육청), `ADMST_ZONE_NM=시흥시|안산시`, `REALM_SC_NM=입시.검정 및 보습`
- 인증키 없이 호출하면 `pIndex`와 관계없이 첫 5행만 반환됨 (pIndex 1~8 모두 같은 5행 확인)
- 페이지 크기: 인증키 사용 시 `pSize` 최대 1000 (NEIS 안내 기준, 키 받은 뒤 실측 필요)

| 원천 필드 | 표본 값 예 | 내부 필드 | 처리 |
|---|---|---|---|
| ATPT_OFCDC_SC_CODE | J10 | sourceOffice, id 앞부분 | |
| ATPT_OFCDC_SC_NM | 경기도교육청 | officeName | |
| ADMST_ZONE_NM | 시흥시 | zone | |
| ACA_INSTI_SC_NM | 교습소 | kind | |
| ACA_ASNUM | 3000085805 / 31740 | sourceId, id 뒷부분 | 자릿수가 섞여 있음 → 교육청 코드와 결합해 ID |
| ACA_NM | 3030영어교습소 | name | 과목 추정 보조 |
| ESTBL_YMD | 20260921 | establishedOn | YYYYMMDD → ISO |
| REG_YMD | 20260921 | (미사용) | |
| REG_STTUS_NM | 개원 | status | 원문 그대로 표시. 수집 누락으로 바꾸지 않음 |
| CAA_BEGIN_YMD / CAA_END_YMD | 공백 8자 / 99991231 | (미사용) | 의미 미확인(휴원 기간 추정) → 쓰지 않음 |
| TOFOR_SMTOT | 25, 0 | capacityTotal | 0은 ‘미표기’로 처리 |
| DTM_RCPTN_ABLTY_NMPR_SMTOT | 5 | (미사용) | 일시수용능력 인원 추정, 의미 확인 전 미사용 |
| REALM_SC_NM | 입시.검정 및 보습 | realm | |
| LE_ORD_NM / LE_CRSE_LIST_NM / LE_CRSE_NM | 보통교과 / 영어(초등) / 보습 | (미사용) | 대표 과정 1개만 들어 있음. 과정 목록은 교습비 원문에서 만든다 |
| PSNBY_THCC_CNTNT | `영어(초등):180000, 영어(중등):220000` | courses[].rawName, fee.amount | “이름:금액” 파싱. 공백뿐이면 과정 없음. 해석 실패 조각은 경고 |
| THCC_OTHBC_YN | Y | feeDisclosedFlag | Y인데 금액이 빈 사례 있음 (표본 4곳) |
| BRHS_ACA_YN | N, 공백 | (미사용) | |
| FA_RDNMA / FA_RDNDA / FA_RDNZC | 도로명 / “, 2층” / 우편번호 | address | 상세주소 앞 쉼표 제거 |
| FA_TELNO | 031-…, null | phone | 공개 사업장 전화 |
| LOAD_DTM | 20261108 | sourceAsOf | 원천 기준일로 표시 |

## 원천에 없는 것 (확인됨)
교습기간·교습기간 단위, 총교습시간, 기타경비(교재·재료·차량·급식·모의고사), 학년대, 좌표.

## 정규화 결과 필드 상태
- `fee.period = { value: null, unit: 'unknown' }`, `fee.totalMinutes = null`, `fee.extrasListed = false` (모든 NEIS 과정)
- `subjectStatus`: `from_course_name` / `from_academy_name` / `unknown` — 화면에 ‘추정’ 표시
- `amountStatus`: `stated` / `zero_needs_check` / `missing`
