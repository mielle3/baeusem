import { describe, expect, it } from 'vitest';
import { audiencesOf, buildProgramCatalog, fieldOf, filterPrograms, normalizeInstitutions, normalizeLecture, regionOf, statusOf, zoneOf, type LectureRow } from '@/lib/data/lifelong';
import { FILE_SOURCES } from '@/lib/data/sources-lifelong';
import { searchLecturesIn, searchProgramsIn } from '@/lib/data/lifelong-store';
import { buildLectureCatalog, normalizeOpenLecture } from '@/lib/data/open-lectures';

// 실제 원천 행 (공공데이터포털 15013110 미리보기, 2026-11-17 확인)
const ROW: LectureRow = {
  REFERENCE_DATE: '2017-05-16', EDC_PLACE: '마산도서관 1강좌실', OADT_CT_LCTRE_YN: 'N', EDC_END_DAY: '2017-08-26', INSTRCTR_NM: '박봉옥',
  LCTRE_CO: '실험을 통한 생활과학  원리 이해', EDC_TRGET_TYPE: '초4-6', LCTRE_COST: '0', EDC_MTH_TYPE: '오프라인', PSNCPA: '20', PNT_BANK_ACKEST_YN: 'N',
  EDC_RDNMADR: '경상남도 창원시 마산합포구 용마산길 12 (산호동)', INSTT_NM: '경상남도교육청 마산도서관', OPER_DAY: '토요일', EDC_START_DAY: '2017-08-05',
  RCEPT_START_DATE: '2017-07-18', OPER_PHONE_NUMBER: '055-240-4541', EDC_START_TIME: '11:30', RCEPT_MTH_TYPE: '인터넷', LRN_ACNUT_ACKEST_YN: 'N',
  RCEPT_END_DATE: '2017-07-25', SLCTN_MTH_TYPE: '선착순', EDC_COLSE_TIME: '13:00', INSTT_CODE: '9010288', LCTRE_NM: '신나는 과학(B)', HOMEPAGE_URL: 'http://mslib.gne.go.kr/', OPER_INSTITUTION_NM: '마산도서관',
};
const TODAY = '2026-11-17';

describe('평생학습 강좌 정리', () => {
  it('실제 행: 지역·대상·무료·끝남', () => {
    const p = normalizeLecture(ROW, 0, `${TODAY}T10:00:00+09:00`, TODAY)!;
    expect(p.region).toBe('경남');
    expect(p.zone).toBe('창원시');
    expect(p.audiences).toEqual(['elementary']);
    expect(p.fee).toBe(0);
    expect(p.status).toBe('ended');
    expect(p.time).toBe('11:30~13:00');
    expect(p.field).toBe('liberal'); // ‘과학’
  });

  it('대상: 원천의 + 묶음을 나누고, 강좌명의 어르신은 추정으로 따로 표시', () => {
    expect(audiencesOf('청년/직장인+성인+어르신', '').audiences.sort()).toEqual(['adult', 'senior', 'young_adult']);
    const t = audiencesOf('성인', '실버 노래교실');
    expect(t.audiences).toContain('senior');
    expect(t.fromTitle).toEqual(['senior']);
    expect(audiencesOf('미추홀구 주민', '').audiences).toEqual(['everyone']);
    expect(audiencesOf('', '').audiences).toEqual([]);
  });

  it('분야: 문해를 먼저, 못 정하면 분류 안 됨', () => {
    expect(fieldOf('어르신 한글교실', null)).toBe('literacy');
    expect(fieldOf('바리스타 자격증 과정', null)).toBe('vocational');
    expect(fieldOf('스마트폰 활용 교실', null)).toBe('liberal');
    expect(fieldOf('통기타 초급', null)).toBe('arts');
    expect(fieldOf('기타 안내', null)).toBe('unknown'); // ‘기타’만으로는 악기로 보지 않음
    expect(fieldOf('가나다', null)).toBe('unknown');
  });

  it('상태: 접수 기간 안이면 접수 중, 지나면 끝남, 앞이면 시작 전', () => {
    const r = (s: string | null, e: string | null, rs: string | null = null, re: string | null = null) => statusOf({ start: s, end: e, receipt: { start: rs, end: re } }, TODAY);
    expect(r('2026-12-01', '2026-12-31', '2026-11-10', '2026-11-20')).toBe('recruiting');
    expect(r('2026-12-01', '2026-12-31')).toBe('upcoming');
    expect(r('2026-11-01', '2026-11-30')).toBe('ongoing');
    expect(r('2026-10-01', '2026-10-30')).toBe('ended');
    expect(r(null, null)).toBe('unknown');
  });

  it('지역: 별칭을 짧은 이름으로, 못 읽으면 온라인·주소 없음', () => {
    expect(regionOf('경기 수원시 ...')).toBe('경기');
    expect(regionOf('강원도 춘천시')).toBe('강원');
    expect(regionOf('전라북도 전주시')).toBe('전북');
    expect(regionOf('전남광주통합특별시 북구')).toBe('전남광주');
    expect(regionOf('줌(Zoom)')).toBe('온라인·주소 없음');
    expect(zoneOf('서울특별시 강남구 테헤란로')).toBe('강남구');
    expect(zoneOf('세종특별자치시 한누리대로')).toBeNull();
  });

  it('목록·검색: 지역 없이 끝난 강좌까지는 지역을 먼저 고르게, 기본은 지금 들을 수 있는 것만', async () => {
    const now = { ...ROW, EDC_START_DAY: '2026-11-01', EDC_END_DAY: '2026-12-20', LCTRE_NM: '어르신 스마트폰 교실', EDC_TRGET_TYPE: '어르신' };
    const programs = [normalizeLecture(ROW, 0, TODAY, TODAY)!, normalizeLecture(now, 1, TODAY, TODAY)!];
    const { catalog, shards } = buildProgramCatalog(programs, { fetchedAt: `${TODAY}T10:00:00+09:00`, sourceTotal: 2, source: 't', page: 'p' });
    expect(catalog.figures.current).toBe(1);
    expect(catalog.figures.byAudienceCurrent.senior).toBe(1);
    const src = { catalog, loadShard: async (k: string) => shards.get(k) ?? [], loadInstitutions: async () => null, lectures: null, loadLectureShard: async () => [] };
    expect((await searchProgramsIn(src, {})).total).toBe(1);
    expect((await searchProgramsIn(src, { past: true })).needRegion).toBe(true);
    expect((await searchProgramsIn(src, { region: '경남', past: true })).total).toBe(2);
    expect(filterPrograms(programs, { audience: 'senior', past: true }).map((p) => p.title)).toEqual(['어르신 스마트폰 교실']);
  });
});

describe('평생교육 기관 정리', () => {
  it('인천 노인여가복지시설: 경로당은 빼고, 시도·군구를 주소 앞에 붙인다', () => {
    const src = FILE_SOURCES.find((s) => s.pk === '15064875')!;
    const file = {
      meta: { pk: '15064875', title: '인천광역시_노인여가복지시설 현황_20260316', page: '', portalUpdated: '2026-03-20', fetched_at: '' },
      header: ['연번', '군구명', '시설명', '개소일', '주소', '연락처', '비고'],
      rows: [
        ['1', '시', '인천광역시노인복지관', '1982-05-30', '능해길 21', '032-883-3751', '노인복지관'],
        ['2', '강화군', '강화군노인복지관', '2002-03-27', '강화읍 중앙로 17-16 ', '032-933-1988', '노인복지관'],
        ['3', '남동구', '○○경로당', '', '구월로 1', '', '경로당'],
        ['4', '남동구', '○○노인대학', '', '구월로 2', '', '노인대학'],
      ],
    };
    const list = normalizeInstitutions(src, file);
    expect(list.map((x) => x.kind)).toEqual(['senior_center', 'senior_center', 'senior_college']);
    expect(list[0]!.address).toBe('인천광역시 능해길 21');
    expect(list[1]!.address).toBe('인천광역시 강화군 강화읍 중앙로 17-16');
    expect(list.every((x) => x.region === '인천')).toBe(true);
    expect(list[0]!.source.asOf).toBe('2026-03-16');
  });

  it('한국교육개발원 목록: 기관유형대분류로 종류를 정하고 시도 열을 쓴다', () => {
    const src = FILE_SOURCES.find((s) => s.pk === '15050130')!;
    const file = {
      meta: { pk: '15050130', title: '한국교육개발원_평생교육기관리스트_20241231', page: '', portalUpdated: '', fetched_at: '' },
      header: ['조사연도', '시도', '지역', '기관명', '기관유형대분류', '우편번호', '기관주소1', '기관주소2', '기관대표 전화번호'],
      rows: [['2025', '서울', '동대문구', '한국사이버평생교육원', '원격형태', '025-82', '서울특별시 동대문구 왕산로 14', '10층', '02-1544-9007'], ['2025', '서울', '종로구', '모르는유형', '새유형', '', '', '', '']],
    };
    const list = normalizeInstitutions(src, file);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: 'online', region: '서울', zone: '동대문구', address: '서울특별시 동대문구 왕산로 14 10층' });
  });
});

describe('대학 공개강의(KOCW)', () => {
  // 실제 행 (15107732, 2026-11-17 받음)
  const row = { EDU_LCLSF_NM: '사회계열', EDU_MCLSF_NM: '경영ㆍ경제', RLS_LCTRE_NM: '금융과 행동경제학', RLS_LCTRE_EXPLN: '인간의 다양한 인지 편향', PVSN_UNIV_NM: '동덕여자대학교', PROSFR_NM: '이찬희', LCTRE_SMR: '2025년 2학기', REG_YMD: '2026-02-26', LCTRE_URL_ADDR: 'http://www.kocw.net/home/cview.do?cid=1540639', CRTR_YMD: '2026-03-06' };
  it('정리와 분야별 검색', async () => {
    const a = normalizeOpenLecture(row, 0)!;
    expect(a).toMatchObject({ title: '금융과 행동경제학', university: '동덕여자대학교', professor: '이찬희', category: '사회계열', subcategory: '경영ㆍ경제' });
    const b = normalizeOpenLecture({ ...row, RLS_LCTRE_NM: '미적분학', EDU_LCLSF_NM: '자연계열', EDU_MCLSF_NM: '수학' }, 1)!;
    expect(normalizeOpenLecture({ ...row, RLS_LCTRE_NM: '' }, 2)).toBeNull();
    const { catalog, shards } = buildLectureCatalog([a, b], { fetchedAt: '2026-11-17T10:00:00+09:00', sourceTotal: 2, page: 'p' });
    expect(catalog.universities).toBe(1);
    const src = { catalog: null, loadShard: async () => [], loadInstitutions: async () => null, lectures: catalog, loadLectureShard: async (k: string) => shards.get(k) ?? [] };
    expect((await searchLecturesIn(src, {})).needCategory).toBe(true);
    expect((await searchLecturesIn(src, { category: '자연계열' })).results.map((x) => x.title)).toEqual(['미적분학']);
    expect((await searchLecturesIn(src, { q: '행동경제' })).total).toBe(1);
  });
});
