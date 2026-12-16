/**
 * 전국평생학습강좌표준데이터 (공공데이터포털 표준데이터 15013110) 수집.
 * 인증키 없이 포털 화면의 '파일 다운로드'가 쓰는 공개 주소로 1만 건씩 받는다 (2026-11-17 확인).
 *
 *   npm run data:ingest-lifelong
 *   npm run data:ingest-lifelong -- --from-raw data/raw/lifelong/2026-11-17.json   # 받은 원문으로 다시 만들기
 *
 * 결과
 *   data/raw/lifelong/<날짜>.json                  원문 (git 제외, 수십 MB)
 *   data/processed/lifelong/programs.json         정규화 강좌 (git 제외 — 화면은 아래 조각을 읽음)
 *   data/processed/lifelong-summary-<날짜>.json    대상·분류·시도별 건수 요약 (커밋)
 *   data/processed/lifelong/catalog/               화면용 목록·시도별 조각 (git 제외)
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildProgramCatalog, normalizeLecture, type LectureRow } from '../lib/data/lifelong';

const ROOT = join(__dirname, '..');
const PK = '15013110';
const BASE = 'https://www.data.go.kr';
const PER_PAGE = 10000;

const argv = process.argv.slice(2);
const arg = (n: string) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string): Promise<any> {
  let last = '';
  for (let i = 1; i <= 5; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      last = (e as Error).message;
      await sleep(2000 * i);
    }
  }
  throw new Error(`실패: ${last}`);
}

async function fetchAll() {
  const head = await getJson(`${BASE}/download/columList.json?pk=${PK}&ext=JSON`);
  const cols: string[] = head.tableVO.colNmList;
  const total: number = head.totalCount;
  const svc: string = head.tableVO.svcTableNm;
  const rows: LectureRow[] = [];
  const pages = Math.ceil(total / PER_PAGE);
  for (let p = 1; p <= pages; p++) {
    const q = new URLSearchParams({ publicDataPk: PK, totalCount: String(total), svcTableNm: svc, perPage: String(PER_PAGE), page: String(p) });
    for (const c of cols) q.append('colNmList', c);
    const got: LectureRow[] = await getJson(`${BASE}/download/standard.json?${q}`);
    rows.push(...got);
    console.log(`  ${p}/${pages}쪽 · ${rows.length.toLocaleString()} / ${total.toLocaleString()}`);
    await sleep(800);
  }
  return {
    meta: {
      source: '공공데이터포털 전국평생학습강좌표준데이터 (교육부 소관, 지방자치단체·교육청 제공)',
      page: `${BASE}/data/${PK}/standard.do`,
      fetched_at: kstNow(),
      list_total_count: total,
      columns: head.columList.map((c: any) => [c.columCode, c.columNm]),
      complete: rows.length >= total,
    },
    rows,
  };
}

function put(rel: string, v: unknown, pretty = false) {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(v, null, pretty ? 1 : 0));
}

async function main() {
  const fromRaw = arg('--from-raw');
  const raw = fromRaw ? JSON.parse(readFileSync(join(ROOT, fromRaw), 'utf8')) : await fetchAll();
  const date = (raw.meta.fetched_at as string).slice(0, 10);
  if (!fromRaw) put(`data/raw/lifelong/${date}.json`, raw);

  const today = date;
  const programs = raw.rows.map((r: LectureRow, i: number) => normalizeLecture(r, i, raw.meta.fetched_at, today)).filter(Boolean);
  const { catalog, shards } = buildProgramCatalog(programs, { fetchedAt: raw.meta.fetched_at, sourceTotal: raw.meta.list_total_count, source: raw.meta.source, page: raw.meta.page });
  put('data/processed/lifelong/programs.json', { meta: catalog.meta, programs });
  const dir = 'data/processed/lifelong/catalog';
  if (existsSync(join(ROOT, dir))) rmSync(join(ROOT, dir), { recursive: true });
  put(`${dir}/catalog.json`, catalog);
  for (const [k, list] of shards) put(`${dir}/shards/${k}.json`, list);
  put(`data/processed/lifelong-summary-${date}.json`, { date, ...catalog.meta, figures: catalog.figures, regions: catalog.regions.map((r) => ({ region: r.region, count: r.count, current: r.current })) }, true);

  const f = catalog.figures;
  console.log(`\n원천 ${raw.meta.list_total_count.toLocaleString()}건 · 받은 행 ${raw.rows.length.toLocaleString()} · 강좌 ${f.total.toLocaleString()}개 (모집·진행 중이거나 예정 ${f.current.toLocaleString()}개)`);
  console.log('대상별:', Object.entries(f.byAudience).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('분야별:', Object.entries(f.byField).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log(`무료 ${f.free.toLocaleString()} · 기준일자 범위 ${f.referenceRange.join(' ~ ')}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
