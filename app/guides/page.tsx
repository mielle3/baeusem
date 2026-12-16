import Link from 'next/link';
import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { GUIDES, GUIDE_GROUPS } from '@/lib/guides';

export const metadata: Metadata = { title: '안내 글: 교습비·환불·상담·평생교육', description: '학원 교습비·환불 기준, 첫 상담 질문, 평생학습 강좌·노인대학·학점은행제 안내.' };

export default function GuidesPage() {
  return (
    <div className="wrap search-page guides-page">
      <header className="page-head">
        <SectionTabs section="guide" current="/guides" />
        <h1>교육 안내</h1>
        <p className="sub">교습비, 환불 기준, 상담 질문, 평생교육 제도를 근거 법령·자료와 함께 정리했습니다.</p>
      </header>
      {GUIDE_GROUPS.map((g, gi) => (
        <section key={g} className="band" aria-labelledby={`g-${gi}`}>
          <header className="sec-head"><div><h2 id={`g-${gi}`}>{g}</h2></div></header>
          <ol className="alist grid-list">
            {GUIDES.filter((x) => x.group === g).map((x) => (
              <li key={x.slug}>
                <article className="acard gcard">
                  <header className="acard-head">
                    <p className="kicker">{x.for}</p>
                    <h3><Link href={`/guides/${x.slug}`}>{x.title}</Link></h3>
                  </header>
                  <p className="acard-addr">{x.summary}</p>
                  <footer className="acard-foot"><span className="src">{x.sections.length}개 항목</span><Link className="btn sm" href={`/guides/${x.slug}`}>읽기</Link></footer>
                </article>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="small sub page-note">체크리스트로 보려면 <Link href="/guide">학원 선택 체크리스트</Link>를 여세요.</p>
    </div>
  );
}
