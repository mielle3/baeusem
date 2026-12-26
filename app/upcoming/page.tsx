import type { Metadata } from 'next';
import { UpcomingCards } from '@/components/Upcoming';
import { UPCOMING, UPCOMING_ROBOTS } from '@/lib/upcoming';

export const metadata: Metadata = { title: '준비 중인 서비스', robots: UPCOMING_ROBOTS };

export default function UpcomingPage() {
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <p className="kicker">추후 서비스 예정</p>
        <h1>준비 중인 서비스</h1>
        <p className="sub">아래 기능은 준비가 끝나면 차례로 엽니다. 지금은 등록·접수를 받지 않습니다.</p>
      </header>
      <h2 className="sr-only">서비스 목록</h2>
      <UpcomingCards list={UPCOMING} />
    </div>
  );
}
