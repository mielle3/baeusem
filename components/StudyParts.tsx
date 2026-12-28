'use client';

import { Fragment } from 'react';
import type { StudyFigure } from '@/lib/study';

/** 글 속 {1/3} → 세로 분수. 읽기 프로그램에는 ‘3분의 1’로 들린다 */
export function Fr({ t }: { t: string }) {
  return <>{t.split(/(\{\d+\/\d+\})/).map((x, i) => {
    const m = /^\{(\d+)\/(\d+)\}$/.exec(x);
    return m ? <span key={i} className="frac" role="img" aria-label={`${m[2]}분의 ${m[1]}`}><span>{m[1]}</span><span>{m[2]}</span></span> : <Fragment key={i}>{x}</Fragment>;
  })}</>;
}

/** 전체 또는 문제지만 인쇄 */
export function PrintButtons({ sheet: sheetLabel = '문제지만 인쇄' }: { sheet?: string }) {
  const run = (sheet: boolean) => {
    const el = document.documentElement;
    if (sheet) el.dataset.print = 'sheet';
    window.addEventListener('afterprint', () => delete el.dataset.print, { once: true });
    window.print();
  };
  return (
    <p className="row study-print no-print">
      <button type="button" className="btn sm" onClick={() => run(false)}>전체 인쇄</button>
      <button type="button" className="btn sm" onClick={() => run(true)}>{sheetLabel}</button>
    </p>
  );
}

const W = 600;
export function StudyFig(f: StudyFigure & { caption: string }) {
  return (
    <figure className="study-fig">
      {f.kind === 'strips' ? (
        <svg viewBox={`0 0 ${W + 90} ${f.rows.length * 43}`} role="img" aria-label={`길이가 같은 띠 그림: ${f.rows.map((r) => `${r.cells}칸 가운데 ${r.on}칸을 칠한 ${r.label}`).join(', ')}`}>
          {f.rows.map((r, y) => (
            <g key={y} transform={`translate(1 ${y * 43 + 1})`}>
              {Array.from({ length: r.cells }, (_, i) => <rect key={i} x={(W / r.cells) * i} y={0} width={W / r.cells} height={34} className={i < r.on ? 'sf-cell on' : 'sf-cell'} />)}
              <text x={W + 12} y={26}>{r.label}</text>
            </g>
          ))}
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W + 60} 70`} role="img" aria-label="0과 1 사이의 줄에 4분의 1, 2분의 1, 4분의 3을 찍은 그림">
          <line x1={30} x2={W + 30} y1={22} y2={22} className="sf-axis" />
          {[0, 0.25, 0.5, 0.75, 1].map((v, i) => (
            <g key={v}>
              <line x1={30 + W * v} x2={30 + W * v} y1={12} y2={32} className="sf-axis" />
              {i > 0 && i < 4 && <circle cx={30 + W * v} cy={22} r={6} className="sf-dot" />}
              <text x={30 + W * v} y={58} textAnchor="middle">{['0', '1/4', '1/2', '3/4', '1'][i]}</text>
            </g>
          ))}
        </svg>
      )}
      <figcaption>{f.caption}</figcaption>
    </figure>
  );
}
