import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UnivDept, UnivGalleryFile, UnivHistoryFile, UnivIndex, UnivScholarshipFile } from './universities';

const dir = () => join(process.cwd(), 'data/processed/universities');
let cache: UnivIndex | null | undefined;
/** data/processed/universities/index.json. 없으면 null */
export async function getUnivIndex(): Promise<UnivIndex | null> {
  if (cache !== undefined && process.env.NODE_ENV === 'production') return cache;
  try {
    cache = JSON.parse(readFileSync(join(dir(), 'index.json'), 'utf8'));
  } catch {
    cache = null;
  }
  return cache ?? null;
}
export async function getUnivDepts(code: string): Promise<UnivDept[] | null> {
  if (!/^\d+$/.test(code)) return null;
  const p = join(dir(), `${code}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

/** 대학 코드 → 학과 이름들 (목록의 학과 이름 찾기용). 없으면 null */
export async function getUnivDeptNames(): Promise<Record<string, string[]> | null> {
  const p = join(dir(), 'dept-names.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

// universities/ 폴더 밖의 보탬 자료 (대학 자료 갱신이 그 폴더를 통째로 다시 만들기 때문). 없으면 null
const extraCache = new Map<string, unknown>();
function readExtra<T>(file: string): T | null {
  if (extraCache.has(file) && process.env.NODE_ENV === 'production') return extraCache.get(file) as T | null;
  const p = join(process.cwd(), 'data/processed', file);
  const v = existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as T) : null;
  extraCache.set(file, v);
  return v;
}
/** scripts/ingest-univ-scholarship.ts */
export const getUnivScholarship = async () => readExtra<UnivScholarshipFile>('univ-scholarship.json');
/** scripts/fetch-univ-history.ts */
export const getUnivHistory = async () => readExtra<UnivHistoryFile>('univ-history.json');
/** scripts/fetch-univ-gallery.ts */
export const getUnivGallery = async () => readExtra<UnivGalleryFile>('univ-gallery.json');
