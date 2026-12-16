/**
 * 학교·학원 그림 목록 (data/processed/images.json). 그림이 들어오면 화면이 이 목록 하나만 보고 붙인다.
 *   univ:    학교코드 → 그림 (scripts/fetch-univ-images.ts)
 *   academy: 학원 id → 그림 (학원이 보낸 사진 등. 파일은 preview/static/img/academy/<id>.jpg, 출처·허락을 적어 넣는다)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { EntityImage, ImageRegistry } from '../lib/images';

export type { EntityImage };
const FILE = join(__dirname, '..', 'data/processed/images.json');

export function readImages(): ImageRegistry {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { univ: {}, academy: {} };
}
export function writeImages(r: ImageRegistry) {
  writeFileSync(FILE, JSON.stringify({ univ: r.univ ?? {}, academy: r.academy ?? {} }, null, 1) + '\n');
}
