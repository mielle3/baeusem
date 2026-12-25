import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { LifeStageExplorer } from '@/components/LifeStageExplorer';
import { SchoolBand, explorerAreas } from '@/components/HomeSections';
import { LinkCards, SIDES, SideGuides, SideTag } from '@/components/SideParts';
import { STUDIES } from '@/lib/study';

export const metadata: Metadata = { title: '학생: 학원비·학교·학습 길잡이·대학 정보', description: '유아부터 고등학생, 대학 지원까지 학년별 학원 수와 신고 교습비, 학교 일정과 급식, 과목별 학습 길잡이, 대학 충원율과 경쟁률을 찾습니다.' };

export default function StudentPage() {
  return (
    <div className="wrap home side-page">
      <header className="page-head">
        <SectionTabs section="student" current="/student" />
        <h1><SideTag side="student" /></h1>
        <p className="sub">{SIDES.student.range} 학생과 보호자가 찾는 학원, 학교, 대학 정보입니다.</p>
      </header>
      <LifeStageExplorer side="student" areas={explorerAreas()} />
      <SchoolBand />
      <section className="band on-white" aria-labelledby="std-h">
        <header className="sec-head"><div><h2 id="std-h">학습 길잡이</h2><p className="sub small">학년마다 무엇을 배우고 어디서 자주 막히는지, 집에서 어떻게 확인하는지 적었습니다.</p></div></header>
        <LinkCards items={STUDIES.map((x) => ({ t: `${x.grade} ${x.subject}`, d: x.title, a: '읽기', href: `/study/${x.slug}` }))} />
      </section>
      <section className="band on-green" aria-labelledby="uni-h">
        <header className="sec-head"><div><h2 id="uni-h">대학</h2><p className="sub small">대학알리미 공시로 대학을 비교하고, 정시 일정을 확인합니다.</p></div></header>
        <LinkCards items={[
          { t: '대학 비교', d: '4년제 대학의 신입생 충원율, 경쟁률, 중도탈락률', a: '대학 보기', href: '/universities' },
          { t: '정시 원서접수', d: '2027학년도 접수 기간과 군별 일정, 지원 전 확인할 것', a: '일정 보기', href: '/guides/jeongsi-2027' },
          { t: '대학 공개강의', d: '대학이 누구나 들을 수 있게 공개한 강의', a: '강의 찾기', href: '/open-lectures' },
          { t: '교육 소식', d: '교육부 발표와 입시·학교 보도', a: '소식 보기', href: '/news' },
        ]} />
      </section>
      <SideGuides side="student" slugs={['read-tuition', 'refund-rules', 'first-consult', 'first-hagwon-elementary', 'middle-school-naesin', 'high-school-courses', 'grade-fee', 'hagwon-hours-by-region']} />
    </div>
  );
}
