import type { Metadata } from 'next';
import Link from 'next/link';
import { NewsList } from '@/components/NewsList';
import type { NewsFeed } from '@/lib/news';
import snapshot from '@/data/news/news.json';
import { GUIDES } from '@/lib/guides';

/** 가장 최근 ‘교육부 발표 정리’ 글 */
const latestDigest = GUIDES.filter((g) => g.group === '교육부 발표 정리').sort((a, b) => b.updated.localeCompare(a.updated))[0];

export const metadata: Metadata = {
  title: '교육 소식: 교육부 발표와 학원·입시·돌봄·평생교육 보도',
  description: '교육부 보도자료와 학원·사교육, 입시, 유아·초등 돌봄, 평생교육 관련 언론 보도를 주제별로 모았습니다. 제목과 언론사만 싣고 원문으로 연결합니다.',
};

export default function NewsPage() {
  return (
    <div className="wrap search-page news-page">
      <header className="page-head">
        <h1>교육 소식</h1>
        <p className="sub">교육부 발표와 학원·입시·돌봄·평생교육 관련 보도를 주제별로 모았습니다. 제목을 누르면 원문(교육부 보도자료 또는 각 언론사 기사)이 새 창으로 열립니다.</p>
      </header>
      {latestDigest && <p className="region-guide-link"><Link className="btn" href={`/guides/${latestDigest.slug}`}>이번 주 교육부 발표에서 학부모가 알아야 할 것</Link></p>}
      <NewsList initial={snapshot as NewsFeed} />
      <section className="home-note" aria-labelledby="news-note">
        <h2 id="news-note">소식 모음 기준</h2>
        <p>교육부 발표는 대한민국 정책브리핑(korea.kr) 보도자료 목록에서 교육부 자료만 가져옵니다. 언론 보도는 구글 뉴스에서 주제별 검색어로 최근 14일 기사를 찾아 제목·언론사·날짜만 표시하며, 기사 본문은 싣지 않습니다. 기사 내용과 의견은 각 언론사의 것이며 배우셈의 판단이 아닙니다. 같은 제목의 기사는 하나만 남깁니다.</p>
        <p className="home-note-links"><Link href="/guides">안내 글</Link><Link href="/guides/read-tuition">교습비 안내</Link><Link href="/guides/refund-rules">환불 기준</Link><Link href="/data-policy">데이터 안내</Link></p>
      </section>
    </div>
  );
}
