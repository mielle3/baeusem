/**
 * Cloudflare Pages Function: POST /api/correction — 상세 쪽의 정정 요청을 메일 Worker(lib/correction.mjs MAIL_WORKER)로 넘긴다.
 *  - Pages 도메인에서는 Worker 경로가 Pages보다 먼저 돌지 않아(2026-12-18 확인) 여기서 받아 넘긴다. 메일 보내기는 Worker(workers/mail)가 한다.
 *  - 자동 입력 거르기: 숨은 칸(website)이 채워지면 보낸 척만 한다. 같은 곳에서 1분에 한 번.
 *  - Worker의 답(303 → /correction-sent 또는 /correction-failed)을 그대로 돌려준다. Worker에 닿지 못하면 /correction-failed(메일 주소 안내).
 */
import { MAIL_WORKER } from '../../lib/correction.mjs';

const go = (req: Request, path: string) => Response.redirect(new URL(path, req.url).toString(), 303);

export const onRequestPost = async ({ request }: { request: Request }) => {
  const f = await request.formData().catch(() => null);
  if (!f) return go(request, '/correction-failed');
  if (String(f.get('website') ?? '').trim()) return go(request, '/correction-sent');

  const ip = request.headers.get('cf-connecting-ip') ?? 'x';
  const cache = (caches as unknown as { default: Cache }).default;
  const rl = new Request(`https://rl.baeusem.internal/correction/${encodeURIComponent(ip)}`);
  if (await cache.match(rl)) return go(request, '/correction-failed');

  const r = await fetch(MAIL_WORKER, { method: 'POST', body: f, redirect: 'manual', signal: AbortSignal.timeout(10000) }).catch(() => null);
  const to = r && r.status === 303 ? r.headers.get('location') : null;
  if (!to) return go(request, '/correction-failed');
  if (to.endsWith('/correction-sent')) await cache.put(rl, new Response('1', { headers: { 'cache-control': 'max-age=60' } }));
  return Response.redirect(to, 303);
};

/** GET /api/correction?setup=1 — 텔레그램 대화방 번호 확인(Worker setup으로 넘김) */
export const onRequestGet = async ({ request }: { request: Request }) => {
  if (new URL(request.url).searchParams.get('setup') !== '1') return new Response('post only', { status: 405 });
  const r = await fetch(`${MAIL_WORKER}?setup=1`, { signal: AbortSignal.timeout(10000) }).catch(() => null);
  return new Response(r ? await r.text() : '{"error":"worker"}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};
