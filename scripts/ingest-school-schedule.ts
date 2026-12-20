/**
 * 초·중·고 학사 일정 수집 (나이스 교육정보 개방포털 학사일정 SchoolSchedule)
 *   NEIS_API_KEY=... npx tsx scripts/ingest-school-schedule.ts   → data/processed/schools/schedule.json (커밋하지 않음)
 * 학교마다 날마다(토요휴업일까지) 들어 있어 양이 많으므로, 오늘부터 100일 치만 받고
 * 방학·개학·시험·입학식·졸업식·재량휴업일 같은 큰 일정만 남긴다. 같은 이름이 며칠 이어지면 한 줄(시작~끝)로 묶는다.
 * Actions는 주에 한 번만 받아 캐시에 둔다(.github/workflows/data-refresh.yml). 키가 없으면 학교마다 5건뿐이라 로컬 확인용.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OFFICES } from '../lib/data/offices';

const root = process.cwd();
const key = (process.env.NEIS_API_KEY ?? '').trim();
if (process.env.CI && !key) throw new Error('NEIS_API_KEY가 없습니다');
const DAYS = 100;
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
  const from = ymd(now);
  const to = ymd(new Date(now.getTime() + DAYS * 86400000));
  const rows: Row[] = [];
  if (key) {
    const offices = OFFICES.map((o) => o.code);
    let next = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (next < offices.length) {
        const office = offices[next++]!;
        const params = { ATPT_OFCDC_SC_CODE: office, AA_FROM_YMD: from, AA_TO_YMD: to };
        const first = await page(params, 1);
        rows.push(...first.rows);
        for (let p = 2; (p - 1) * 1000 < first.total; p++) rows.push(...(await page(params, p)).rows);
        console.log(`  ${office}: ${first.total.toLocaleString('ko-KR')}건`);
      }
    }));
  } else {
    // 표본: 학교 자료(ingest-schools)에 있는 학교마다 5건
    const f = join(root, 'data/processed/schools/schools.json');
    const schools = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')).schools as { code: string; office: string }[]) : [];
    for (const s of schools.slice(0, 60)) rows.push(...(await page({ ATPT_OFCDC_SC_CODE: s.office, SD_SCHUL_CODE: s.code, AA_FROM_YMD: from, AA_TO_YMD: to }, 1)).rows);
  }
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
