import type { Metadata } from 'next';
import { UpcomingDetail } from '@/components/Upcoming';
import { upcomingById, UPCOMING_ROBOTS } from '@/lib/upcoming';

export const metadata: Metadata = { title: '가족 공유: 추후 서비스 예정', robots: UPCOMING_ROBOTS };

export default function Page() {
  return <UpcomingDetail u={upcomingById('sync')} />;
}
