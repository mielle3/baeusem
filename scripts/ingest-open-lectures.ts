/**
 * 전국대학공개강의서비스정보(KOCW) 표준데이터 (공공데이터포털 15107732) — 대학 강의를 누구나 무료로 보는 온라인 공개강의.
 *   npm run data:ingest-open-lectures
 * 결과: data/raw/open-lectures/<날짜>.json (git 제외), data/processed/open-lectures/ (분야별 조각, git 제외),
 *       data/processed/open-lectures-summary.json (커밋)
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildLectureCatalog, normalizeOpenLecture } from '../lib/data/open-lectures';

const ROOT = join(__dirname, '..');
const PK = '15107732';
const BASE = 'https://www.data.go.kr';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');

async function json(url: string) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= 5) throw e;
      await sleep(2000 * i);
    }
  }
}

function put(rel: string, v: unknown, pretty = false) {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(v, null, pretty ? 1 : 0));
}

async function main() {
  const fromRaw = process.argv.includes('--from-raw') ? process.argv[process.argv.indexOf('--from-raw') + 1] : null;
  if (fromRaw) {
    const raw = JSON.parse(readFileSync(join(ROOT, fromRaw!), 'utf8'));
    return build(raw.rows, raw.meta.fetched_at, raw.meta.total);
  }
  const head = await json(`${BASE}/download/columList.json?pk=${PK}&ext=JSON`);
  const total: number = head.totalCount;
  const rows: Record<string, string>[] = [];
  for (let p = 1; p <= Math.ceil(total / 10000); p++) {
    const q = new URLSearchParams({ publicDataPk: PK, totalCount: String(total), svcTableNm: head.tableVO.svcTableNm, perPage: '10000', page: String(p) });
    for (const c of head.tableVO.colNmList as string[]) q.append('colNmList', c);
    rows.push(...(await json(`${BASE}/download/standard.json?${q}`)));
    console.log(`  ${rows.length.toLocaleString()} / ${total.toLocaleString()}`);
    await sleep(800);
  }
  const fetchedAt = kstNow();
  put(`data/raw/open-lectures/${fetchedAt.slice(0, 10)}.json`, { meta: { pk: PK, fetched_at: fetchedAt, total, columns: head.columList }, rows });
  build(rows, fetchedAt, total);
}

function build(rows: Record<string, string>[], fetchedAt: string, total: number) {
  const lectures = rows.map((r, i) => normalizeOpenLecture(r, i)).filter((x): x is NonNullable<typeof x> => !!x);
  const { catalog, shards } = buildLectureCatalog(lectures, { fetchedAt, sourceTotal: total, page: `${BASE}/data/${PK}/standard.do` });
  rmSync(join(ROOT, 'data/processed/open-lectures'), { recursive: true, force: true });
  put('data/processed/open-lectures/catalog.json', catalog);
  for (const [k, v] of shards) put(`data/processed/open-lectures/shards/${k}.json`, v);
  put('data/processed/open-lectures-summary.json', catalog, true);
  console.log(`강의 ${lectures.length.toLocaleString()}개 · 대학 ${catalog.universities}곳 · 분야 ${catalog.categories.map((c) => `${c.name} ${c.count}`).join(', ')}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
