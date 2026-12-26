import Link from 'next/link';
import { MoreLink, shownCount } from '@/components/MoreLink';
import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { getLectureCatalog, searchLectures } from '@/lib/data/lifelong-repo';
import { fmtDate, fmtDateTime } from '@/lib/labels';

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  return { title: '대학 공개강의: 무료 온라인 강의', description: '국내 대학이 무료로 공개한 온라인 강의(KOCW)를 학문 분야와 대학별로 찾아볼 수 있습니다.' };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | undefined) => (v ?? 0).toLocaleString('ko-KR');
const ymd = (v: string | null) => (v && /^\d{8}$/.test(v) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6)}` : v);

export default async function OpenLecturesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = { category: one(sp.category), sub: one(sp.sub), q: one(sp.q) };
  const cat = getLectureCatalog();
  const { results, total, needCategory } = await searchLectures(q);
  const subs = cat?.categories.find((c) => c.name === q.category)?.subcategories ?? [];
  const href = (o: Record<string, string>) => `/open-lectures?${new URLSearchParams(Object.entries(o).filter(([, v]) => v))}`;
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <SectionTabs section="general" current="/open-lectures" />
        <h1>대학 공개강의</h1>
        <p className="sub">대학이 공개한 무료 강의 영상(KOCW)입니다. 대부분 회원가입 없이 볼 수 있습니다.</p>
      </header>
      {!cat ? (
        <div className="empty"><p><strong>공개강의 자료가 아직 없습니다.</strong></p></div>
      ) : (
        <>
          <nav className="kind-keys seven" aria-label="분야">
            {cat.categories.map((c) => (
              <Link key={c.name} href={href({ category: c.name, q: q.q })} className="kind-key" aria-current={q.category === c.name ? 'page' : undefined}><span>{c.name}</span><span className="num">{n(c.count)}</span></Link>
            ))}
          </nav>
          <form method="get" className="filter-bar lect-bar" role="search" aria-label="강의 조건">
            <input type="hidden" name="category" value={q.category} />
            <div className="field"><label htmlFor="sub">세부 분야</label>
              <select id="sub" name="sub" defaultValue={q.sub} disabled={!subs.length}><option value="">전체</option>{subs.map((s) => <option key={s.name} value={s.name}>{s.name} ({n(s.count)})</option>)}</select>
            </div>
            <div className="field grow"><label htmlFor="q">강의명·대학·교수</label><input id="q" name="q" defaultValue={q.q} placeholder="예: 심리학, 미적분, 한국사" /></div>
            <button className="btn primary fb-go" type="submit">찾기</button>
          </form>
          <div className="search-meta"><p className="small sub">{needCategory ? `대학 ${n(cat.universities)}곳의 강의 ${n(cat.total)}개가 있습니다. 분야를 고르거나 검색어를 넣어 주세요.` : <>조건에 맞는 강의 <strong className="num">{n(total)}</strong>개 · 최근 등록순</>}</p></div>
          {needCategory && (
            <section className="note-box" aria-label="이용 안내">
              <h2>이용 방법</h2>
              <ul>
                <li>위 분야를 누르면 최근 등록된 강의부터 보입니다. 세부 분야로 한 번 더 좁힐 수 있습니다.</li>
                <li>강의명·대학·교수 이름으로 바로 찾을 수도 있습니다. 예: ‘한국사’, ‘미적분’.</li>
                <li>강의 영상은 KOCW(한국교육학술정보원 대학공개강의 서비스)에서 재생됩니다. 이 사이트는 목록과 바로가기만 정리합니다.</li>
                <li>학점이 필요하면 <Link href="/institutions?kind=credit_bank">학점은행제 교육기관</Link>을, 동네에서 직접 배우려면 <Link href="/lifelong">강좌 찾기</Link>를 보세요.</li>
              </ul>
            </section>
          )}
          {!needCategory && (results.length === 0 ? (
            <div className="empty"><p><strong>조건에 맞는 강의가 없습니다.</strong></p><Link className="btn" href="/open-lectures">조건 초기화</Link></div>
          ) : (
            <><h2 className="sr-only">강의 목록</h2><ol className="alist grid-list">
              {results.slice(0, shownCount(sp, results.length)).map((l) => (
                <li key={l.id}>
                  <article className="acard lcard">
                    <header className="acard-head">
                      <p className="kicker">{l.category}{l.subcategory ? ` · ${l.subcategory}` : ''}</p>
                      <h3>{l.url ? <a href={l.url} target="_blank" rel="noopener noreferrer">{l.title}</a> : l.title}</h3>
                      <p className="small sub">{[l.university, l.professor && `${l.professor} 교수`, l.term].filter(Boolean).join(' · ')}</p>
                    </header>
                    {l.description && <p className="acard-addr small">{l.description}</p>}
                    <footer className="acard-foot">
                      <span className="src">등록 {fmtDate(ymd(l.registered))}</span>
                      {l.url && <a className="btn sm" href={l.url} target="_blank" rel="noopener noreferrer">강의 보기 ↗</a>}
                    </footer>
                  </article>
                </li>
              ))}
            </ol><MoreLink path="/open-lectures" sp={sp} shown={shownCount(sp, results.length)} available={results.length} total={total} unit="개" /></>
          ))}
          <aside className="notice info small page-note">
            출처: <a href={cat.meta.page} target="_blank" rel="noopener noreferrer">{cat.meta.source}</a> · 받은 시각 {fmtDateTime(cat.meta.fetchedAt)} · 전체 {n(cat.meta.sourceTotal)}건
          </aside>
        </>
      )}
    </div>
  );
}
