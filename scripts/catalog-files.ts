import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildCatalog, type SourceTotals } from '../lib/data/catalog';
import type { Dataset } from '../lib/data/types';
import { academyGrades, academySubjects } from '../lib/data/query';
import { realmGroupOf } from '../lib/data/realms';
import { ZONE_UNKNOWN } from '../lib/data/catalog';
import { quantile } from '../lib/data/regions';

/** 목록·색인·시군구 조각을 dir 아래에 쓴다 (기존 조각은 지우고 새로). 크기 요약을 돌려준다 */
export function writeCatalog(ds: Dataset, dir: string, totals?: SourceTotals) {
  const { catalog, shards, index } = buildCatalog(ds, totals);
  rmSync(join(dir, 'shards'), { recursive: true, force: true });
  let bytes = 0;
  const put = (rel: string, v: unknown) => {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    const s = JSON.stringify(v);
    bytes += Buffer.byteLength(s);
    writeFileSync(p, s);
  };
  put('catalog.json', catalog);
  put('index.json', index);
  for (const [k, list] of shards) put(`shards/${k}.json`, list);
  // 연령별 안내용 수: 교육청·시군구마다 분야(r:), 학년대(g:), 학년대×과목(g:|s:) 학원 수
  rmSync(join(dir, 'mix'), { recursive: true, force: true });
  type M = Record<string, number | number[]>;
  const all: M = {};
  const byOffice = new Map<string, { all: M; zones: Record<string, M> }>();
  const inc = (m: M, k: string) => { m[k] = ((m[k] as number) ?? 0) + 1; };
  // 교습비: 학원마다 해당 과목(또는 분야) 과정 금액의 가운데 값 → 범위 [25%, 50%, 75%, 학원 수]
  const feeVals = new Map<M, Map<string, number[]>>();
  const med = (v: number[]) => { const x = [...v].sort((p, q) => p - q); return quantile(x, 0.5); };
  const addFee = (m: M, k: string, v: number) => { if (!feeVals.has(m)) feeVals.set(m, new Map()); const f = feeVals.get(m)!; (f.get(k) ?? f.set(k, []).get(k)!).push(v); };
  for (const a of ds.academies) {
    if (!byOffice.has(a.sourceOffice)) byOffice.set(a.sourceOffice, { all: {}, zones: {} });
    const o = byOffice.get(a.sourceOffice)!;
    const z = (o.zones[a.zone ?? ZONE_UNKNOWN] ??= {});
    const keys = new Set<string>([`r:${realmGroupOf(a.realm)}`]);
    const subs = academySubjects(a);
    for (const g of academyGrades(a)) { keys.add(`g:${g}`); for (const sb of subs) keys.add(`g:${g}|s:${sb}`); }
    for (const sb of subs) keys.add(`s:${sb}`);
    for (const k of keys) { inc(all, k); inc(o.all, k); inc(z, k); }
    // 교습비 범위는 교습소 기준으로 낸다(화면 표기 ‘교습소 기준’, 학원은 일부 시도 파일만 있어 섞으면 지역마다 기준이 달라짐)
    const amts = a.kind === '교습소' ? a.courses.filter((c) => c.fee.amount != null && c.fee.amount > 0) : [];
    const fk: [string, number][] = [];
    if (amts.length) fk.push([`r:${realmGroupOf(a.realm)}`, med(amts.map((c) => c.fee.amount!))]);
    for (const sb of new Set(amts.map((c) => c.subject).filter((x): x is NonNullable<typeof x> => !!x))) fk.push([`s:${sb}`, med(amts.filter((c) => c.subject === sb).map((c) => c.fee.amount!))]);
    for (const [k, v] of fk) for (const m of [all, o.all, z]) addFee(m, k, v);
  }
  for (const [m, f] of feeVals) for (const [k, v] of f) {
    if (v.length < 10) continue;
    const x = v.sort((p, q) => p - q);
    m[`f:${k}`] = [quantile(x, 0.25), quantile(x, 0.5), quantile(x, 0.75), x.length];
  }
  put('mix/all.json', all);
  for (const [office, m] of byOffice) put(`mix/${office}.json`, m);
  return { catalog, files: shards.size + 2, bytes };
}
