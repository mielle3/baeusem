import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UnivDept, UnivIndex } from './universities';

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
