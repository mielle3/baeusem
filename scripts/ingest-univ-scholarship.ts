/**
 * 대학별 장학금 (한국장학재단_대학별 장학금 수혜 현황, 공공데이터포털 15038576 — 대학알리미 공시 기준).
 *   npx tsx scripts/ingest-univ-scholarship.ts --file <받은 CSV(cp949)>
 * 결과: data/processed/univ-scholarship.json  { source, year, schools: { 학교명: {...} } }
 *   (universities/ 폴더는 ingest-universities.ts가 갱신 때 통째로 다시 만들므로 그 밖에 둔다. 사이트에는 data/univ/scholarship.json 으로 복사됨, preview/common.mjs)
 * 2026-12-19 호규상 "대학에 대한 클릭율이 높아. 관련 콘텐츠 중 업데이트나 보강하거나 추가할 것" — 대학 상세에 장학금을 더함.
 * 대학 공시 화면의 학교명과 같은 이름만 붙인다(이 파일에 따로 없는 분교·캠퍼스는 싣지 않음).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './fetch-lifelong-files';

const PK = '15038576';
const arg = (n: string) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const file = arg('--file');
if (!file) throw new Error('--file <CSV> 가 필요함');
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');
const won = (v: string | undefined) => {
  const n = Number(String(v ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
};

const [header, ...rows] = parseCsv(new TextDecoder('euc-kr').decode(readFileSync(file)));
const col = (name: string) => {
  const i = header!.findIndex((h) => h.trim() === name);
  if (i < 0) throw new Error(`칸 없음: ${name}`);
  return i;
};
const c = { year: col('기준연도'), name: col('학교명'), out: col('교외장학금 소계(원)'), nat: col('교외장학금 국가'), inn: col('교내장학금 소계(원)'), total: col('총계(원)') };
const schools: Record<string, { total: number; inside: number | null; outside: number | null; national: number | null }> = {};
let year = 0;
for (const r of rows) {
  const name = r[c.name]?.trim();
  const total = won(r[c.total]);
  if (!name || total == null) continue;
  year = Math.max(year, Number(r[c.year]) || 0);
  schools[name] = { total, inside: won(r[c.inn]), outside: won(r[c.out]), national: won(r[c.nat]) };
}
const out = {
  source: { pk: PK, title: '한국장학재단_대학별 장학금 수혜 현황', page: `https://www.data.go.kr/data/${PK}/fileData.do`, fetchedAt: kstNow() },
  year,
  schools,
};
writeFileSync(join(__dirname, '..', 'data/processed/univ-scholarship.json'), JSON.stringify(out));
console.log(`장학금 ${Object.keys(schools).length}곳 (${year}년 기준)`);
