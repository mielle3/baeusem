/**
 * Cloudflare Pages Function: GET /api/news — 교육 소식을 운영 중에 새로 받아 준다 (30분 캐시).
 *  - 교육부 보도자료(정책브리핑)·Bing 뉴스: 여기서 바로 받는다
 *  - 구글 뉴스: 구글이 Cloudflare 서버의 요청을 막으므로(503), 정해진 시간마다 다른 곳(GitHub Actions)에서 받아
 *    baeusem-news.pages.dev/news.json 에 올려 둔 것을 합친다 (scripts/fetch-news.ts --publish)
 * 실패하면 502 — 화면은 빌드 때 받아 둔 목록을 그대로 보여 준다.
 */
import { fetchAllNews, tidy, type NewsFeed } from '../../lib/news';

const TTL = 1800;
const GOOGLE_SNAPSHOT = 'https://baeusem-news.pages.dev/news.json';

export const onRequestGet = async (ctx: { request: Request; waitUntil: (p: Promise<unknown>) => void }) => {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(new URL('/api/news?v=5', ctx.request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const [live, snap] = await Promise.all([
    fetchAllNews(new Date(), { google: false }),
    fetch(GOOGLE_SNAPSHOT, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? (r.json() as Promise<NewsFeed>) : null)).catch(() => null),
  ]);
  const items = tidy([...(snap?.items ?? []), ...live.items]);
  if (items.length < 5) return new Response(JSON.stringify({ error: 'upstream' }), { status: 502, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const fetchedAt = snap?.fetchedAt && snap.fetchedAt > live.fetchedAt ? snap.fetchedAt : live.fetchedAt;
  const res = new Response(JSON.stringify({ fetchedAt, googleAt: snap?.fetchedAt ?? null, items }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${TTL}` } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
};
