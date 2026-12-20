import type { Metadata } from 'next';
import { ConnectTabs, UpcomingDetail } from '@/components/Upcoming';
import { upcomingById, UPCOMING_ROBOTS } from '@/lib/upcoming';

export const metadata: Metadata = { title: '교육자 찾기: 추후 서비스 예정', robots: UPCOMING_ROBOTS };

export default function Page() {
  return <><div className="wrap connect-top"><ConnectTabs current="educators" /></div><UpcomingDetail u={upcomingById('educators')} /></>;
}
