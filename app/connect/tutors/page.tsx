import type { Metadata } from 'next';
import { ConnectTabs, UpcomingDetail } from '@/components/Upcoming';
import { upcomingById, UPCOMING_ROBOTS } from '@/lib/upcoming';

export const metadata: Metadata = { title: '대학생 교습 연결: 추후 서비스 예정', robots: UPCOMING_ROBOTS };

export default function Page() {
  return <><div className="wrap connect-top"><ConnectTabs current="tutors" /></div><UpcomingDetail u={upcomingById('tutors')} /></>;
}
