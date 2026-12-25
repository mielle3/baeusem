import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import Link from 'next/link';
import { Prose } from '@/components/Prose';

export const metadata: Metadata = { title: '연령별 교육 안내', description: '영유아부터 어르신까지 연령대별로 배우셈에서 검색할 수 있는 정보와 공식 정보 사이트.' };

const LINKS = {
  preschool: [
    ['유치원알리미 (유치원 정보공시)', 'https://e-childschoolinfo.moe.go.kr'],
    ['어린이집정보공개포털', 'https://info.childcare.go.kr'],
  ],
  school: [['나이스 교육정보 개방포털 (학원·교습소 공개자료)', 'https://open.neis.go.kr']],
  adult: [
    ['고용24 (직업훈련·국민내일배움카드)', 'https://www.work24.go.kr'],
  ],
};

function Links({ items }: { items: string[][] }) {
  return <ul>{items.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a> <span className="src">(새 창)</span></li>)}</ul>;
}

export default function StagesPage() {
  return (
    <Prose before={<SectionTabs section="guide" current="/stages" />} title="나이별 안내" lead="나이마다 찾는 곳이 다릅니다. 이 사이트에서 바로 찾을 수 있는 것과 공식 사이트로 이어 드리는 것을 나눠 적었습니다." updated="2026.11.16">
      <section id="preschool">
        <h2>영유아 (0~7세) <span className="tag">공식 사이트 연결</span></h2>
        <p>어린이집·유치원의 정원, 교사 현황, 평가 결과 등은 아래 공식 공시 사이트에서 확인할 수 있습니다. 이 사이트에서는 아직 어린이집·유치원 자료를 직접 모으지 않습니다.</p>
        <Links items={LINKS.preschool} />
      </section>
      <section id="school">
        <h2>초·중·고 (8~19세) <span className="tag ok">✓ 제공 중</span></h2>
        <p>전국 보습·입시 학원과 교습소의 공개 등록 정보와 신고 교습비를 찾고 비교할 수 있습니다. 시군구별 요약은 <Link href="/regions">지역별 현황</Link>에서 봅니다.</p>
        <Links items={LINKS.school} />
        <p><Link href="/search">학원 찾기</Link></p>
      </section>
      <section id="univ">
        <h2>대학 <span className="tag ok">✓ 제공 중</span></h2>
        <p>4년제 대학의 신입생 충원율, 경쟁률, 중도탈락률을 대학알리미 공시로 비교할 수 있습니다.</p>
        <p><Link href="/universities">대학 정보</Link></p>
      </section>
      <section id="adult">
        <h2>일반 (20세 이상) <span className="tag ok">✓ 제공 중</span></h2>
        <p>전국 평생학습 강좌, 평생교육기관·노인대학·도서관, 대학 공개강의를 이 사이트에서 찾을 수 있습니다. 국비지원 직업훈련은 고용24에서 찾습니다.</p>
        <Links items={LINKS.adult} />
        <p><Link href="/lifelong">평생교육 강좌</Link> · <Link href="/institutions">기관 찾기</Link> · <Link href="/open-lectures">대학 공개강의</Link></p>
      </section>
      <p className="src">외부 링크는 2026. 11. 16. 기준 각 기관 안내 주소입니다.</p>
    </Prose>
  );
}
