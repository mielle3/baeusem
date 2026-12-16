import { fmtDate } from '@/lib/labels';
import type { ReactNode } from 'react';
export function Prose({ title, lead, updated, before, children }: { title: string; lead?: string; updated?: string; before?: ReactNode; children: ReactNode }) {
  return (
    <div className="wrap">
      <article className="prose stack">
        <header>
          {before}
          <h1>{title}</h1>
          {lead && <p className="sub">{lead}</p>}
          {updated && <p className="src">작성·확인일 {fmtDate(updated)}</p>}
        </header>
        {children}
      </article>
    </div>
  );
}
