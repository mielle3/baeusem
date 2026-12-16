/**
 * NEIS 학원교습소정보 수집 → data/processed/academies.json
 *
 * 사용:
 *   npm run data:build-sample                     # 저장된 원문 표본으로 다시 만들기 (네트워크 없음)
 *   NEIS_API_KEY=... npm run data:ingest          # 실제 수집 (시흥시·안산시, 입시·검정 및 보습)
 *   NEIS_API_KEY=... npm run data:ingest -- --zones 시흥시,안산시,부천시
 *
 * 인증키 없이 호출하면 NEIS는 pIndex와 관계없이 첫 5행만 돌려준다(2026-11-16 확인) → 키 없는 실제 수집은 막는다.
 * 키는 open.neis.go.kr 에서 무료 발급. 서버/로컬 환경 변수로만 둔다 (저장소에 쓰지 않음).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import type { NeisRow } from '../lib/data/neis';
import { NORMALIZATION_VERSION } from '../lib/data/neis';
import { hashRows, normalizeRows, planRelease } from '../lib/data/ingest';
import type { Dataset, DatasetMeta, ZoneCoverage } from '../lib/data/types';
import { loadGeoCache } from './geo-cache';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'data/processed/academies.json');
const PREV = join(ROOT, 'data/processed/academies.prev.json');
const RUNS = join(ROOT, 'data/processed/runs.json');
const ENDPOINT = 'https://open.neis.go.kr/hub/acaInsTiInfo';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function kstNow(): string {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().replace(/\.\d{3}Z$/, '+09:00');
}

interface FetchOutcome {
  rows: NeisRow[];
  coverage: ZoneCoverage[];
  failed: boolean;
  errors: string[];
}

async function fetchLive(key: string, office: string, zones: string[], realm: string): Promise<FetchOutcome> {
  const rows: NeisRow[] = [];
  const coverage: ZoneCoverage[] = [];
  const errors: string[] = [];
  for (const zone of zones) {
    let total: number | null = null;
    let got = 0;
    for (let p = 1; p < 200; p++) {
      const u = new URL(ENDPOINT);
      u.search = new URLSearchParams({ KEY: key, Type: 'json', pIndex: String(p), pSize: '1000', ATPT_OFCDC_SC_CODE: office, ADMST_ZONE_NM: zone, REALM_SC_NM: realm }).toString();
      let body: any;
      try {
        const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        body = await res.json();
      } catch (e) {
        errors.push(`${zone} p${p}: ${(e as Error).message}`);
        return { rows, coverage, failed: true, errors };
      }
      if (!body.acaInsTiInfo) {
        const code = body?.RESULT?.CODE;
        if (code === 'INFO-200') break; // 데이터 없음
        errors.push(`${zone} p${p}: ${code ?? '알 수 없는 응답'} ${body?.RESULT?.MESSAGE ?? ''}`);
        return { rows, coverage, failed: true, errors };
      }
      total = body.acaInsTiInfo[0].head[0].list_total_count;
      const page: NeisRow[] = body.acaInsTiInfo[1].row;
      rows.push(...page);
      got += page.length;
      if (got >= (total ?? 0) || page.length === 0) break;
      await new Promise((r) => setTimeout(r, 400));
    }
    coverage.push({ zone, sourceTotal: total, included: got });
  }
  return { rows, coverage, failed: false, errors };
}

async function main() {
  const fromRaw = arg('--from-raw');
  const fetchedAtNow = kstNow();
  let rows: NeisRow[];
  let meta: DatasetMeta;
  let failed = false;
  let errors: string[] = [];

  if (fromRaw) {
    // 여러 원문 파일을 쉼표로 이어 받을 수 있다 (같은 학원은 원천 적재일이 최근인 행 유지)
    const files = fromRaw.split(',').map((f) => JSON.parse(readFileSync(join(ROOT, f.trim()), 'utf8')));
    rows = files.flatMap((f) => f.rows);
    const coverage: ZoneCoverage[] = [];
    for (const f of files) {
      const key: keyof NeisRow = f.meta.coverage_key ?? 'ADMST_ZONE_NM';
      const totals: Record<string, number | null> = f.meta.list_total_count ?? {};
      for (const zone of Object.keys(totals)) {
        const label = key === 'ADMST_ZONE_NM' ? zone : `${zone} 전체`;
        coverage.push({ zone: label, sourceTotal: totals[zone] ?? null, included: f.rows.filter((r: NeisRow) => r[key] === zone).length });
      }
    }
    meta = {
      runId: `raw-${hashRows(rows)}`,
      normalizationVersion: NORMALIZATION_VERSION,
      source: files[0].meta.source,
      sourceParams: Object.fromEntries(files.map((f, i) => [`file${i + 1}`, f.meta.params])),
      fetchedAt: files.map((f) => f.meta.fetched_at as string).sort().at(-1)!,
      sampleOnly: files.some((f) => f.meta.api_key === false),
      note: files.map((f) => f.meta.note).join(' / '),
      coverage,
    };
  } else {
    const key = process.env.NEIS_API_KEY;
    if (!key) {
      console.error('NEIS_API_KEY가 없습니다. 키 없이 호출하면 첫 5행만 반복 반환되어 실제 수집이 불가능합니다.\n' + 'open.neis.go.kr 에서 인증키를 발급받아 환경 변수로 넣거나, 저장된 표본으로 만들려면 npm run data:build-sample');
      process.exit(2);
    }
    const office = arg('--office') ?? 'J10';
    const zones = (arg('--zones') ?? '시흥시,안산시').split(',').map((s) => s.trim()).filter(Boolean);
    const realm = arg('--realm') ?? '입시.검정 및 보습';
    const out = await fetchLive(key, office, zones, realm);
    rows = out.rows;
    failed = out.failed;
    errors = out.errors;
    const hash = hashRows(rows);
    mkdirSync(join(ROOT, 'data/raw'), { recursive: true });
    const rawPath = join(ROOT, `data/raw/neis-${fetchedAtNow.slice(0, 10)}-${hash}.json`);
    writeFileSync(rawPath, JSON.stringify({ meta: { source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo)', endpoint: ENDPOINT, params: { ATPT_OFCDC_SC_CODE: office, ADMST_ZONE_NM: zones, REALM_SC_NM: realm }, fetched_at: fetchedAtNow, api_key: true, note: '인증키 수집', list_total_count: Object.fromEntries(out.coverage.map((c) => [c.zone, c.sourceTotal])) }, rows }, null, 1));
    meta = {
      runId: `live-${fetchedAtNow.slice(0, 10)}-${hash}`,
      normalizationVersion: NORMALIZATION_VERSION,
      source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo)',
      sourceParams: { ATPT_OFCDC_SC_CODE: office, ADMST_ZONE_NM: zones, REALM_SC_NM: realm },
      fetchedAt: fetchedAtNow,
      sampleOnly: false,
      note: '인증키로 조건 전체 수집',
      coverage: out.coverage,
    };
  }

  const { academies, warnings } = normalizeRows(rows, meta.fetchedAt);
  // 주소→좌표 캐시가 있으면 붙인다 (scripts/geocode.ts가 만든다)
  const geo = loadGeoCache();
  for (const a of academies) a.location = (a.address.road && geo[a.address.road]) || null;
  const prev: Dataset | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  // 표본 → 실제 수집 전환처럼 범위가 바뀐 경우는 급감 판정에서 제외
  const partialScope = !!prev && prev.meta.sampleOnly !== meta.sampleOnly;
  const plan = planRelease(prev, { meta, academies }, { fetchFailed: failed, partialScope });

  const runs = existsSync(RUNS) ? JSON.parse(readFileSync(RUNS, 'utf8')) : [];
  runs.push({ runId: meta.runId, at: fetchedAtNow, action: plan.action, reasons: plan.reasons, rows: rows.length, academies: academies.length, added: plan.added.length, updated: plan.updated.length, missing: plan.missing.length, warnings: warnings.length, errors });
  mkdirSync(join(ROOT, 'data/processed'), { recursive: true });
  writeFileSync(RUNS, JSON.stringify(runs, null, 1));

  if (plan.action === 'hold') {
    console.error(`반영 보류: ${plan.reasons.join(', ')} — 이전 정상 데이터를 유지합니다.`);
    process.exit(1);
  }
  if (existsSync(OUT)) copyFileSync(OUT, PREV); // 마지막 정상 배치로 되돌릴 수 있게
  writeFileSync(OUT, JSON.stringify(plan.dataset, null, 1));
  console.log(`반영: 학원 ${plan.dataset.academies.length}곳 (신규 ${plan.added.length}, 변경 ${plan.updated.length}, 이번 배치 누락 ${plan.missing.length}) · 경고 ${warnings.length}`);
  for (const w of warnings) console.log(' -', w);
}

main();
