import type { Institution } from '@/lib/data/lifelong';
import { KIND_LABEL } from '@/lib/data/sources-lifelong';
import { fmtDate } from '@/lib/labels';

export function InstitutionCard({ x }: { x: Institution }) {
  const map = x.address ? `https://map.kakao.com/?q=${encodeURIComponent(x.address)}` : null;
  return (
    <article className="acard icard">
      <header className="acard-head">
        <p className="kicker">{x.region}{x.zone ? ` ${x.zone}` : ''}</p>
        <h3>{x.homepage ? <a href={/^https?:/.test(x.homepage) ? x.homepage : `http://${x.homepage}`} target="_blank" rel="noopener noreferrer">{x.name}</a> : x.name}</h3>
        <div className="row">
          <span className="tag info">{KIND_LABEL[x.kind]}</span>
          {x.kindRaw && x.kindRaw !== KIND_LABEL[x.kind] && <span className="tag">기관 유형(원문): {x.kindRaw}</span>}
          {x.source.asOf && x.source.asOf < '2024-01-01' && <span className="tag warn">! {x.source.asOf.slice(0, 4)}년 자료</span>}
        </div>
      </header>
      <p className="acard-addr sub small">{x.address ?? '주소 미확인'}</p>
      {x.notes.length > 0 && <ul className="plain small inotes">{x.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      <footer className="acard-foot">
        <span className="src">{x.source.title.replace(/_\d{8}$/, '')}{x.source.asOf ? ` · 기준 ${fmtDate(x.source.asOf)}` : ''}</span>
        <span className="row">
          {x.phone && <a className="btn sm" href={`tel:${x.phone.replace(/[^0-9]/g, '')}`}>전화</a>}
          {map && <a className="btn sm" href={map} target="_blank" rel="noopener noreferrer">지도 ↗</a>}
        </span>
      </footer>
    </article>
  );
}
