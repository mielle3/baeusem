import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCHOOL_CODE, schoolBucket, schoolBundles, type SchoolBucket, type SchoolBreaks, type SchoolIndex, type SchoolListRow } from '@/lib/school-page.mjs';

// 초·중·고 학교(scripts/ingest-schools.ts). 정적 사이트는 preview/shims/schools-repo.ts가 /data/s·/data/sr 파일을 받는다
let built: ReturnType<typeof schoolBundles> | null | undefined;
function all() {
  if (built !== undefined) return built;
  const f = join(process.cwd(), 'data/processed/schools/schools.json');
  const sf = join(process.cwd(), 'data/processed/schools/schedule.json');
  const mf = join(process.cwd(), 'data/processed/schools/meals.json');
  built = existsSync(f) ? schoolBundles(JSON.parse(readFileSync(f, 'utf8')), JSON.parse(readFileSync(join(process.cwd(), 'data/processed/region-stats.json'), 'utf8')), existsSync(sf) ? JSON.parse(readFileSync(sf, 'utf8')) : null, existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : null) : null;
  return built;
}
/** 학교 코드가 든 묶음 (없으면 null) */
export async function getSchoolBucket(code: string): Promise<SchoolBucket | null> {
  return SCHOOL_CODE.test(code) ? all()?.buckets[schoolBucket(code)] ?? null : null;
}
/** 지역 화면 ID의 학교 목록 */
export async function getRegionSchools(id: string): Promise<SchoolListRow[] | null> {
  return all()?.lists[id] ?? null;
}
/** 이름 찾기용 전국 학교 목록 */
export async function getSchoolIndex(): Promise<SchoolIndex | null> {
  const a = all();
  return a ? { fetchedAt: a.fetchedAt, total: a.total, rows: a.index } : null;
}
/** 겨울방학 시작일 모음 (학사 일정이 없으면 null) */
export async function getSchoolBreaks(): Promise<SchoolBreaks | null> {
  return all()?.breaks ?? null;
}
