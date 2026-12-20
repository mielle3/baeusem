/**
 * 대학 정보 (교육부 대학알리미 공시 파일, 공공데이터포털).
 *   npx tsx scripts/ingest-universities.ts            # 포털에서 받아서 만들기
 *   npx tsx scripts/ingest-universities.ts --raw <폴더>  # 이미 받은 CSV(<pk>.csv)로 만들기
 * 결과:
 *   data/processed/universities/index.json   대학별 요약 (최근 공시 기준) + 신입생 충원율·경쟁률 연도별 추이
 *   data/processed/universities/<학교코드>.json  학과별 (최근 공시)
 * 계산 (대학알리미 정의를 따름, 학과 행을 더해서 다시 계산):
 *   정원내 신입생 충원율 = 정원내 입학자 ÷ 정원내 모집인원 × 100
 *   경쟁률 = 정원내 지원자 ÷ 정원내 모집인원
 *   중도탈락 학생 비율 = 중도탈락 학생 ÷ 재적 학생 × 100
 * 4년제(대학) 공시만 있음. 전문대학은 이 파일에 없다.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './fetch-lifelong-files';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'data/processed/universities');
const BASE = 'https://www.data.go.kr';
const arg = (n: string) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export const UNIV_SOURCES = {
  admission: { pk: '15163924', label: '신입생 충원 현황 (대학·학과별)' },
  enrolled: { pk: '15164558', label: '재적 학생 현황 (대학·학과별)' },
  dropout: { pk: '15164570', label: '중도탈락 학생 현황 (대학·학과별)' },
} as const;

type Table = { header: string[]; rows: string[][]; meta: { pk: string; title: string; page: string; portalUpdated: string; fetchedAt: string } };

async function download(pk: string): Promise<Table> {
  const page = await (await fetch(`${BASE}/data/${pk}/fileData.do`, { signal: AbortSignal.timeout(60000) })).text();
  const title = strip(page.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/\s*\|\s*공공데이터포털$/, '');
  const updated = strip(page.slice(page.indexOf('수정일'), page.indexOf('수정일') + 200)).replace('수정일', '').trim().split(' ')[0] ?? '';
  const uddi = page.match(/uddi:[0-9a-f-]+/)?.[0];
  if (!uddi) throw new Error(`${pk}: 다운로드 정보를 찾지 못함`);
  const body = new URLSearchParams({ publicDataDetailPk: uddi, publicDataPk: pk, atchFileId: '', fileDetailSn: '1', publicDataTyCode: 'PR0051' });
  const info = await (await fetch(`${BASE}/tcs/dss/selectFileDataDownload.do`, { method: 'POST', body })).json();
  if (!info.atchFileId) throw new Error(`${pk}: 다운로드 준비 실패`);
  const lim = await (await fetch(`${BASE}/cmm/cmm/check-limit.json`, { method: 'POST', body: new URLSearchParams({ atchFileId: info.atchFileId, fileDetailSn: String(info.fileDetailSn) }) })).json().catch(() => ({}));
  if (lim.needCaptcha) throw new Error('포털이 보안문자를 요구함 — 잠시 뒤 다시 실행');
  const buf = new Uint8Array(await (await fetch(`${BASE}/cmm/cmm/fileDownload.do?atchFileId=${info.atchFileId}&fileDetailSn=${info.fileDetailSn}`, { signal: AbortSignal.timeout(300000) })).arrayBuffer());
  const text = new TextDecoder('utf-8').decode(buf[0] === 0xef ? buf.subarray(3) : buf);
  const [header, ...rows] = parseCsv(text);
  return { header: header!.map((h) => h.trim()), rows, meta: { pk, title, page: `${BASE}/data/${pk}/fileData.do`, portalUpdated: updated, fetchedAt: kstNow() } };
}

function fromFile(dir: string, pk: string): Table {
  const raw = readFileSync(join(dir, existsSync(join(dir, `${pk}.csv`)) ? `${pk}.csv` : `${pk}.bin`), 'utf8').replace(/^﻿/, '');
  const [header, ...rows] = parseCsv(raw);
  return { header: header!.map((h) => h.trim()), rows, meta: { pk, title: '', page: `${BASE}/data/${pk}/fileData.do`, portalUpdated: '', fetchedAt: kstNow() } };
}

const num = (v: string | undefined) => {
  const n = Number(String(v ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : 0;
};
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
const ratio = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 10) / 10 : null);
const code = (v: string) => String(Number(v));

import type { UnivDept, UnivSummary } from '../lib/data/universities';

async function main() {
  const rawDir = arg('--raw');
  const t: Record<keyof typeof UNIV_SOURCES, Table> = {} as never;
  for (const [k, s] of Object.entries(UNIV_SOURCES) as [keyof typeof UNIV_SOURCES, { pk: string }][]) {
    t[k] = rawDir ? fromFile(rawDir, s.pk) : await download(s.pk);
    console.log(`${k}: ${t[k].rows.length.toLocaleString()}행`);
  }
  const col = (tb: Table) => (row: string[], name: string) => row[tb.header.indexOf(name)] ?? '';

  // 신입생 충원: 연도별 학교 합계 + 최근 연도 학과
  const A = col(t.admission);
  const years = [...new Set(t.admission.rows.map((r) => num(A(r, '공시연도'))))].sort();
  const latest = years.at(-1)!;
  const info = new Map<string, Omit<UnivSummary, 'admission' | 'trend' | 'enrolled' | 'dropout' | 'departments'>>();
  const byYear = new Map<string, Map<number, { recruit: number; applicants: number; entrants: number; quota: number }>>();
  const depts = new Map<string, Map<string, UnivDept>>();
  for (const r of t.admission.rows) {
    const y = num(A(r, '공시연도'));
    const c = code(A(r, '학교코드'));
    if (y === latest) info.set(c, { code: c, name: A(r, '학교명'), campus: A(r, '본분교명'), type: A(r, '학교종류'), founder: A(r, '설립구분'), region: A(r, '지역'), capital: A(r, '소재지유형'), status: A(r, '학교상태') });
    const m = byYear.get(c) ?? byYear.set(c, new Map()).get(c)!;
    const s = m.get(y) ?? m.set(y, { recruit: 0, applicants: 0, entrants: 0, quota: 0 }).get(y)!;
    s.recruit += num(A(r, '모집인원_정원내'));
    s.applicants += num(A(r, '지원자_정원내'));
    s.entrants += num(A(r, '입학자_정원내_남자')) + num(A(r, '입학자_정원내_여자'));
    s.quota += num(A(r, '입학정원수'));
    if (y === latest && num(A(r, '모집인원_정원내')) > 0) {
      const d = depts.get(c) ?? depts.set(c, new Map()).get(c)!;
      const key = `${A(r, '학과코드')}|${A(r, '주야간구분')}|${A(r, '학과특성')}`;
      const recruit = num(A(r, '모집인원_정원내'));
      const applicants = num(A(r, '지원자_정원내'));
      const entrants = num(A(r, '입학자_정원내_남자')) + num(A(r, '입학자_정원내_여자'));
      d.set(key, { name: A(r, '학과명'), college: A(r, '단과대학'), field: A(r, '표준분류_대계열'), dayNight: A(r, '주야간구분'), quota: num(A(r, '입학정원수')), recruit, applicants, entrants, fillRate: pct(entrants, recruit), competition: ratio(applicants, recruit), enrolled: null, dropoutRate: null });
    }
  }

  // 재적 학생 (최근 공시)
  const E = col(t.enrolled);
  const eLatest = Math.max(...t.enrolled.rows.map((r) => num(E(r, '공시연도'))));
  const enrolled = new Map<string, number>();
  const deptEnrolled = new Map<string, number>();
  for (const r of t.enrolled.rows) {
    if (num(E(r, '공시연도')) !== eLatest) continue;
    const c = code(E(r, '학교코드'));
    const n = num(E(r, '재적학생_계_정원내')) + num(E(r, '재적학생_계_정원외'));
    enrolled.set(c, (enrolled.get(c) ?? 0) + n);
    const k = `${c}|${code(E(r, '학과코드'))}|${E(r, '주야간구분')}|${E(r, '학과특성')}`;
    deptEnrolled.set(k, (deptEnrolled.get(k) ?? 0) + n);
  }

  // 중도탈락 (최근 공시 = 전년도 기준)
  const D = col(t.dropout);
  const dLatest = Math.max(...t.dropout.rows.map((r) => num(D(r, '공시연도'))));
  const dropout = new Map<string, { count: number; enrolled: number; baseYear: number }>();
  const deptDrop = new Map<string, { count: number; enrolled: number }>();
  for (const r of t.dropout.rows) {
    if (num(D(r, '공시연도')) !== dLatest) continue;
    const c = code(D(r, '학교코드'));
    const s = dropout.get(c) ?? dropout.set(c, { count: 0, enrolled: 0, baseYear: num(D(r, '기준연도')) }).get(c)!;
    s.count += num(D(r, '계'));
    s.enrolled += num(D(r, '재적학생'));
    const k = `${c}|${code(D(r, '학과코드'))}|${D(r, '주야간구분')}|${D(r, '학과특성')}`;
    const ds = deptDrop.get(k) ?? deptDrop.set(k, { count: 0, enrolled: 0 }).get(k)!;
    ds.count += num(D(r, '계'));
    ds.enrolled += num(D(r, '재적학생'));
  }

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const schools: UnivSummary[] = [];
  const deptNames: Record<string, string[]> = {};
  for (const [c, base] of [...info.entries()].sort(([, a], [, b]) => a.name.localeCompare(b.name, 'ko'))) {
    if (base.status === '폐교') continue;
    const m = byYear.get(c)!;
    const cur = m.get(latest);
    const dl = [...(depts.get(c)?.entries() ?? [])].map(([k, d]) => {
      const [dc, dn, ft] = k.split('|');
      const key = `${c}|${code(dc!)}|${dn}|${ft}`;
      const dd = deptDrop.get(key);
      return { ...d, enrolled: deptEnrolled.get(key) ?? null, dropoutRate: dd ? pct(dd.count, dd.enrolled) : null };
    }).sort((a, b) => a.college.localeCompare(b.college, 'ko') || a.name.localeCompare(b.name, 'ko'));
    const dr = dropout.get(c);
    schools.push({
      ...base,
      admission: cur && cur.recruit > 0 ? { year: latest, quota: cur.quota, recruit: cur.recruit, applicants: cur.applicants, entrants: cur.entrants, fillRate: pct(cur.entrants, cur.recruit), competition: ratio(cur.applicants, cur.recruit) } : null,
      trend: years.map((y) => m.get(y)).map((s, i) => ({ year: years[i]!, fillRate: s && s.recruit > 0 ? pct(s.entrants, s.recruit) : null, competition: s && s.recruit > 0 ? ratio(s.applicants, s.recruit) : null })).filter((x) => x.fillRate != null),
      enrolled: enrolled.has(c) ? { year: eLatest, total: enrolled.get(c)! } : null,
      dropout: dr ? { year: dLatest, baseYear: dr.baseYear, count: dr.count, enrolled: dr.enrolled, rate: pct(dr.count, dr.enrolled) } : null,
      departments: dl.length,
    });
    writeFileSync(join(OUT, `${c}.json`), JSON.stringify(dl));
    deptNames[c] = [...new Set(dl.map((d) => d.name))];
  }
  // 대학 목록의 학과 이름 찾기용 (대학 코드 → 학과 이름들). 목록 화면이 검색어가 있을 때만 받는다
  writeFileSync(join(OUT, 'dept-names.json'), JSON.stringify(deptNames));
  const meta = Object.fromEntries(Object.entries(UNIV_SOURCES).map(([k, s]) => [k, { ...s, title: t[k as keyof typeof UNIV_SOURCES].meta.title || s.label, page: `${BASE}/data/${s.pk}/fileData.do`, portalUpdated: t[k as keyof typeof UNIV_SOURCES].meta.portalUpdated, fetchedAt: t[k as keyof typeof UNIV_SOURCES].meta.fetchedAt }]));
  writeFileSync(join(OUT, 'index.json'), JSON.stringify({ version: 1, builtAt: kstNow(), latestYear: latest, years, sources: meta, schools }));
  console.log(`대학 ${schools.length}곳 · 공시 ${latest} · 학과 파일 ${schools.length}개 → ${OUT}`);
}

if (require.main === module) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
