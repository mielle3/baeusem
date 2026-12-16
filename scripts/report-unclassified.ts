/**
 * 분야를 정하지 못한 강좌 검토 목록 → docs/review/unclassified-courses.csv
 * 운영자가 ‘제안 분야’ 칸을 채워 주면 lib/data/lifelong.ts 분야 규칙에 반영한다.
 *   npx tsx scripts/report-unclassified.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Program } from '../lib/data/lifelong';

const ROOT = join(__dirname, '..');
const { programs } = JSON.parse(readFileSync(join(ROOT, 'data/processed/lifelong/programs.json'), 'utf8')) as { programs: Program[] };
const unknown = programs.filter((p) => p.field === 'unknown');
// 같은 강좌명은 묶어서 건수로
const by = new Map<string, { n: number; current: number; org: string; target: string; content: string }>();
for (const p of unknown) {
  const k = p.title.replace(/\s+/g, ' ').trim();
  const e = by.get(k) ?? { n: 0, current: 0, org: p.org ?? '', target: p.targetRaw ?? '', content: (p.content ?? '').slice(0, 80) };
  e.n++;
  if (p.status !== 'ended') e.current++;
  by.set(k, e);
}
const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
const lines = ['강좌명,건수,지금 들을 수 있는 건수,운영기관(예),대상(예),강좌내용(앞 80자),제안 분야'];
for (const [k, e] of [...by.entries()].sort((a, b) => b[1].current - a[1].current || b[1].n - a[1].n)) lines.push([k, e.n, e.current, e.org, e.target, e.content, ''].map(q).join(','));
mkdirSync(join(ROOT, 'docs/review'), { recursive: true });
writeFileSync(join(ROOT, 'docs/review/unclassified-courses.csv'), '﻿' + lines.join('\n'));
console.log(`분류 안 됨 ${unknown.length.toLocaleString()}개 → 강좌명 ${by.size.toLocaleString()}종 · docs/review/unclassified-courses.csv`);
