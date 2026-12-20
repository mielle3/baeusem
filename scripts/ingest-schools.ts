/**
 * 초·중·고 학교 기본 정보 수집 (나이스 교육정보 개방포털 학교기본정보 schoolInfo)
 *   NEIS_API_KEY=... npx tsx scripts/ingest-schools.ts   → data/processed/schools/schools.json (커밋하지 않음)
 * 키가 없으면 나이스가 같은 앞 5건만 주므로, 교육청·학교급마다 5곳씩 받은 표본만 만든다(로컬 미리보기용). Actions는 키로 전국을 받는다.
 * 학교마다 배우셈 지역 화면(region-stats.json의 시군구 ID)을 붙여, 학교 쪽에서 그 동네 학원 화면으로 잇는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const key = (process.env.NEIS_API_KEY ?? '').trim();
// Actions에서 키가 빠지면 표본만 배포되므로 멈춘다
if (process.env.CI && !key) throw new Error('NEIS_API_KEY가 없습니다');
const SIZE = 1000;
const CONC = 2;

type Row = Record<string, string | null>;
export type School = {
  code: string; name: string; en?: string; kind: string; office: string; officeName: string; sub?: string;
  found?: string; coed?: string; hsType?: string; special?: string; track?: string; day?: string;
  zip?: string; addr?: string; addr2?: string; tel?: string; fax?: string; web?: string;
  opened?: string; anniv?: string; loaded?: string; region?: string; majors?: string[];
};

// 나이스는 빈 칸을 '.'·'-' 같은 기호로 채운 곳이 있다(영어 이름 '.', 2026-12-20 확인): 글자·숫자가 없으면 빈 값
const s = (v: string | null | undefined) => { const t = (v ?? '').trim(); return /[\p{L}\p{N}]/u.test(t) ? t : undefined; };
const ymd = (v: string | null | undefined) => (/^\d{8}$/.test(v ?? '') ? `${v!.slice(0, 4)}-${v!.slice(4, 6)}-${v!.slice(6, 8)}` : undefined);
const web = (v: string | null | undefined) => {
  const t = s(v);
  if (!t || !/[a-z0-9-]+\.[a-z]{2,}/i.test(t)) return undefined;
  return /^https?:\/\//i.test(t) ? t : `http://${t.replace(/^\/+/, '')}`;
};

/** 나이스 열린 자료 한 쪽 (svc: schoolInfo·schoolMajorinfo 등) */
async function hub(svc: string, p: number, filter: Record<string, string> = {}): Promise<{ total: number; rows: Row[] }> {
  const u = new URL(`https://open.neis.go.kr/hub/${svc}`);
  u.search = new URLSearchParams({ ...(key ? { KEY: key } : {}), Type: 'json', pIndex: String(p), pSize: String(key ? SIZE : 5), ...filter }).toString();
  for (let t = 0; ; t++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as any;
      if (!body[svc]) {
        if (body?.RESULT?.CODE === 'INFO-200') return { total: 0, rows: [] }; // 자료 없음
        throw new Error(`${body?.RESULT?.CODE ?? '알 수 없는 응답'} ${body?.RESULT?.MESSAGE ?? ''}`);
      }
      return { total: body[svc][0].head[0].list_total_count, rows: body[svc][1].row };
    } catch (e) {
      if (t >= 4) throw new Error(`${svc} p${p}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * (t + 1)));
    }
  }
}

// 지역 화면: 같은 교육청 안에서 주소에 그 시군구 이름이 들어 있는 것 (세종은 교육청 하나가 곧 지역)
const stats = JSON.parse(readFileSync(join(root, 'data/processed/region-stats.json'), 'utf8')) as { regions: { id: string; office: string; zone: string }[] };
function regionOf(office: string, addr?: string): string | undefined {
  const cands = stats.regions.filter((r) => r.office === office);
  if (cands.length === 1) return cands[0]!.id;
  const words = (addr ?? '').split(/\s+/).slice(1, 3);
  return cands.find((r) => words.includes(r.zone))?.id;
}

async function main() {
const first = await hub('schoolInfo', 1);
const rows: Row[] = [...first.rows];
if (key) {
  const pages = Math.ceil(first.total / SIZE);
  let next = 2;
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (next <= pages) rows.push(...(await hub('schoolInfo', next++)).rows);
  }));
} else {
  for (const office of [...new Set(stats.regions.map((r) => r.office))])
    for (const kind of ['초등학교', '중학교', '고등학교']) rows.push(...(await hub('schoolInfo', 1, { ATPT_OFCDC_SC_CODE: office, SCHUL_KND_SC_NM: kind }).catch(() => ({ rows: [] as Row[] }))).rows);
}

const seen = new Set<string>();
const schools: School[] = [];
for (const r of rows) {
  const code = s(r.SD_SCHUL_CODE);
  if (!code || seen.has(code)) continue;
  seen.add(code);
  const office = s(r.ATPT_OFCDC_SC_CODE)!;
  const addr = s(r.ORG_RDNMA);
  schools.push({
    code, name: s(r.SCHUL_NM)!, en: s(r.ENG_SCHUL_NM), kind: s(r.SCHUL_KND_SC_NM) ?? '학교', office, officeName: s(r.ATPT_OFCDC_SC_NM) ?? office,
    sub: s(r.JU_ORG_NM) !== s(r.ATPT_OFCDC_SC_NM) ? s(r.JU_ORG_NM) : undefined,
    found: s(r.FOND_SC_NM), coed: s(r.COEDU_SC_NM), hsType: s(r.HS_SC_NM), special: s(r.SPCLY_PURPS_HS_ORD_NM), track: s(r.HS_GNRL_BUSNS_SC_NM), day: s(r.DGHT_SC_NM),
    zip: s(r.ORG_RDNZC), addr, addr2: s(r.ORG_RDNDA), tel: s(r.ORG_TELNO), fax: s(r.ORG_FAXNO), web: web(r.HMPG_ADRES),
    opened: ymd(r.FOND_YMD), anniv: ymd(r.FOAS_MEMRD), loaded: ymd(r.LOAD_DTM), region: regionOf(office, addr),
  });
}
// 학과(schoolMajorinfo): 교육청 단위로 받는다. 일반고의 '공통과정' 같은 것은 빼고 특성화고·마이스터고 등의 학과만. 실패해도 학교 쪽은 그린다
try {
  const majors = new Map<string, Set<string>>();
  for (const office of [...new Set(schools.map((x) => x.office))]) {
    const first = await hub('schoolMajorinfo', 1, { ATPT_OFCDC_SC_CODE: office });
    const mr = [...first.rows];
    if (key) for (let p = 2; (p - 1) * SIZE < first.total; p++) mr.push(...(await hub('schoolMajorinfo', p, { ATPT_OFCDC_SC_CODE: office })).rows);
    for (const r of mr) {
      const d = s(r.DDDEP_NM);
      if (!d || !r.SD_SCHUL_CODE || /공통|일반과정|일반학과|^일반$|보통과|^없음$|인문사회과정|자연과정|자연계열|인문계열|^인문$|^자연$|직업과정/.test(d)) continue;
      (majors.get(r.SD_SCHUL_CODE) ?? majors.set(r.SD_SCHUL_CODE, new Set()).get(r.SD_SCHUL_CODE)!).add(d);
    }
  }
  for (const x of schools) {
    const m = majors.get(x.code);
    if (m?.size) x.majors = [...m].sort((a, b) => a.localeCompare(b, 'ko'));
  }
  console.log(`학과: ${majors.size}곳`);
} catch (e) {
  console.warn(`학과 정보를 받지 못함: ${(e as Error).message}`);
}
schools.sort((a, b) => a.code.localeCompare(b.code));
if (key && schools.length < first.total * 0.98) throw new Error(`학교 수가 모자람: ${schools.length}/${first.total}`);
const fetchedAt = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(' ', 'T') + '+09:00';
mkdirSync(join(root, 'data/processed/schools'), { recursive: true });
writeFileSync(join(root, 'data/processed/schools/schools.json'), JSON.stringify({ source: '나이스 교육정보 개방포털 학교기본정보(schoolInfo)', page: 'https://open.neis.go.kr', fetchedAt, total: first.total, sample: !key, schools }));
console.log(`학교 ${schools.length}곳 (원천 ${first.total}) · 지역 연결 ${schools.filter((x) => x.region).length}곳`);
}
main().catch((e) => { console.error(e); process.exit(1); });
