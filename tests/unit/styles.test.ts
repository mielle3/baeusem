import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 스타일 재발 점검 (2026-11-29, 땜질하지 않고 원인부터 고친다)
 * - 화면 코드에 고정값 인라인 스타일을 넣지 않는다. 값이 자료에 따라 바뀌는 것(막대 너비 등)만 허용한다.
 * - globals.css는 !important를 쓰지 않고, 같은 선택자를 두 번 정의하지 않는다.
 */
const root = join(__dirname, '../..');
function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else if (p.endsWith('.tsx')) out.push(p);
  }
  return out;
}
/** 광고 코드(구글 애드센스가 정한 표기)는 예외 */
const ALLOWED_FILES = new Set(['components/AdSlot.tsx']);

describe('스타일 규칙', () => {
  // 허브 COMMON_RULES 18번(2026-12-26). 표·숫자 칸의 2px 윗선은 COPY_GUIDE가 정한 표 선이라 이름으로만 허용한다
  it('굵은 왼쪽·위 강조선이 없다', () => {
    const css = readFileSync(join(root, 'app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const TABLE_RULE = ['.table-wrap', '.univ-table, .dept-table, .trend-table, .sch-table', '.figures'];
    const bad: string[] = [];
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1]!.trim().replace(/\s+/g, ' ');
      if (/border-(left|right|inline-start|inline-end): *([2-9]|\d\d)[\d.]*px (?!solid transparent)/.test(m[2]!) && !/::(before|after)/.test(sel)) bad.push(sel);
      if (/border-top: *([2-9]|\d\d)[\d.]*px/.test(m[2]!) && !TABLE_RULE.includes(sel)) bad.push(sel);
      if (/inset -?[2-9][\d.]*(px)? 0 0/.test(m[2]!)) bad.push(sel);
    }
    expect(bad).toEqual([]);
  });

  it('화면 코드에 고정값 인라인 스타일이 없다', () => {
    const bad: string[] = [];
    for (const f of [...files(join(root, 'app')), ...files(join(root, 'components'))]) {
      const rel = relative(root, f);
      if (ALLOWED_FILES.has(rel)) continue;
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        for (const m of line.matchAll(/style=\{\{([^}]*)\}\}/g)) {
          // 자료로 계산한 값(템플릿 문자열·변수)만 허용
          if (!/\$\{|:\s*[a-zA-Z_][\w.]*\s*(\?|[,}]|$)|`/.test(m[1]!)) bad.push(`${rel}:${i + 1} ${m[0]}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });

  it('globals.css에 !important와 같은 선택자 중복이 없다', () => {
    const css = readFileSync(join(root, 'app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css.includes('!important')).toBe(false);
    // 화면 폭별 구간(@media) 밖의 최상위 규칙만 비교한다
    const top = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    const seen = new Map<string, number>();
    const dup: string[] = [];
    for (const m of top.matchAll(/(^|\})\s*([^{}@]+?)\s*\{/g)) {
      const sel = m[2]!.replace(/\s+/g, ' ').trim();
      if (seen.has(sel)) dup.push(sel);
      seen.set(sel, 1);
    }
    expect(dup).toEqual([]);
  });
});
