/**
 * 학원·교습소 교습비 공개 파일 받기 (시도교육청이 공공데이터포털에 올린 파일).
 * NEIS 학원 정보에는 학원 교습비가 없어서, 교육청 공개 파일에서 과정별 교습비를 가져온다.
 *
 *   npx tsx scripts/fetch-fee-files.ts            # 없는 것만
 *   npx tsx scripts/fetch-fee-files.ts --refresh
 * 결과: data/raw/fees/<pk>.<확장자>  (원문 그대로) + data/raw/fees/<pk>.meta.json
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { downloadPortalFile } from './fetch-lifelong-files';

/** 공공데이터포털 파일 번호 → 그 파일이 다루는 NEIS 교육청 코드 (확인: 2026-12-15 파일 제목) */
export const FEE_SOURCES: { pk: string; offices: string[] }[] = [
  { pk: '15015227', offices: ['C10'] }, // 부산
  { pk: '15015298', offices: ['N10'] }, // 충남
  { pk: '15016662', offices: ['D10'] }, // 대구
  { pk: '15048352', offices: ['R10'] }, // 경북
  { pk: '15053372', offices: ['P10'] }, // 전북
  { pk: '15106705', offices: ['K10'] }, // 강원
  { pk: '15126426', offices: ['H10'] }, // 울산
  { pk: '15126454', offices: ['Q10', 'F10'] }, // 전남광주
  { pk: '3044325', offices: ['J10'] }, // 경기
  { pk: '3044494', offices: ['T10'] }, // 제주
];

const OUT = join(__dirname, '..', 'data/raw/fees');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  mkdirSync(OUT, { recursive: true });
  const refresh = process.argv.includes('--refresh');
  const only = process.argv.slice(2).filter((a) => /^\d+$/.test(a));
  for (const pk of only.length ? only : FEE_SOURCES.map((x) => x.pk)) {
    if (!refresh && readdirSync(OUT).some((f) => f.startsWith(`${pk}.`) && !f.endsWith('.meta.json'))) {
      console.log(`  ${pk} 이미 받음`);
      continue;
    }
    try {
      const { buf, ext, title, updated, page } = await downloadPortalFile(pk);
      const e = (ext || 'bin').toLowerCase();
      writeFileSync(join(OUT, `${pk}.${e}`), Buffer.from(buf));
      writeFileSync(join(OUT, `${pk}.meta.json`), JSON.stringify({ pk, title, page, portalUpdated: updated, ext: e, bytes: buf.byteLength }));
      console.log(`  ${pk} ${title} · ${e} · ${buf.byteLength}B · 수정일 ${updated}`);
    } catch (err) {
      console.error(`  ${pk} 실패: ${(err as Error).message}`);
      if ((err as any).stop) break;
    }
    await sleep(4000);
  }
}

if (require.main === module) main();
