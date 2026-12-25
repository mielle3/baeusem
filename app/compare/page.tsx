import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { CompareView } from '@/components/CompareView';

export const metadata: Metadata = { title: '학원 비교' };

export default function ComparePage() {
  return (
    <div className="wrap stack">
      <header className="page-head">
        <SectionTabs section="student" current="/compare" />
        <h1>학원 비교</h1>
        <p className="sub">최대 3곳까지 비교할 수 있습니다. 학원마다 비교할 과정을 하나씩 선택하세요.</p>
      </header>
      <CompareView />
    </div>
  );
}
