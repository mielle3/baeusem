import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UnivDept, UnivHistoryFile, UnivIndex, UnivScholarshipFile } from './universities';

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

let schCache: UnivScholarshipFile | null | undefined;
/** data/processed/univ-scholarship.json (scripts/ingest-univ-scholarship.ts). 없으면 null */
export async function getUnivScholarship(): Promise<UnivScholarshipFile | null> {
  if (schCache !== undefined && process.env.NODE_ENV === 'production') return schCache;
  const p = join(process.cwd(), 'data/processed/univ-scholarship.json');
  schCache = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
  return schCache ?? null;
}

let histCache: UnivHistoryFile | null | undefined;
/** data/processed/univ-history.json (scripts/fetch-univ-history.ts). 없으면 null */
export async function getUnivHistory(): Promise<UnivHistoryFile | null> {
  if (histCache !== undefined && process.env.NODE_ENV === 'production') return histCache;
  const p = join(process.cwd(), 'data/processed/univ-history.json');
  histCache = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
  return histCache ?? null;
}
