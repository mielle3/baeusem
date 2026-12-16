import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/static/pretendard-dynamic-subset.css';
import './globals.css';
import { siteConfig } from '@/lib/config';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';

export const metadata: Metadata = {
  title: { default: `${siteConfig.brandName} · 우리 동네 학원비 비교와 평생교육 찾기`, template: `%s | ${siteConfig.brandName}` },
  description: '교육청에 신고된 학원 교습비를 동네·과목·학년별로 비교하고, 평생교육 강좌와 대학 정보를 찾을 수 있습니다. 회원가입 없이 무료로 이용하세요.',
  // 공개 전: 모든 페이지 noindex (INDEXING_ENABLED=true 로만 해제)
  robots: siteConfig.indexing ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#1F5C45' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600;700&display=swap" />
        {/* 애드센스: 게시자 ID가 있으면 사이트 소유 확인용 메타, 광고 스위치가 켜지면 광고 스크립트 */}
        {siteConfig.adsenseClient && <meta name="google-adsense-account" content={siteConfig.adsenseClient} />}
        {siteConfig.adsenseClient && siteConfig.adsEnabled && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${siteConfig.adsenseClient}`} crossOrigin="anonymous" />}
      </head>
      <body>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
