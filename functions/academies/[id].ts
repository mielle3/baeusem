/**
 * Cloudflare Pages Function: GET /academies/:id — 학원 상세를 내용이 담긴 HTML로 그려 보낸다(검색 노출용).
 * 자료는 빌드가 만든 묶음(data/a/<번호>.json), 틀은 academy.html. 없는 학원은 404.html.
 */
import { bucketOf, renderAcademyPage } from '../../lib/academy-page.mjs';

type Env = { ASSETS: { fetch: (r: Request | string) => Promise<Response> }; CF_PAGES_COMMIT_SHA?: string };
type Academy = { id: string; zone?: string; [k: string]: unknown };

const SITE = 'https://baeusem.com';
const BRAND = '배우셈';
const TTL = 86400;

export const onRequestGet = async (ctx: { request: Request; env: Env; params: { id: string }; waitUntil: (p: Promise<unknown>) => void }) => {
  const id = decodeURIComponent(String(ctx.params.id));
  const cache = (caches as unknown as { default: Cache }).default;
  // 캐시 열쇠에 배포 판(커밋)을 넣는다: 새로 배포하면 옛 화면을 하루 동안 내보내지 않는다 (12/15 정정 단추가 배포 뒤에도 안 보임)
  const ver = ctx.env.CF_PAGES_COMMIT_SHA ?? 'dev';
  const key = new Request(new URL(`/academies/${encodeURIComponent(id)}?ssr=${ver}`, ctx.request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const asset = (p: string) => ctx.env.ASSETS.fetch(new URL(p, ctx.request.url).toString());
  const [bucketRes, shellRes] = await Promise.all([asset(`/data/a/${bucketOf(id)}.json`), asset('/academy')]);
  const bucket = bucketRes.ok ? ((await bucketRes.json()) as Record<string, [Academy, string | null, unknown?]>) : {};
  const hitRow = bucket[id];
  if (!hitRow || !shellRes.ok) {
    const nf = await asset('/404');
    return new Response(await nf.text(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  const [a, regionId, image] = hitRow;
  // 가까운 학교: 그 시군구 학교 목록(빌드가 만든 data/sr). 없으면 그 칸만 빠진다
  const srRes = regionId ? await asset(`/data/sr/${regionId}.json`) : null;
  const schools = srRes?.ok ? ((await srRes.json()) as [string, string, string, string, string?][]) : null;
  const html = renderAcademyPage(await shellRes.text(), a, { siteUrl: SITE, brand: BRAND, regionId, image, schools });
  const res = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${TTL}` } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
};

/** 검색 로봇이 HEAD로 먼저 확인해도 같은 답(상태·헤더)을 준다 */
export const onRequestHead = async (ctx: Parameters<typeof onRequestGet>[0]) => {
  const res = await onRequestGet(ctx);
  return new Response(null, { status: res.status, headers: res.headers });
};
