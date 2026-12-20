/**
 * 초·중·고 점심 급식 식단 수집 (나이스 교육정보 개방포털 급식식단정보 mealServiceDietInfo)
 *   NEIS_API_KEY=... npx tsx scripts/ingest-school-meals.ts   → data/processed/schools/meals.json (커밋하지 않음)
 * 받는 날부터 7일 치 점심(중식)만. 알레르기 번호·행사 꼬리표([...])·원산지 같은 괄호 표시(경남-미)·학교 기호(-S, !, ^)는 빼고 음식 이름만 남긴다.
 * 학교마다 한 번씩 요청한다(scripts/neis-per-school.ts). Actions는 주에 한 번(월요일 새벽 배포)만 받아 캐시에 둔다.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { iso, neisKey, nowKst, perSchool, ymd } from './neis-per-school';

const DAYS = 7;

/** '칼슘강화찹쌀밥 <br/>굴미역국 (5.6.18)<br/>…' → ['칼슘강화찹쌀밥', '굴미역국', …] */
export function dishes(raw: string): string[] {
  return raw
    .split(/<br\s*\/?>/i)
    .map((d) => d.replace(/\[[^\]]*\]/g, '').replace(/\(\s*[\d.,\s]+\)/g, '').replace(/\([^)]*-[^)]*\)/g, '').replace(/[*#!^]+/g, '').replace(/-S\s*$/i, '').replace(/\s+/g, ' ').replace(/^[-–~.·\s]+|[-–~.·\s]+$/g, ''))
    .filter((d) => /[가-힣A-Za-z]/.test(d));
}

async function main() {
  const now = new Date();
  const from = ymd(now);
  const to = ymd(new Date(now.getTime() + (DAYS - 1) * 86400000));
  const rows = await perSchool('mealServiceDietInfo', () => ({ MMEAL_SC_CODE: '2', MLSV_FROM_YMD: from, MLSV_TO_YMD: to }));
  const out: Record<string, [string, string[], string][]> = {};
  for (const r of rows) {
    const code = r.SD_SCHUL_CODE ?? '';
    const day = r.MLSV_YMD ?? '';
    const list = dishes(r.DDISH_NM ?? '');
    if (!code || !/^\d{8}$/.test(day) || !list.length) continue;
    (out[code] ??= []).push([iso(day), list, (r.CAL_INFO ?? '').replace(/\s*kcal$/i, '').trim()]);
  }
  for (const l of Object.values(out)) l.sort((a, b) => a[0].localeCompare(b[0]));
  mkdirSync(join(process.cwd(), 'data/processed/schools'), { recursive: true });
  writeFileSync(join(process.cwd(), 'data/processed/schools/meals.json'), JSON.stringify({ source: '나이스 교육정보 개방포털 급식식단정보(mealServiceDietInfo)', fetchedAt: nowKst(), from: iso(from), to: iso(to), sample: !neisKey, schools: out }));
  console.log(`급식: 원본 ${rows.length.toLocaleString('ko-KR')}건 → 학교 ${Object.keys(out).length.toLocaleString('ko-KR')}곳 (${iso(from)}~${iso(to)})`);
}

if (process.argv[1]?.includes('ingest-school-meals')) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
