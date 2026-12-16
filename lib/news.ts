/**
 * 교육 소식 수집 (빌드 때 scripts/fetch-news.ts, 운영 중에는 functions/api/news.ts 가 같은 코드를 쓴다).
 *  - 교육부 보도자료: 대한민국 정책브리핑(korea.kr) 보도자료 목록에서 교육부만
 *  - 언론 보도: 구글 뉴스 RSS 검색 (주제별 검색어, 최근 14일)
 * 저작권: 기사 본문·요약은 가져오지 않는다. 제목·언론사·날짜·원문 주소만 싣고 원문으로 보낸다.
 * Node(빌드)와 Cloudflare Workers(운영) 둘 다에서 돌도록 fetch·정규식만 쓴다 (경로 별칭·Node 모듈 금지).
 */

export type NewsCat = 'moe' | 'hagwon' | 'admission' | 'child' | 'lifelong';
export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  /** YYYY-MM-DD (한국 시각) */
  date: string;
  cat: NewsCat;
}
export interface NewsFeed {
  fetchedAt: string;
  items: NewsItem[];
}

export const NEWS_CATS: { id: NewsCat; label: string; note: string; queries: string[]; guide?: { href: string; label: string } }[] = [
  { id: 'moe', label: '교육부 발표', note: '교육부 보도자료 (대한민국 정책브리핑)', queries: [] },
  { id: 'hagwon', label: '학원·사교육', note: '교습비·사교육비·학원 점검 관련 보도', queries: ['학원 교습비', '사교육비', '학원 점검 교육청'], guide: { href: '/guide', label: '학원 고르는 법' } },
  { id: 'admission', label: '입시·학교', note: '수능·대입·고교학점제 관련 보도', queries: ['수능 대입', '고교학점제', '대입 전형 발표'], guide: { href: '/universities', label: '대학 비교' } },
  { id: 'child', label: '유아·초등·돌봄', note: '늘봄학교·유보통합·초등 돌봄 관련 보도', queries: ['늘봄학교', '유보통합', '초등 돌봄 교실'], guide: { href: '/stages', label: '나이별 안내' } },
  { id: 'lifelong', label: '평생교육', note: '평생학습·노인교육·성인 학습 관련 보도', queries: ['평생교육 강좌', '평생학습관', '노인대학 시니어 교육'], guide: { href: '/lifelong', label: '평생교육 강좌 찾기' } },
];

const PER_CAT = 30;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; baeusem-news/1.0; +https://baeusem.com/about)' };

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&(middot|nbsp|hellip|lsquo|rsquo|ldquo|rdquo|bull|ndash|mdash);/g, (_, n: string) => ({ middot: '·', nbsp: ' ', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', ndash: '–', mdash: '—' })[n] ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&(middot|nbsp|hellip|lsquo|rsquo|ldquo|rdquo);/g, (_, n: string) => ({ middot: '·', nbsp: ' ', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' })[n] ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const tag = (xml: string, name: string) => decode(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
/** 한국 시각 날짜 */
export const kstDate = (d: Date) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
/** 같은 기사를 여러 언론사가 낸 경우 묶기 위한 제목 열쇠 */
const titleKey = (t: string) => t.replace(/\[[^\]]*\]|\([^)]*\)|[^가-힣A-Za-z0-9]/g, '').slice(0, 24);
function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

async function get(url: string, tries = 3): Promise<string> {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) });
      if (r.ok) return await r.text();
      if (r.status === 503 || r.status === 429 || r.status === 403) return ''; // 막힘: 다시 시도해도 같음
    } catch {
      /* 다시 시도 */
    }
    await new Promise((r) => setTimeout(r, 1200 * (i + 1)));
  }
  return '';
}

/** 정책브리핑 보도자료 중 교육부 (부처 코드 A00002) */
export async function fetchMoe(): Promise<NewsItem[]> {
  const html = await get('https://www.korea.kr/briefing/pressReleaseList.do?repCodeType=%EC%A0%95%EB%B6%80%EB%B6%80%EC%B2%98&repCode=A00002');
  const out: NewsItem[] = [];
  for (const m of html.matchAll(/<a href="\/briefing\/pressReleaseView\.do\?newsId=(\d+)[^"]*">\s*<span class="text">\s*<strong>([\s\S]*?)<\/strong>[\s\S]*?<span class="source">\s*<span>([^<]+)<\/span>\s*<span>([^<]+)<\/span>/g)) {
    const [, id, title, date, dept] = m;
    if (!id || !title || !/교육부/.test(dept ?? '')) continue;
    out.push({ id: `moe-${id}`, title: decode(title), source: '교육부', url: `https://www.korea.kr/briefing/pressReleaseView.do?newsId=${id}`, date: (date ?? '').trim().replace(/\./g, '-'), cat: 'moe' });
  }
  return out;
}

/** 구글 뉴스 RSS 검색 한 번 */
export async function fetchGoogle(query: string, cat: NewsCat): Promise<NewsItem[]> {
  const xml = await get(`https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:14d`)}&hl=ko&gl=KR&ceid=KR:ko`);
  const out: NewsItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1]!;
    const source = tag(it, 'source');
    let title = tag(it, 'title');
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const url = tag(it, 'link');
    const pub = new Date(tag(it, 'pubDate'));
    if (!title || !url.startsWith('https://') || Number.isNaN(pub.getTime())) continue;
    out.push({ id: `g-${hash(url)}`, title, source: source || '언론 보도', url, date: kstDate(pub), cat });
  }
  return out;
}

/** Bing 뉴스 RSS 검색 (구글이 Cloudflare 서버 요청을 막을 때 대신 쓴다). 링크는 원문 기사 주소로 바로 */
export async function fetchBing(query: string, cat: NewsCat): Promise<NewsItem[]> {
  const xml = await get(`https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setmkt=ko-KR&setlang=ko`);
  const out: NewsItem[] = [];
  const since = Date.now() - 14 * 864e5;
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1]!;
    const title = tag(it, 'title');
    const link = tag(it, 'link');
    const direct = link.match(/[?&]url=([^&]+)/)?.[1];
    const url = direct ? decodeURIComponent(direct) : link;
    const pub = new Date(tag(it, 'pubDate'));
    const source = tag(it, 'News:Source');
    if (!title || !/^https?:\/\//.test(url) || Number.isNaN(pub.getTime()) || pub.getTime() < since) continue;
    out.push({ id: `b-${hash(url)}`, title, source: source || '언론 보도', url: url.replace(/^http:/, 'https:'), date: kstDate(pub), cat });
  }
  return out;
}

/** 검색어 하나: 구글 뉴스, 결과가 없으면 Bing 뉴스 */
async function fetchQuery(query: string, cat: NewsCat, google = true): Promise<NewsItem[]> {
  const g = google ? await fetchGoogle(query, cat).catch(() => []) : [];
  return g.length ? g : fetchBing(query, cat).catch(() => []);
}

/** 모든 출처를 받아 주제별로 정리 (최신순, 같은 제목 중복 제거, 주제당 PER_CAT건) */
/** google: false — 구글이 막는 환경(Cloudflare 서버)에서는 바로 Bing으로 */
export async function fetchAllNews(now = new Date(), opts: { google?: boolean } = {}): Promise<NewsFeed> {
  const jobs: Promise<NewsItem[]>[] = [fetchMoe()];
  for (const c of NEWS_CATS) for (const q of c.queries) jobs.push(fetchQuery(q, c.id, opts.google !== false));
  const all = (await Promise.all(jobs.map((j) => j.catch(() => [] as NewsItem[])))).flat();
  return { fetchedAt: now.toISOString(), items: tidy(all) };
}

/** 정렬·중복 제거·주제당 개수 제한 (이전 자료와 합칠 때도 쓴다) */
/** 이미 저장된 제목에 남은 문자 참조(&#x27; &quot; 등)를 글자로 */
const fixTitle = (t: string) => (/&(#x?[0-9a-f]+|quot|apos|amp|lt|gt);/i.test(t) ? decode(t) : t);

export function tidy(items: NewsItem[], perCat = PER_CAT): NewsItem[] {
  const seenId = new Set<string>();
  const seenTitle = new Set<string>();
  const count: Partial<Record<NewsCat, number>> = {};
  const sorted = items.map((it) => ({ ...it, title: fixTitle(it.title) })).sort((a, b) => b.date.localeCompare(a.date) || (a.cat === 'moe' ? -1 : 0));
  const out: NewsItem[] = [];
  for (const it of sorted) {
    const k = titleKey(it.title);
    if (seenId.has(it.id) || (k.length >= 8 && seenTitle.has(k))) continue;
    if ((count[it.cat] ?? 0) >= perCat) continue;
    seenId.add(it.id);
    if (k.length >= 8) seenTitle.add(k);
    count[it.cat] = (count[it.cat] ?? 0) + 1;
    out.push(it);
  }
  return out;
}
