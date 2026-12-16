import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// 간격 원칙(docs/COPY_GUIDE.md 「간격」): margin·padding·gap은 눈금(--s0~--s7)만 쓴다.
// 예외는 기능 값뿐: 1px 이하 선 맞춤, 선택 칸 화살표·아이콘 자리, 비교 막대 높이, 체크 상자 글줄 맞춤, 스크롤 위치.
const EXEMPT = /select|pill-sel|scroll-margin|cmp-dock|data-ic-end|\.sr-only|input|\.checklist input/;

describe('간격 눈금', () => {
  it('app/globals.css의 margin·padding·gap에 눈금 밖 값이 없다', () => {
    const css = readFileSync(join(__dirname, '../../app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const bad: string[] = [];
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1]!.trim();
      if (EXEMPT.test(sel)) continue;
      for (const d of m[2]!.matchAll(/\b(?:margin|padding)(?:-(?:top|bottom|left|right))?\s*:\s*([^;]+)|\b(?:row-|column-)?gap\s*:\s*([^;]+)/g)) {
        const val = (d[1] ?? d[2])!;
        for (const v of val.match(/-?\d*\.?\d+(?:rem|px|em)\b/g) ?? []) {
          const px = parseFloat(v) * (v.endsWith('rem') ? 16 : 1);
          if (v.endsWith('px') && Math.abs(px) <= 1) continue;
          bad.push(`${sel.slice(0, 40)} → ${v}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
