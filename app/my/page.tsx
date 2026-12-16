import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { MyApp } from '@/components/my/MyApp';
import { UpcomingTag } from '@/components/Upcoming';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = { title: '학습 기록' };

export default function MyPage() {
  return (
    <div className="wrap stack">
      <header className="page-head">
        <h1>학습 기록</h1>
        <p className="sub">시간표, 상담 내용, 월 교육비, 성장 일기를 아이별로 기록합니다. 보호자 본인의 기록은 ‘나의 학습 기록’에 남길 수 있습니다.</p>
        {siteConfig.showUpcoming ? (
          <p className="small"><UpcomingTag /> <Link href="/my/sync">가족 공유</Link>를 준비하고 있습니다. 휴대폰·PC에서 같이 보려면 아래 ‘저장 위치’에서 구글 드라이브를 고르세요.</p>
        ) : (
          <p className="small">휴대폰·PC에서 같이 보려면 아래 ‘저장 위치’에서 구글 드라이브를 고르세요.</p>
        )}
      </header>
      <Suspense fallback={<p className="sub">불러오는 중…</p>}><MyApp /></Suspense>
    </div>
  );
}
