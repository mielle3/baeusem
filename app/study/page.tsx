import Link from 'next/link';
import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { STUDIES } from '@/lib/study';

export const metadata: Metadata = { title: '학습 길잡이: 학년별·과목별로 집에서 확인할 것', description: '학년마다 무엇을 배우고 어디서 자주 막히는지, 집에서 어떻게 확인하는지 교육과정과 연구 자료를 바탕으로 적었습니다. 확인 문제는 A4로 인쇄할 수 있습니다.' };

export default function StudyPage() {
  return (
    <div className="wrap search-page guides-page">
      <header className="page-head">
        <SectionTabs section="guide" current="/study" />
        <h1>학습 길잡이</h1>
        <p className="sub">학년마다 무엇을 배우고 어디서 자주 막히는지, 집에서 어떻게 확인하는지 적었습니다.</p>
      </header>
      <section className="band" aria-labelledby="st-subj">
        <header className="sec-head"><div><h2 id="st-subj">과목별 학습 길잡이</h2></div></header>
        <ol className="alist grid-list">
          {STUDIES.map((x) => (
            <li key={x.slug}>
              <article className="acard gcard">
                <header className="acard-head">
                  <p className="kicker">{x.grade} · {x.subject}</p>
                  <h3><Link href={`/study/${x.slug}`}>{x.title}</Link></h3>
                </header>
                <p className="acard-addr">{x.summary}</p>
                <footer className="acard-foot"><span className="src">{x.units && `단원 ${x.units.length}개 · `}확인 문제 {x.sheet.items.length}개</span><Link className="btn sm" href={`/study/${x.slug}`}>읽기</Link></footer>
              </article>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
