import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import Link from 'next/link';
import { Prose } from '@/components/Prose';

export const metadata: Metadata = { title: '학원 고르는 법: 상담 전 확인 목록', description: '학원 상담 전에 확인할 비용·수업 조건 목록과 비교할 때 볼 항목.' };

const groups: { title: string; items: string[] }[] = [
  { title: '비용', items: ['교습비가 적용되는 기간이 1개월인지, 4주인지, 회차·학기 단위인지', '같은 기간 동안 수업은 몇 번, 한 번에 몇 분인지 (시간당 교습비 계산에 필요)', '교재비·재료비·차량비·모의고사비가 따로 드는지, 필수인지 선택인지', '중간에 그만두거나 결석할 때 환불·보강은 어떻게 하는지', '할인이 있다면 조건과 기간이 무엇인지'] },
  { title: '수업', items: ['반 인원과 레벨 나누는 방법 (레벨테스트 여부)', '숙제량과 확인 방식', '진도 성향: 선행 위주인지, 현행·복습 위주인지', '담당 선생님이 바뀌는 경우가 있는지'] },
  { title: '소통·생활', items: ['보호자에게 학습 상황을 언제, 어떻게 알려 주는지', '수업 시간표가 학교·다른 학원 일정과 겹치지 않는지', '이동 거리와 귀가 방법'] },
];

export default function GuidePage() {
  return (
    <Prose before={<SectionTabs section="guide" current="/guide" />} title="학원 고르는 법" lead="상담 전에 이 목록을 들고 가면 비교가 쉬워집니다. 학원마다 같은 질문을 하고, 들은 답은 ‘학습 기록 → 상담 기록’에 적어 두세요." updated="2026.11.16">
      <p className="notice info">이 목록은 운영자가 만든 일반 확인 항목이며, 특정 학원의 좋고 나쁨을 판단하는 기준이 아닙니다.</p>
      {groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <ul className="checklist">
            {g.items.map((i, n) => <li key={i}><input type="checkbox" id={`${g.title}-${n}`} /><label htmlFor={`${g.title}-${n}`}>{i}</label></li>)}
          </ul>
        </section>
      ))}
      <section>
        <h2>3곳을 비교할 때</h2>
        <ol>
          <li>같은 학년대·같은 과목의 과정끼리 비교합니다.</li>
          <li>적용 기간이 다르면 금액을 바로 비교하지 말고, 같은 기간의 총 수업시간으로 시간당 교습비를 봅니다.</li>
          <li>공개된 신고 교습비와 상담에서 들은 견적을 구분합니다.</li>
          <li>가격 차이를 수업 품질 차이로 단정하지 않습니다.</li>
        </ol>
      </section>
      <div className="row no-print"><Link className="btn primary" href="/search">학원 찾기</Link><Link className="btn my" href="/my?tab=consult">상담 기록하기</Link></div>
    </Prose>
  );
}
