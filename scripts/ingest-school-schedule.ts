/**
 * 초·중·고 학사 일정 수집 (나이스 교육정보 개방포털 학사일정 SchoolSchedule)
 *   NEIS_API_KEY=... npx tsx scripts/ingest-school-schedule.ts   → data/processed/schools/schedule.json (커밋하지 않음)
 * 학교마다 날마다(토요휴업일까지) 들어 있어 양이 많으므로, 45일 전부터 앞으로 100일 치만 받고
 * (오늘부터 받으면 이미 시작한 방학의 첫날이 오늘로 잘린다, 2026-12-20 확인)
 * 방학·개학·시험·입학식·졸업식·재량휴업일 같은 큰 일정만 남긴다. 같은 이름이 며칠 이어지면 한 줄(시작~끝)로 묶는다.
 * 학교 코드가 꼭 있어야 해서 학교마다 한 번씩(1만 2천여 번) 요청한다. Actions는 주에 한 번만 받아 캐시에 둔다(.github/workflows/data-refresh.yml).
 * 키가 없으면 학교마다 5건뿐이고 앞 60곳만 받는다(로컬 확인용).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const key = (process.env.NEIS_API_KEY ?? '').trim();
if (process.env.CI && !key) throw new Error('NEIS_API_KEY가 없습니다');
const DAYS = 100;
const BACK = 45;
/** 배포를 오래 붙잡지 않게: 이 시간 안에 받은 학교까지만 (나머지는 다음 주) */
const BUDGET_MS = 20 * 60 * 1000;
/** 남길 일정: 학부모·학원이 날짜를 챙기는 것 */
const KEEP = /방학|개학|입학식|졸업식|종업식|수료식|재량휴업|개교기념|중간고사|기말고사|지필|시험|수능|학력평가|모의고사|체육대회|축제|수학여행/;
const DROP = /토요휴업|방학중|방학 중|^방학$/;

type Row = Record<string, string | null>;
const ymd = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(/-/g, '');
const iso = (v: string) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;

async function page(params: Record<string, string>, p: number): Promise<{ total: number; rows: Row[] }> {
  const u = new URL('https://open.neis.go.kr/hub/SchoolSchedule');
  u.search = new URLSearchParams({ ...(key ? { KEY: key } : {}), Type: 'json', pIndex: String(p), pSize: key ? '1000' : '5', ...params }).toString();
  for (let t = 0; ; t++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as any;
      if (!body.SchoolSchedule) {
        if (body?.RESULT?.CODE === 'INFO-200') return { total: 0, rows: [] }; // 자료 없음
        throw new Error(`${body?.RESULT?.CODE ?? '알 수 없는 응답'} ${body?.RESULT?.MESSAGE ?? ''}`);
      }
      return { total: body.SchoolSchedule[0].head[0].list_total_count, rows: body.SchoolSchedule[1].row };
    } catch (e) {
      if (t >= 4) throw new Error(`SchoolSchedule ${JSON.stringify(params)} p${p}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * (t + 1)));
    }
  }
}

async function main() {
  const now = new Date();
  const from = ymd(new Date(now.getTime() - BACK * 86400000));
  const to = ymd(new Date(now.getTime() + DAYS * 86400000));
  const rows: Row[] = [];
  // 학사일정은 학교 코드가 꼭 있어야 한다(교육청 단위로는 ERROR-300, 2026-12-20 확인). 학교 자료(ingest-schools)의 학교마다 한 번씩
  const f = join(root, 'data/processed/schools/schools.json');
  if (!existsSync(f)) throw new Error('학교 자료가 없습니다 (scripts/ingest-schools.ts 먼저)');
  const schools = (JSON.parse(readFileSync(f, 'utf8')).schools as { code: string; office: string }[]).slice(0, key ? undefined : 60);
  const t0 = Date.now();
  let next = 0;
  let failed = 0;
  await Promise.all(Array.from({ length: key ? 8 : 2 }, async () => {
    while (next < schools.length && Date.now() - t0 < BUDGET_MS) {
      const sc = schools[next++]!;
      try {
        rows.push(...(await page({ ATPT_OFCDC_SC_CODE: sc.office, SD_SCHUL_CODE: sc.code, AA_FROM_YMD: from, AA_TO_YMD: to }, 1)).rows);
      } catch {
        failed++;
      }
      if (next % 2000 === 0) console.log(`  ${next.toLocaleString('ko-KR')}/${schools.length.toLocaleString('ko-KR')}곳`);
    }
  }));
  console.log(`  학교 ${Math.min(next, schools.length).toLocaleString('ko-KR')}/${schools.length.toLocaleString('ko-KR')}곳 요청 · 실패 ${failed}곳 · ${Math.round((Date.now() - t0) / 1000)}초`);
  if (failed > schools.length * 0.2) throw new Error(`실패가 너무 많음: ${failed}곳`);
  // 학교마다 큰 일정만, 같은 이름이 3일 안에 이어지면 한 줄로
  const by = new Map<string, Map<string, string[]>>();
  for (const r of rows) {
    const code = r.SD_SCHUL_CODE ?? '';
    const name = (r.EVENT_NM ?? '').replace(/\s+/g, ' ').trim();
    const day = r.AA_YMD ?? '';
    if (!code || !/^\d{8}$/.test(day) || !KEEP.test(name) || DROP.test(name)) continue;
    const m = by.get(code) ?? new Map<string, string[]>();
    by.set(code, m);
    (m.get(name) ?? m.set(name, []).get(name)!).push(day);
  }
  const out: Record<string, [string, string, string][]> = {};
  for (const [code, m] of by) {
    const list: [string, string, string][] = [];
    for (const [name, days] of m) {
      const ds = [...new Set(days)].sort();
      let start = ds[0]!;
      let prev = ds[0]!;
      for (const d of [...ds.slice(1), '']) {
        const gap = d ? (Date.parse(iso(d)) - Date.parse(iso(prev))) / 86400000 : Infinity;
        if (gap > 3) {
          list.push([iso(start), iso(prev), name]);
          start = d;
        }
        prev = d;
      }
    }
    out[code] = list.sort((a, b) => a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]));
  }
  const fetchedAt = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(' ', 'T') + '+09:00';
  mkdirSync(join(root, 'data/processed/schools'), { recursive: true });
  writeFileSync(join(root, 'data/processed/schools/schedule.json'), JSON.stringify({ source: '나이스 교육정보 개방포털 학사일정(SchoolSchedule)', fetchedAt, from: iso(from), to: iso(to), sample: !key, schools: out }));
  console.log(`학사 일정: 원본 ${rows.length.toLocaleString('ko-KR')}건 → 학교 ${Object.keys(out).length.toLocaleString('ko-KR')}곳 · 큰 일정 ${Object.values(out).reduce((a, l) => a + l.length, 0).toLocaleString('ko-KR')}줄 (${iso(from)}~${iso(to)})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
