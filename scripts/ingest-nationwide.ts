/**
 * NEIS 학원교습소정보 전국 수집 (17개 시도교육청, 지역 조건 없이 교육청 단위 전체).
 *
 * 사용:
 *   NEIS_API_KEY=... npm run data:ingest-nationwide
 *   NEIS_API_KEY=... npm run data:ingest-nationwide -- --offices B10,J10      # 일부 교육청만
 *   NEIS_API_KEY=... npm run data:ingest-nationwide -- --all-realms           # 분야 조건 없이 (기본: 입시.검정 및 보습)
 *   NEIS_API_KEY=... npm run data:ingest-nationwide -- --refresh              # 같은 날짜에 받은 교육청도 다시 받기
 *   npm run data:summarize-nationwide -- --date 2026-11-16                    # 저장된 원문으로 요약만 다시 (네트워크 없음)
 *
 * 결과
 *   data/raw/nationwide/<날짜>/<교육청코드>.json   원문 (교육청별로 저장 → 중간에 끊겨도 이어서 받음). 용량이 커서 git 제외
 *   data/processed/nationwide/academies-<날짜>.json 정규화 전체. git 제외
 *   data/processed/nationwide-summary-<날짜>.json    교육청별 원천 건수·수집 건수·금액 공개율 요약 (작아서 커밋)
 *
 *   data/processed/catalog-nationwide/              화면이 읽는 목록·색인·시군구 조각 (git 제외). 있으면 앱이 표본 대신 이것을 읽는다
 *
 * 표본 data/processed/academies.json 은 건드리지 않는다 (조각을 지우면 표본으로 돌아감).
 *
 * 키는 환경 변수로만 받고 원문·로그·오류 메시지에 쓰지 않는다.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { NeisRow } from '../lib/data/neis';
import { NORMALIZATION_VERSION } from '../lib/data/neis';
import { normalizeRows } from '../lib/data/ingest';
import { OFFICES } from '../lib/data/offices';
import { loadGeoCache } from './geo-cache';
import { writeCatalog } from './catalog-files';

const ROOT = join(__dirname, '..');
const ENDPOINT = 'https://open.neis.go.kr/hub/acaInsTiInfo';
const PAGE_SIZE = 1000;

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(n);
const arg = (n: string) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : undefined;
};

function kstNow(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface OfficeRaw {
  meta: {
    source: string;
    endpoint: string;
    params: Record<string, string>;
    office: string;
    fetched_at: string;
    finished_at: string;
    api_key: true;
    list_total_count: number | null;
    pages: number;
    complete: boolean;
  };
  rows: NeisRow[];
}

class StopError extends Error {}

async function fetchPage(key: string, params: Record<string, string>, page: number): Promise<any> {
  const u = new URL(ENDPOINT);
  u.search = new URLSearchParams({ KEY: key, Type: 'json', pIndex: String(page), pSize: String(PAGE_SIZE), ...params }).toString();
  let last = '';
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const code: string | undefined = body?.RESULT?.CODE ?? body?.acaInsTiInfo?.[0]?.head?.[1]?.RESULT?.CODE;
      // 인증키 오류·호출 한도 초과는 재시도해도 소용없다 → 즉시 중단 (받은 교육청은 저장되어 있음)
      if (code && /^(ERROR-290|ERROR-337|INFO-300)$/.test(code)) throw new StopError(`${code} ${body?.RESULT?.MESSAGE ?? ''}`.trim());
      return body;
    } catch (e) {
      if (e instanceof StopError) throw e;
      last = (e as Error).message; // URL(키 포함)은 메시지에 넣지 않는다
      await sleep(1500 * attempt);
    }
  }
  throw new Error(`p${page} 4회 실패: ${last}`);
}

async function fetchOffice(key: string, office: string, realm: string | null): Promise<OfficeRaw> {
  const params: Record<string, string> = { ATPT_OFCDC_SC_CODE: office };
  if (realm) params.REALM_SC_NM = realm;
  const startedAt = kstNow();
  const rows: NeisRow[] = [];
  let total: number | null = null;
  let page = 0;
  for (page = 1; page <= 500; page++) {
    const body = await fetchPage(key, params, page);
    if (!body.acaInsTiInfo) {
      const code = body?.RESULT?.CODE;
      if (code === 'INFO-200') break; // 더 이상 데이터 없음
      throw new Error(`p${page}: ${code ?? '알 수 없는 응답'} ${body?.RESULT?.MESSAGE ?? ''}`);
    }
    total = body.acaInsTiInfo[0].head[0].list_total_count;
    const got: NeisRow[] = body.acaInsTiInfo[1]?.row ?? [];
    rows.push(...got);
    process.stdout.write(`\r  ${office} ${rows.length.toLocaleString()} / ${(total ?? 0).toLocaleString()}   `);
    if (rows.length >= (total ?? 0) || got.length === 0) break;
    await sleep(300);
  }
  process.stdout.write('\n');
  return {
    meta: {
      source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo)',
      endpoint: ENDPOINT,
      params,
      office,
      fetched_at: startedAt,
      finished_at: kstNow(),
      api_key: true,
      list_total_count: total,
      pages: page,
      complete: total != null && rows.length >= total,
    },
    rows,
  };
}

function summarize(date: string, rawDir: string, realm: string | null) {
  const offices = OFFICES.filter((o) => existsSync(join(rawDir, `${o.code}.json`)));
  const perOffice: any[] = [];
  const allRows: NeisRow[] = [];
  let latestFetch = '';
  for (const o of offices) {
    const raw: OfficeRaw = JSON.parse(readFileSync(join(rawDir, `${o.code}.json`), 'utf8'));
    allRows.push(...raw.rows);
    if (raw.meta.finished_at > latestFetch) latestFetch = raw.meta.finished_at;
    const { academies } = normalizeRows(raw.rows, raw.meta.fetched_at);
    const courses = academies.flatMap((a) => a.courses);
    const withAmount = courses.filter((c) => c.fee.amountStatus === 'stated').length;
    const acaWithAmount = academies.filter((a) => a.courses.some((c) => c.fee.amountStatus === 'stated')).length;
    const statusCount: Record<string, number> = {};
    for (const a of academies) statusCount[a.status ?? '미표기'] = (statusCount[a.status ?? '미표기'] ?? 0) + 1;
    perOffice.push({
      office: o.code,
      name: o.short,
      sourceTotal: raw.meta.list_total_count,
      rows: raw.rows.length,
      academies: academies.length,
      complete: raw.meta.complete,
      courses: courses.length,
      coursesWithAmount: withAmount,
      academiesWithAmount: acaWithAmount,
      status: statusCount,
      fetchedAt: raw.meta.fetched_at,
    });
  }
  const { academies, warnings } = normalizeRows(allRows, latestFetch || kstNow());
  // 주소→좌표 캐시가 있으면 붙인다 (없는 곳은 지도·반경 검색에서 빠지고 그 수를 화면에 표시)
  const geo = loadGeoCache();
  for (const a of academies) a.location = (a.address.road && geo[a.address.road]) || null;
  const sum = (k: string) => perOffice.reduce((s, p) => s + (p[k] ?? 0), 0);
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : null);
  const summary = {
    date,
    generatedAt: kstNow(),
    source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo), 인증키 수집',
    realm: realm ?? '전체 분야',
    normalizationVersion: NORMALIZATION_VERSION,
    officesCollected: perOffice.length,
    officesMissing: OFFICES.filter((o) => !offices.includes(o)).map((o) => o.code),
    totals: {
      sourceTotal: sum('sourceTotal'),
      rows: sum('rows'),
      academies: academies.length,
      courses: sum('courses'),
      coursesWithAmount: sum('coursesWithAmount'),
      academiesWithAmount: sum('academiesWithAmount'),
      courseAmountRatePct: pct(sum('coursesWithAmount'), sum('courses')),
      academyAmountRatePct: pct(sum('academiesWithAmount'), academies.length),
      parseWarnings: warnings.length,
    },
    notes: [
      'sourceTotal = 각 교육청 응답의 list_total_count (원천 보고 건수).',
      'rows = 실제 받은 행 수, academies = 교육청코드-지정번호로 중복 제거한 학원 수 (한 학원이 과정별 여러 행).',
      '금액 공개율 = 교습비 원문에서 금액을 읽어 낸 과정 비율. 기간 단위·총교습시간은 원천에 없어 비교 가능성은 별도.',
    ],
    perOffice,
  };
  mkdirSync(join(ROOT, 'data/processed/nationwide'), { recursive: true });
  const meta = {
    runId: `nationwide-${date}`,
    normalizationVersion: NORMALIZATION_VERSION,
    source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo)',
    sourceParams: { offices: perOffice.map((p) => p.office), REALM_SC_NM: realm ?? '전체' },
    fetchedAt: latestFetch,
    sampleOnly: false,
    note: `인증키로 시도교육청 단위 전체 수집 (${perOffice.length}/17 교육청)`,
    coverage: perOffice.map((p) => ({ zone: `${p.office} 전체`, sourceTotal: p.sourceTotal, included: p.academies })),
  };
  const dataset = { meta, academies };
  writeFileSync(join(ROOT, `data/processed/nationwide/academies-${date}.json`), JSON.stringify(dataset));
  // 화면이 읽는 시군구 조각 (data/processed/catalog-nationwide/)
  const cat = writeCatalog(dataset, join(ROOT, 'data/processed/catalog-nationwide'), {
    total: perOffice.reduce((s, p) => s + (p.sourceTotal ?? 0), 0),
    byOffice: Object.fromEntries(perOffice.map((p) => [p.office, p.sourceTotal])),
  });
  console.log(`화면용 조각: ${cat.files - 2}개 · ${(cat.bytes / 1048576).toFixed(1)}MB`);
  writeFileSync(join(ROOT, `data/processed/nationwide-summary-${date}.json`), JSON.stringify(summary, null, 1));
  return summary;
}

async function main() {
  const realm = flag('--all-realms') ? null : (arg('--realm') ?? '입시.검정 및 보습');
  const onlySummary = flag('--summarize-only');
  const date = arg('--date') ?? kstNow().slice(0, 10);
  const name = date + (realm ? '' : '-all-realms');
  const rawDir = join(ROOT, 'data/raw/nationwide', name);

  if (!onlySummary) {
    // 받는 동안은 data/raw/nationwide 밖(nationwide-partial)에 둔다. 17곳을 다 받아야 날짜 폴더로 옮기고 요약을 만든다.
    // 전에는 실패해도 빈 날짜 폴더와 학원 0곳 요약을 만들어, '마지막 것만 남기기'가 멀쩡한 지난 자료를 지우고 빈 자료가 캐시에 올라갔다(2027-01-02 나이스 중단)
    const workDir = join(ROOT, 'data/raw/nationwide-partial', name);
    mkdirSync(workDir, { recursive: true });
    const key = process.env.NEIS_API_KEY;
    if (!key) {
      console.error('NEIS_API_KEY가 없습니다. open.neis.go.kr 인증키를 환경 변수로 넣어 주세요.');
      process.exit(2);
    }
    const wanted = (arg('--offices') ?? OFFICES.map((o) => o.code).join(',')).split(',').map((s) => s.trim()).filter(Boolean);
    const failures: string[] = [];
    for (const code of wanted) {
      const out = join(workDir, `${code}.json`);
      if (!flag('--refresh') && existsSync(out) && JSON.parse(readFileSync(out, 'utf8')).meta.complete) {
        console.log(`  ${code} 이미 받음 (건너뜀)`);
        continue;
      }
      try {
        const raw = await fetchOffice(key, code, realm);
        writeFileSync(out, JSON.stringify(raw));
        console.log(`  ${code} 저장: ${raw.rows.length.toLocaleString()}행 / 원천 ${raw.meta.list_total_count?.toLocaleString()}${raw.meta.complete ? '' : ' (불완전)'}`);
      } catch (e) {
        failures.push(`${code}: ${(e as Error).message}`);
        console.error(`\n  ${code} 실패: ${(e as Error).message}`);
        if (e instanceof StopError) break;
      }
    }
    if (failures.length) {
      console.error(`실패 ${failures.length}건 — 다시 실행하면 받은 교육청은 건너뛰고 이어서 받습니다. 지난 자료는 그대로 둡니다.\n` + failures.join('\n'));
      process.exit(1);
    }
    mkdirSync(rawDir, { recursive: true });
    for (const f of readdirSync(workDir)) renameSync(join(workDir, f), join(rawDir, f));
    rmSync(workDir, { recursive: true, force: true });
  }

  const s = summarize(date, rawDir, realm);
  const t = s.totals;
  console.log(`\n요약 (${s.officesCollected}/17 교육청): 원천 ${t.sourceTotal.toLocaleString()}행 · 수집 ${t.rows.toLocaleString()}행 · 학원 ${t.academies.toLocaleString()}곳`);
  console.log(`과정 ${t.courses.toLocaleString()}개 중 금액 확인 ${t.coursesWithAmount.toLocaleString()}개 (${t.courseAmountRatePct}%) · 금액 있는 학원 ${t.academyAmountRatePct}%`);
  if (s.officesMissing.length) console.log(`미수집 교육청: ${s.officesMissing.join(', ')}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
