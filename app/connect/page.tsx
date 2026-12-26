import { fmtDate } from '@/lib/labels';
import Link from 'next/link';
import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { HELP_CHANNELS, HELP_TOPICS } from '@/lib/connect/public-help';
import { ConnectTabs } from '@/components/Upcoming';

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  return { title: '공공 교육 상담 안내', description: '대입·진로·청소년·학부모·다문화·특수교육·장학·직업훈련 공공 상담 기관의 전화번호·운영시간·온라인 상담 안내.' };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function ConnectPage({ searchParams }: { searchParams: SP }) {
  const topic = one((await searchParams).topic);
  const list = HELP_CHANNELS.filter((c) => !topic || c.topic === topic);
  const tel = (p: string) => p.replace(/[^0-9]/g, '').slice(0, 11);
  return (
    <div className="wrap search-page connect-page">
      <header className="page-head">
        <SectionTabs section="guide" current="/connect" />
        <ConnectTabs current="public" />
        <h1>공공 교육 상담 안내</h1>
        <p className="sub">배우셈은 상담을 직접 하지 않습니다. 정부·교육청이 운영하는 무료 상담 기관을 안내합니다.</p>
      </header>
      <nav className="kind-keys seven" aria-label="상담 주제">
        {HELP_TOPICS.map((t) => (
          <Link key={t} href={topic === t ? '/connect' : `/connect?topic=${encodeURIComponent(t)}`} className="kind-key" aria-current={topic === t ? 'page' : undefined}>
            <span>{t}</span><span className="num">{HELP_CHANNELS.filter((c) => c.topic === t).length}곳</span>
          </Link>
        ))}
      </nav>
      <h2 className="sr-only">상담 기관</h2>
      <ol className="alist grid-list help-list">
        {list.map((c) => (
          <li key={c.id}>
            <article className="acard hcard">
              <header className="acard-head">
                <p className="kicker">{c.topic} · {c.org}</p>
                <h3>{c.name}</h3>
              </header>
              <div className="hcard-body">
                <p className="hwhat">{c.what}</p>
                <dl className="pmeta small">
                  <div><dt>이용</dt><dd>{c.who}</dd></div>
                  {c.phone && <div><dt>전화</dt><dd className="num"><strong>{c.phone}</strong></dd></div>}
                  {c.hours && <div><dt>시간</dt><dd>{c.hours}</dd></div>}
                  {c.howToFind && <div><dt>찾는 법</dt><dd>{c.howToFind}</dd></div>}
                  {c.note && <div><dt>참고</dt><dd>{c.note}</dd></div>}
                </dl>
              </div>
              <footer className="acard-foot">
                <span className="src">확인 {fmtDate(c.checked)} · <a href={c.sources[0]!.url} target="_blank" rel="noopener noreferrer">출처</a>{c.sources.length > 1 ? ` 외 ${c.sources.length - 1}` : ''}</span>
                <span className="row">
                  {c.phone && /^\d/.test(c.phone) && <a className="btn sm" href={`tel:${tel(c.phone)}`}>전화</a>}
                  {c.online && <a className="btn sm" href={c.online.url} target="_blank" rel="noopener noreferrer" title={c.online.label}>누리집 ↗</a>}
                </span>
              </footer>
            </article>
          </li>
        ))}
      </ol>
      <section className="band" aria-labelledby="inside-h">
        <header className="sec-head"><div><h2 id="inside-h">배우셈에서 검색</h2><p className="sub small">기관 목록과 수치는 공공 자료를 옮긴 것입니다.</p></div></header>
        <div className="aud-keys inside-keys">
          <Link href="/regions"><span>우리 동네 학원 숫자</span><span className="num">지역별 현황</span></Link>
          <Link href="/institutions?kind=senior_college"><span>노인대학·노인교실</span><span className="num">교육기관</span></Link>
          <Link href="/institutions?kind=literacy"><span>성인 한글(문해) 교육기관</span><span className="num">교육기관</span></Link>
          <Link href="/institutions?kind=lifelong_center"><span>평생학습관·진흥원</span><span className="num">교육기관</span></Link>
          <Link href="/lifelong"><span>운영 중인 공공 강좌</span><span className="num">평생교육 강좌</span></Link>
          <Link href="/guides"><span>교습비·환불 등 안내 글</span><span className="num">안내 글</span></Link>
        </div>
      </section>
      <aside className="notice info small page-note">
        전화번호·운영 시간은 {fmtDate(HELP_CHANNELS[0]!.checked)}에 공개 자료로 확인했으며 바뀔 수 있습니다. 연락 전에 각 기관 누리집에서 한 번 더 확인해 주세요. 이 목록은 광고가 아니며, 기관과 이 사이트는 관계가 없습니다.
      </aside>
    </div>
  );
}
