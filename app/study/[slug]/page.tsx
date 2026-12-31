import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Ad } from '@/components/Ad';
import { Fr, PrintButtons, StudyFig } from '@/components/StudyParts';
import { fmtDate } from '@/lib/labels';
import { STUDIES, studyBySlug, unitHref, type StudyUnit } from '@/lib/study';

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const s = studyBySlug((await params).slug);
  return s ? { title: s.title, description: s.summary } : { title: '글을 찾을 수 없음' };
}

export function generateStaticParams() {
  return STUDIES.map((s) => ({ slug: s.slug }));
}

const UnitLinks = ({ names }: { names: string[] }) => <>{names.map((n, i) => { const h = unitHref(n); return <span key={n}>{i > 0 && ', '}{h ? <Link href={h}>{n}</Link> : n}</span>; })}</>;

/** 단원 하나: 다섯 칸을 늘 같은 순서로 */
function Unit({ u, n, dated }: { u: StudyUnit; n: number; dated: boolean }) {
  return (
    <section id={`u${n}`} className="unit">
      <h3>{n}. {u.name}</h3>
      <dl>
        <div><dt>배우는 것</dt><dd><Fr t={u.learn} /></dd></div>
        <div><dt>막히는 곳</dt><dd><Fr t={u.stuck} /></dd></div>
        <div><dt>공부하는 법</dt><dd><Fr t={u.how} />{u.fig && <StudyFig {...u.fig} />}</dd></div>
        <div><dt>{dated ? '학교 평가' : '확인할 것'}</dt><dd>{dated && `${u.when}. `}{u.test}</dd></div>
        <div><dt>앞 단원</dt><dd><UnitLinks names={u.prev} /></dd></div>
        <div><dt>다음 단원</dt><dd><UnitLinks names={u.next} /></dd></div>
      </dl>
    </section>
  );
}

export default async function StudyArticle({ params }: { params: P }) {
  const s = studyBySlug((await params).slug);
  if (!s) notFound();
  const url = `https://baeusem.com/study/${s.slug}`;
  const sections = s.sections ?? [];
  const units = s.units ?? [];
  const terms = [...new Set(units.map((u) => u.term))];
  const dated = s.unitPlan?.dated ?? true;
  const review = s.sheet.review ?? units.map((u, i) => ({ nums: `${i + 1}번`, where: `${u.name}. 막히면 ${u.prev.join(', ')}` }));
  const toc = [
    ...sections.map((x, i) => ({ id: `s${i + 1}`, h: x.h })),
    ...units.map((u, i) => ({ id: `u${i + 1}`, h: `${i + 1}. ${u.name}` })),
    { id: 'sheet', h: s.sheet.title }, { id: 'answer', h: '정답과 다시 볼 곳' }, { id: 'src', h: '근거 자료' },
  ];
  return (
    <div className="wrap guide-article study">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: s.title, description: s.summary, datePublished: s.updated, dateModified: s.updated, inLanguage: 'ko-KR', author: { '@type': 'Organization', name: '배우셈' }, publisher: { '@type': 'Organization', name: '배우셈', url: 'https://baeusem.com' }, mainEntityOfPage: url }).replace(/</g, '\\u003c') }} />
      <div className="guide-layout">
        <article className="prose">
          <header>
            <p className="print-only print-mast"><span>배우셈 학습 길잡이</span><span>{s.grade} {s.subject}</span></p>
            <p className="kicker"><Link href="/study">학습 길잡이</Link> · {s.grade} · {s.subject}</p>
            <h1>{s.title}</h1>
            <p className="small sub">배우셈 운영자 · {fmtDate(s.updated)}<span className="print-only"> · baeusem.com/study/{s.slug}</span></p>
            <PrintButtons />
            {s.lead.map((t) => <p key={t}>{t}</p>)}
          </header>
          {units.length > 0 && (
            <section>
              <h2>{dated ? '단원과 평가 시기' : '단원과 수업 시간'}</h2>
              <div className="unit-map">
                {terms.map((t) => (
                  <div key={t}>
                    <h3>{t}</h3>
                    <ul>{units.map((u, i) => u.term === t && <li key={u.name}><a href={`#u${i + 1}`}>{i + 1}. {u.name}</a><span>{u.when}</span></li>)}</ul>
                  </div>
                ))}
              </div>
              {s.unitPlan && <p className="small sub">{s.unitPlan.note}</p>}
            </section>
          )}
          {terms.map((t) => (
            <section key={t} className="term">
              <h2>{t}</h2>
              {units.map((u, i) => u.term === t && <Unit key={u.name} u={u} n={i + 1} dated={dated} />)}
            </section>
          ))}
          {sections.map((x, i) => (
            <section key={x.h} id={`s${i + 1}`}>
              <h2><Fr t={x.h} /></h2>
              {x.p?.map((t) => <p key={t}><Fr t={t} /></p>)}
              {x.table && (
                <table className="study-table">
                  <thead><tr>{x.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
                  <tbody>{x.table.rows.map((r) => <tr key={r.join()}><td>{r[0]}</td><th scope="row">{r[1]}</th><td>{r[2]}</td></tr>)}</tbody>
                </table>
              )}
              {x.steps?.map((t) => <div key={t.h} className="study-step"><h3>{t.h}</h3><p><Fr t={t.p} /></p></div>)}
              {x.fig && <StudyFig {...x.fig} />}
              {x.after?.map((t) => <p key={t}><Fr t={t} /></p>)}
            </section>
          ))}
          <section id="sheet" className="study-sheet">
            <h2>{s.sheet.title}</h2>
            <p className="sheet-name print-only"><span>이름</span><span>날짜</span></p>
            <p className="small sub">{s.sheet.note}</p>
            <ol>{s.sheet.items.map((x) => <li key={x.q}><Fr t={x.q} /></li>)}</ol>
          </section>
          <section id="answer" className="study-answer">
            <h2>정답과 다시 볼 곳</h2>
            <ol>{s.sheet.items.map((x) => <li key={x.q}><Fr t={x.a} /></li>)}</ol>
            <table className="study-table">
              <thead><tr><th scope="col">틀린 문제</th><th scope="col">다시 볼 곳</th></tr></thead>
              <tbody>{review.map((r) => <tr key={r.nums}><td>{r.nums}</td><th scope="row">{r.where}</th></tr>)}</tbody>
            </table>
          </section>
          <section id="src" className="study-src">
            <h2>근거 자료</h2>
            <ul>{s.sources.map((x) => <li key={x.label}>{x.url ? <a href={x.url} target={x.url.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{x.label}</a> : x.label}</li>)}</ul>
            <p className="small sub">교사가 쓴 글이 아니라 위 자료를 바탕으로 정리한 글입니다.{units.length > 0 && ' 쪽수를 적은 내용은 그 자료에서 옮겼고, 나머지 막히는 곳과 공부하는 법은 단원 내용을 보고 배우셈이 적었습니다.'} 확인 문제는 배우셈이 만들었고, 학력을 진단하는 검사가 아닙니다.</p>
          </section>
          <section className="no-print">
            <h2>이어서 볼 것</h2>
            <p className="row">{s.related.map((r) => <Link key={r.href} className="btn sm" href={r.href}>{r.label}</Link>)}</p>
          </section>
        </article>
        <nav className="guide-toc" aria-label="이 글의 차례">
          <p className="guide-toc-h">이 글의 차례</p>
          <ol>{toc.map((x) => <li key={x.id}><a href={`#${x.id}`}><Fr t={x.h} /></a></li>)}</ol>
        </nav>
      </div>
      <Ad />
    </div>
  );
}
