import { fmtDate } from '@/lib/labels';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { GUIDES, guideBySlug } from '@/lib/guides';
import { Ad } from '@/components/Ad';

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  return g ? { title: g.title, description: g.summary } : { title: '글을 찾을 수 없음' };
}

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export default async function GuidePage({ params }: { params: P }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const same = GUIDES.filter((x) => x.group === g.group && x.slug !== g.slug).slice(0, 3);
  return (
    <div className="wrap guide-article">
      {/* 검색엔진용 글 정보 (구조화 데이터) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.summary, datePublished: g.updated, dateModified: g.updated, inLanguage: 'ko-KR', author: { '@type': 'Organization', name: '배우셈' }, publisher: { '@type': 'Organization', name: '배우셈', url: 'https://baeusem.com' }, mainEntityOfPage: `https://baeusem.com/guides/${g.slug}` }).replace(/</g, '\\u003c') }} />
      <div className="guide-layout">
      <article className="prose">
        <header>
          <p className="kicker"><Link href="/guides">안내 글</Link> · {g.group} · {g.for}</p>
          <h1>{g.title}</h1>
          <p className="lead sub">{g.summary}</p>
          <p className="small sub">작성 {fmtDate(g.updated)} · 배우셈 운영자 · 일반 안내(법률 자문 아님)</p>
        </header>
        {g.sections.map((s, i) => (
          <section key={s.h} id={`s${i + 1}`}>
            <h2>{s.h}</h2>
            {s.p?.map((t) => <p key={t}>{t}</p>)}
            {s.ul && <ul>{s.ul.map((t) => <li key={t}>{t}</li>)}</ul>}
            {s.ol && <ol>{s.ol.map((t) => <li key={t}>{t}</li>)}</ol>}
          </section>
        ))}
        <section>
          <h2>근거와 더 알아보기</h2>
          <ul>
            {g.sources.map((s) => (
              <li key={s.label}>{s.url ? <a href={s.url} target={s.url.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{s.label}</a> : s.label}{s.check && <>{' '}<span className="tag warn">원문 재확인 필요</span></>}</li>
            ))}
          </ul>
        </section>
        {g.related.length > 0 && (
          <section>
            <h2>이 사이트에서 이어 보기</h2>
            <p className="row">{g.related.map((r) => <Link key={r.href} className="btn sm" href={r.href}>{r.label}</Link>)}</p>
          </section>
        )}
      </article>
      <nav className="guide-toc" aria-label="이 글의 차례">
        <p className="guide-toc-h">이 글의 차례</p>
        <ol>{g.sections.map((s, i) => <li key={s.h}><a href={`#s${i + 1}`}>{s.h}</a></li>)}</ol>
      </nav>
      </div>
      <Ad />
      {same.length > 0 && (
        <aside className="band" aria-label="같은 주제의 글">
          <header className="sec-head"><div><h2>같은 주제의 글</h2></div></header>
          <ol className="alist grid-list">
            {same.map((x) => (
              <li key={x.slug}><article className="acard gcard"><header className="acard-head"><p className="kicker">{x.for}</p><h3><Link href={`/guides/${x.slug}`}>{x.title}</Link></h3></header><p className="acard-addr">{x.summary}</p></article></li>
            ))}
          </ol>
        </aside>
      )}
    </div>
  );
}
