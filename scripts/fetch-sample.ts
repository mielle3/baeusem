/**
 * 인증키 없이 받을 수 있는 시도교육청별 첫 5행 표본 (개발 점검용). 17회 호출, 1초 간격.
 *   npx tsx scripts/fetch-sample.ts
 * 결과: data/raw/neis-sample-nationwide-<날짜>.json
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OFFICES } from '../lib/data/offices';

const REALM = '입시.검정 및 보습';
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().replace(/\.\d{3}Z$/, '+09:00');

async function main() {
  const rows: unknown[] = [];
  const totals: Record<string, number | null> = {};
  const errors: string[] = [];
  for (const o of OFFICES) {
    const u = new URL('https://open.neis.go.kr/hub/acaInsTiInfo');
    u.search = new URLSearchParams({ Type: 'json', pIndex: '1', pSize: '5', ATPT_OFCDC_SC_CODE: o.code, REALM_SC_NM: REALM }).toString();
    try {
      const body: any = await (await fetch(u, { signal: AbortSignal.timeout(30000) })).json();
      if (!body.acaInsTiInfo) throw new Error(body?.RESULT?.CODE ?? '응답 형식');
      totals[o.name] = body.acaInsTiInfo[0].head[0].list_total_count;
      rows.push(...body.acaInsTiInfo[1].row);
      console.log(o.code, o.name, totals[o.name]);
    } catch (e) {
      errors.push(`${o.code}: ${(e as Error).message}`);
      totals[o.name] = null;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  const at = kst();
  const out = join(__dirname, `../data/raw/neis-sample-nationwide-${at.slice(0, 10)}.json`);
  writeFileSync(out, JSON.stringify({ meta: { source: 'NEIS 교육정보 개방포털 학원교습소정보(acaInsTiInfo)', endpoint: 'https://open.neis.go.kr/hub/acaInsTiInfo', params: { ATPT_OFCDC_SC_CODE: OFFICES.map((o) => o.code), REALM_SC_NM: REALM }, fetched_at: at, api_key: false, coverage_key: 'ATPT_OFCDC_SC_NM', note: '인증키 없이 시도교육청별 첫 5행만 받은 개발 점검 표본. 지역 대표 표본 아님.', list_total_count: totals, errors }, rows }, null, 1));
  console.log(`rows ${rows.length}, errors ${errors.length} → ${out}`);
}
main();
