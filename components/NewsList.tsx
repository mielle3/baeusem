'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { NEWS_CATS, tidy, type NewsCat, type NewsFeed } from '@/lib/news';

/**
 * 교육 소식 목록. 처음에는 빌드 때 받아 둔 목록을 그리고(검색 로봇·느린 연결 대비),
 * 화면이 뜬 뒤 /api/news 에서 최신 목록(30분 캐시)을 받아 바꿔 넣는다.
 */
const fmt = (d: string) => d.slice(5).replace('-', '.');
const timeLabel = (iso: string) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function useLiveNews(initial: NewsFeed): NewsFeed {
  const [feed, setFeed] = useState(initial);
  useEffect(() => {
    let off = false;
    fetch('/api/news')
      .then((r) => (r.ok ? (r.json() as Promise<NewsFeed>) : null))
      // 새로 받은 것과 빌드 때 목록을 합친다
      .then((f) => { if (!off && f?.items?.length && f.fetchedAt > initial.fetchedAt) setFeed({ fetchedAt: f.fetchedAt, items: tidy([...f.items, ...initial.items], 60) }); })
      .catch(() => {});
    return () => { off = true; };
  }, [initial.fetchedAt]);
  return feed;
}

function Row({ i }: { i: NewsFeed['items'][number] }) {
  return (
    <li className="news-row">
      <span className="news-date num">{fmt(i.date)}</span>
      <a href={i.url} target="_blank" rel="noopener noreferrer nofollow" className="news-t">{i.title}<span className="sr-only"> (새 창)</span></a>
      <span className="news-src">{i.source}</span>
    </li>
  );
}

export function NewsList({ initial }: { initial: NewsFeed }) {
  const feed = useLiveNews(initial);
  const [cat, setCat] = useState<NewsCat | 'all'>('all');
  const cats = NEWS_CATS.filter((c) => cat === 'all' || c.id === cat);
  return (
    <>
      <div className="news-bar">
        <div className="seg" role="group" aria-label="주제">
          <button type="button" className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>전체</button>
          {NEWS_CATS.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
        <p className="small sub">{timeLabel(feed.fetchedAt)} 기준 · 30분마다 갱신</p>
      </div>
      {cats.map((c) => {
        const list = feed.items.filter((i) => i.cat === c.id).slice(0, cat === 'all' ? 8 : 60);
        return (
          <section key={c.id} className="news-sec" aria-labelledby={`n-${c.id}`}>
            <header className="news-head">
              <h2 id={`n-${c.id}`}>{c.label}</h2>
              <p className="small sub">{c.note}{c.guide && <> · <Link href={c.guide.href}>{c.guide.label}</Link></>}</p>
            </header>
            {list.length ? <ol className="news-list">{list.map((i) => <Row key={i.id} i={i} />)}</ol> : <p className="sub small">최근 소식이 없습니다.</p>}
            {cat === 'all' && feed.items.filter((i) => i.cat === c.id).length > 8 && <button type="button" className="btn sm ghost" data-ic-end="next" onClick={() => { setCat(c.id); window.scrollTo({ top: 0 }); }}>{c.label} 더 보기</button>}
          </section>
        );
      })}
    </>
  );
}

/** 첫 화면용 최근 소식 몇 건 */
export function NewsLatest({ initial }: { initial: NewsFeed }) {
  const feed = useLiveNews(initial);
  return <ol className="news-list">{feed.items.slice(0, 6).map((i) => <Row key={i.id} i={i} />)}</ol>;
}
