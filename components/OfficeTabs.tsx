'use client';

import { Children, useEffect, useState, type ReactNode } from 'react';

/** 지역별 현황: 17개 시·도를 탭으로 나눠 한 번에 한 곳만 보여 준다 (주소 끝 #서울 처럼 열 수 있음) */
export function OfficeTabs({ labels, children }: { labels: string[]; children: ReactNode }) {
  const panels = Children.toArray(children);
  const [i, setI] = useState(0);
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    const k = labels.indexOf(h);
    if (k >= 0) setI(k);
  }, [labels]);
  const pick = (k: number) => {
    setI(k);
    window.history.replaceState(null, '', `#${encodeURIComponent(labels[k]!)}`);
  };
  return (
    <>
      <div className="office-tabs" role="tablist" aria-label="시·도">
        {labels.map((l, k) => (
          <button key={l} type="button" role="tab" id={`otab-${k}`} aria-selected={k === i} aria-controls={`opanel-${k}`} tabIndex={k === i ? 0 : -1} onClick={() => pick(k)}
            onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); const n = (i + d + labels.length) % labels.length; pick(n); document.getElementById(`otab-${n}`)?.focus(); } }}>
            {l}
          </button>
        ))}
      </div>
      {panels.map((p, k) => <div key={k} role="tabpanel" id={`opanel-${k}`} aria-labelledby={`otab-${k}`} hidden={k !== i}>{p}</div>)}
    </>
  );
}
