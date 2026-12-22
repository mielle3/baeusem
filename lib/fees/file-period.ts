import type { Period } from '../data/types';

/** 교육청 교습비 파일의 교습기간 칸('1', '1개월0일', '0개월8일')을 기간으로 읽는다 */
export function filePeriod(v: string | undefined): Period {
  const t = (v ?? '').replace(/\s/g, '');
  if (/^\d+$/.test(t)) return { value: Number(t), unit: 'month' };
  const m = t.match(/^(\d+)개월(\d+)일$/);
  if (!m) return { value: null, unit: 'unknown' };
  const mon = Number(m[1]);
  const day = Number(m[2]);
  if (mon > 0 && day === 0) return { value: mon, unit: 'month' };
  if (mon === 0 && day > 0) return day % 7 === 0 ? { value: day / 7, unit: 'weeks' } : { value: day, unit: 'days' }; // '0개월8일' 같은 단기 과정(2026-12-22 미금컴퓨터보습학원: 8일 과정이 기간 없이 보여 1개월 과정과 겹쳐 보임)
  return { value: null, unit: 'unknown' };
}
