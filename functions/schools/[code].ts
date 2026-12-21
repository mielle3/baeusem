/**
 * Cloudflare Pages Function: GET /schools/:code — 초·중·고 학교 쪽을 내용이 담긴 HTML로 그려 보낸다(검색 노출용).
 * 자료는 빌드가 만든 묶음(data/s/<번호>.json), 틀은 school.html. 없는 학교는 404.html. 학원 상세(functions/academies/[id].ts)와 같은 방식.
 */
import { SCHOOL_CODE, renderSchoolPage, schoolBucket, type SchoolBucket, type SchoolListRow } from '../../lib/school-page.mjs';

type Env = { ASSETS: { fetch: (r: Request | string) => Promise<Response> }; CF_PAGES_COMMIT_SHA?: string };

const SITE = 'https://baeusem.com';
const BRAND = '배우셈';
const TTL = 86400;

export const onRequestGet = async (ctx: { request: Request; env: Env; params: { code: string }; waitUntil: (p: Promise<unknown>) => void }) => {
  const code = decodeURIComponent(String(ctx.params.code));
  const asset = (p: string) => ctx.env.ASSETS.fetch(new URL(p, ctx.request.url).toString());
  const notFound = async () => new Response(await (await asset('/404')).text(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (!SCHOOL_CODE.test(code)) return notFound();
  const cache = (caches as unknown as { default: Cache }).default;
  // 캐시 열쇠에 배포 판(커밋)을 넣는다: 새로 배포하면 옛 화면을 내보내지 않는다
  const key = new Request(new URL(`/schools/${code}?ssr=${ctx.env.CF_PAGES_COMMIT_SHA ?? 'dev'}`, ctx.request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const [bucketRes, shellRes] = await Promise.all([asset(`/data/s/${schoolBucket(code)}.json`), asset('/school')]);
  const b = bucketRes.ok ? ((await bucketRes.json()) as SchoolBucket) : null;
  const s = b?.s[code];
  if (!b || !s || !shellRes.ok) return notFound();
  // 같은 동네 학교 목록 (없어도 쪽은 그린다)
  const sibRes = s.region ? await asset(`/data/sr/${s.region}.json`) : null;
  const siblings = sibRes?.ok ? ((await sibRes.json()) as SchoolListRow[]) : null;
  const html = renderSchoolPage(await shellRes.text(), s, s.region ? b.areas[s.region] : null, b.nation, { siteUrl: SITE, brand: BRAND, fetchedAt: b.at, siblings, schedAt: b.schedAt, mealsAt: b.mealsAt });
  const res = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${TTL}` } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
};

/** 검색 로봇이 HEAD로 먼저 확인해도 같은 답(상태·헤더)을 준다 */
export const onRequestHead = async (ctx: Parameters<typeof onRequestGet>[0]) => {
  const res = await onRequestGet(ctx);
  return new Response(null, { status: res.status, headers: res.headers });
};
