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

/**
 * '칼슘강화찹쌀밥 <br/>굴미역국 (5.6.18)<br/>…' → ['칼슘강화찹쌀밥', '굴미역국', …]
 * 학교마다 메뉴에 붙인 표시를 뺀다(2026-12-20 전국 30만 줄에서 확인):
 * 알레르기 번호 (5.6.18), 행사 꼬리표 [...], 원산지 (경남-미), 자모 표시 ㅁ·ㅇ·(ㅇㅁ), 영문 꼬리 -S·-u·(v.t.s.),
 * 앞머리 <자율>, 꼬리 -중·-자율·-1·~행사이름, 꾸밈 기호 @ = ★ ♥ ㉠ $ ` ' : 등. 음식 사이의 '.'은 쉼표로
 */
export function dishes(raw: string): string[] {
  return raw
    .split(/<br\s*\/?>/i)
    .map((d) =>
      d
        .replace(/\[[^\]]*\]|<[^>]*>/g, '')
        .replace(/\(\s*[\d.,\s]+\)|\([^)]*-[^)]*\)|\([ㄱ-ㅎ.,\s]+\)|\([A-Za-z.\s]+\)/g, '')
        .replace(/[ㄱ-ㅎㅏ-ㅣ㉠-㉭]/g, '') // 낱자모·동그라미 자모는 음식 이름에 쓰이지 않는다(학교 표시)
        .replace(/-[A-Za-z]{1,2}\s*$/, '')
        .replace(/(?<=[가-힣)/])\s*-[^\s-]{1,6}\s*$/, '') // '-자율', '-1', '-여중식당' 같은 급식실 표시 (X-mas처럼 영문 뒤는 남김)
        .replace(/~.*$/, '') // '단팥죽~전통식문화의날' 같은 행사 이름 꼬리
        .replace(/(?<=[가-힣])\.(?=[가-힣])/g, ', ')
        .replace(/\$/g, ' ')
        .replace(/[^가-힣A-Za-z0-9\s,/()&+·%_.~-]/g, '')
        .replace(/[.-]+(?=\()/g, '')
        .replace(/,\s*\)/g, ')')
        .replace(/\(\s*\)/g, '')
        .replace(/\s+/g, ' ')
        .replace(/^[-–~.·,/\s_]+|[-–~.·,/\s_]+$/g, ''),
    )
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
