import Link from 'next/link';
import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { GUIDES, GUIDE_GROUPS, guideSides, guidesFor, type Side } from '@/lib/guides';
import { SIDES, SideTag } from '@/components/SideParts';

export const metadata: Metadata = { title: '안내 글: 교습비·환불·상담·평생교육', description: '학원 교습비·환불 기준, 첫 상담 질문, 평생학습 강좌·노인대학·학점은행제 안내.' };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function GuidesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const side = (['student', 'general'] as Side[]).find((x) => x === sp.side);
  const list = side ? guidesFor(side) : GUIDES;
  return (
    <div className="wrap search-page guides-page">
      <header className="page-head">
        <SectionTabs section="guide" current="/guides" />
        <h1>교육 안내</h1>
        <p className="sub">교습비, 환불 기준, 상담 질문, 평생교육 제도를 근거 법령·자료와 함께 정리했습니다.</p>
        <nav className="seg side-seg" aria-label="읽는 사람">
          <Link href="/guides" aria-current={side ? undefined : 'page'}>전체</Link>
          {(Object.keys(SIDES) as Side[]).map((k) => <Link key={k} href={`/guides?side=${k}`} aria-current={side === k ? 'page' : undefined}>{SIDES[k].label}</Link>)}
        </nav>
      </header>
      {GUIDE_GROUPS.filter((g) => list.some((x) => x.group === g)).map((g, gi) => (
        <section key={g} className="band" aria-labelledby={`g-${gi}`}>
          <header className="sec-head"><div><h2 id={`g-${gi}`}>{g}</h2></div></header>
          <ol className="alist grid-list">
            {list.filter((x) => x.group === g).map((x) => (
              <li key={x.slug}>
                <article className="acard gcard">
                  <header className="acard-head">
                    <p className="kicker">{!side && guideSides(x).map((k) => <SideTag key={k} side={k} />)}{x.for}</p>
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
