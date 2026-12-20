/**
 * 나이스 개방포털에서 학교마다 한 번씩 받는 자료(학사일정·급식)의 공용 부분.
 * 둘 다 학교 코드가 꼭 있어야 해서(교육청 단위로는 ERROR-300, 2026-12-20 확인) 1만 2천여 번 요청한다.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Row = Record<string, string | null>;
export const neisKey = (process.env.NEIS_API_KEY ?? '').trim();

export const ymd = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(/-/g, '');
export const iso = (v: string) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
export const nowKst = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(' ', 'T') + '+09:00';

/** 한 쪽 받기 (자료 없음은 빈 목록, 그 밖의 오류는 다섯 번까지 다시) */
export async function neisPage(svc: string, params: Record<string, string>, p = 1): Promise<Row[]> {
  const u = new URL(`https://open.neis.go.kr/hub/${svc}`);
  u.search = new URLSearchParams({ ...(neisKey ? { KEY: neisKey } : {}), Type: 'json', pIndex: String(p), pSize: neisKey ? '1000' : '5', ...params }).toString();
  for (let t = 0; ; t++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as any;
      if (!body[svc]) {
        if (body?.RESULT?.CODE === 'INFO-200') return []; // 자료 없음
        throw new Error(`${body?.RESULT?.CODE ?? '알 수 없는 응답'} ${body?.RESULT?.MESSAGE ?? ''}`);
      }
      return body[svc][1].row;
    } catch (e) {
      if (t >= 4) throw new Error(`${svc} ${JSON.stringify(params)} p${p}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * (t + 1)));
    }
  }
}

/** 학교 자료(ingest-schools)의 학교마다 svc를 받는다. 키가 없으면 앞 60곳만(로컬 확인용), 배포를 오래 붙잡지 않게 budgetMs 안에서만 */
export async function perSchool(svc: string, params: (sc: { code: string; office: string }) => Record<string, string>, budgetMs = 20 * 60 * 1000): Promise<Row[]> {
  if (process.env.CI && !neisKey) throw new Error('NEIS_API_KEY가 없습니다');
  const f = join(process.cwd(), 'data/processed/schools/schools.json');
  if (!existsSync(f)) throw new Error('학교 자료가 없습니다 (scripts/ingest-schools.ts 먼저)');
  const schools = (JSON.parse(readFileSync(f, 'utf8')).schools as { code: string; office: string }[]).slice(0, neisKey ? undefined : 60);
  const rows: Row[] = [];
  const t0 = Date.now();
  let next = 0;
  let failed = 0;
  await Promise.all(Array.from({ length: neisKey ? 8 : 2 }, async () => {
    while (next < schools.length && Date.now() - t0 < budgetMs) {
      const sc = schools[next++]!;
      try {
        rows.push(...(await neisPage(svc, { ATPT_OFCDC_SC_CODE: sc.office, SD_SCHUL_CODE: sc.code, ...params(sc) })));
      } catch {
        failed++;
      }
      if (next % 2000 === 0) console.log(`  ${next.toLocaleString('ko-KR')}/${schools.length.toLocaleString('ko-KR')}곳`);
    }
  }));
  console.log(`  ${svc}: 학교 ${Math.min(next, schools.length).toLocaleString('ko-KR')}/${schools.length.toLocaleString('ko-KR')}곳 요청 · 실패 ${failed}곳 · ${Math.round((Date.now() - t0) / 1000)}초`);
  if (failed > schools.length * 0.2) throw new Error(`실패가 너무 많음: ${failed}곳`);
  return rows;
}
