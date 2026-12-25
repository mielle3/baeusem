import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { LifeStageExplorer } from '@/components/LifeStageExplorer';
import { LifelongBand, VocBand, explorerAreas } from '@/components/HomeSections';
import { LinkCards, SIDES, SideGuides, SideTag } from '@/components/SideParts';

export const metadata: Metadata = { title: '일반: 직업기술 학원·자격·평생교육 강좌', description: '직장인과 구직자, 어르신이 다닐 직업기술 학원과 자격 강좌, 외국어 학원, 지자체·도서관의 평생교육 강좌를 지역별로 찾습니다.' };

export default function GeneralPage() {
  return (
    <div className="wrap home side-page">
      <header className="page-head">
        <SectionTabs section="general" current="/general" />
        <h1><SideTag side="general" /></h1>
        <p className="sub">직장인, 구직자, 어르신이 찾는 {SIDES.general.range} 정보입니다.</p>
      </header>
      <VocBand>
        <LinkCards items={[
          { t: '직업능력 강좌', d: '자격증·취업·컴퓨터 활용처럼 공공기관이 여는 강좌', a: '강좌 보기', href: '/lifelong?field=vocational' },
          { t: '국민내일배움카드', d: '국비 직업훈련과 평생교육 강좌의 차이', a: '안내 읽기', href: '/guides/naeil-card-vs-lifelong' },
          { t: '외국어 학원', d: '학생과 직장인이 함께 다니는 어학 학원', a: '지역 고르기', href: '/search?realm=lang' },
          { t: '고시·자격시험 학원', d: '교육청에 인문사회 분야로 등록된 학원', a: '지역 고르기', href: '/search?realm=humanities' },
        ]} />
      </VocBand>
      <LifelongBand />
      <LifeStageExplorer side="general" areas={explorerAreas()} />
      <section className="band on-white" aria-labelledby="sen-h">
        <header className="sec-head"><div><h2 id="sen-h">어르신과 학력 보완</h2></div></header>
        <LinkCards items={[
          { t: '어르신 강좌', d: '공공기관이 어르신 대상으로 여는 강좌', a: '강좌 보기', href: '/lifelong?audience=senior' },
          { t: '노인대학·노인교실', d: '지역별 노인대학과 노인교실', a: '기관 찾기', href: '/institutions?kind=senior_college' },
          { t: '한글 교실', d: '한글을 배우는 성인 문해 강좌', a: '강좌 보기', href: '/lifelong?field=literacy' },
          { t: '학점은행제', d: '학점을 모아 학위를 받는 제도', a: '안내 읽기', href: '/guides/credit-bank' },
        ]} />
      </section>
      <SideGuides side="general" slugs={['naeil-card-vs-lifelong', 'lifelong-voucher', 'public-courses', 'credit-bank', 'refund-rules', 'language-fee', 'senior-college', 'adult-literacy']} />
    </div>
  );
}
