import type { Metadata } from 'next';
import { Prose } from '@/components/Prose';
import { ExampleTag } from '@/components/ExampleTag';
import { siteConfig } from '@/lib/config';
import { fmtDate } from '@/lib/labels';

export const metadata: Metadata = { title: '이용 안내', description: '배우셈 이용 시 알아 둘 점: 자료의 성격, 책임 범위, 광고 표시.' };

export default function Terms() {
  return (
    <Prose title="이용 안내" updated="2026.11.17">
      <ul>
        <li>이 서비스는 공개 자료를 정리해 보여 주는 민간 안내 서비스이며, 교육청·지자체·학원과 관계가 없습니다.</li>
        <li>교습비·과정·강좌 정보는 자료 기준일 시점의 자료입니다. 등록·신청 전 반드시 학원·운영기관에 직접 확인해 주세요.</li>
        <li>지역별 현황의 수치는 공개 자료로 계산한 참고값이며, 실제 수강료와 다를 수 있습니다.</li>
        <li>학원의 수업 품질이나 성적 향상을 보증하거나 순위를 매기지 않습니다.</li>
        <li>안내 글은 일반 정보이며 법률 자문이 아닙니다.</li>
        <li>광고를 싣는 경우 ‘광고’로 표시하고 목록과 섞지 않습니다.</li>
        <li>기기에 저장한 기록은 이용자가 관리합니다. 브라우저 데이터를 지우면 사라질 수 있으니 백업 파일을 내보내 두세요.</li>
      </ul>
      <p className="small sub">시행일 {fmtDate(siteConfig.policyEffectiveDate)} <ExampleTag on={siteConfig.example.policyEffectiveDate} /></p>
    </Prose>
  );
}
