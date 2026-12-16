/**
 * Cloudflare Pages Function: POST /api/correction — 상세 쪽의 정정 요청을 운영자 텔레그램으로 보낸다.
 *  - 봇 열쇠: Pages 비밀값 TELEGRAM_BOT_TOKEN (저장소에 두지 않음). 대화방 번호: lib/correction.mjs TELEGRAM_CHAT_ID
 *  - 성공 → /correction-sent, 실패(열쇠 없음·텔레그램 오류) → /correction-failed (메일로 보내는 길 안내)
 *  - 자동 입력 거르기: 숨은 칸(website)이 채워지면 보낸 척만 한다. 같은 곳에서 1분에 한 번.
 * GET /api/correction?setup=1 — 대화방 번호가 비어 있을 때만, 봇에 /start 를 보낸 대화방 번호를 알려 준다(한 번 쓰고 코드에 적음).
 */
import { TELEGRAM_CHAT_ID, FIELDS } from '../../lib/correction.mjs';

type Env = { TELEGRAM_BOT_TOKEN?: string };
type Ctx = { request: Request; env: Env };

const go = (req: Request, path: string) => Response.redirect(new URL(path, req.url).toString(), 303);
const clip = (v: FormDataEntryValue | null, n: number) => String(v ?? '').replace(/\s+$/g, '').slice(0, n);

export const onRequestPost = async ({ request, env }: Ctx) => {
  const f = await request.formData().catch(() => null);
  if (!f) return go(request, '/correction-failed');
  if (clip(f.get('website'), 200)) return go(request, '/correction-sent');
  const body = clip(f.get('body'), 1500);
  if (body.trim().length < 5) return go(request, '/correction-failed');
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token || !TELEGRAM_CHAT_ID) return go(request, '/correction-failed');

  const ip = request.headers.get('cf-connecting-ip') ?? 'x';
  const cache = (caches as unknown as { default: Cache }).default;
  const rl = new Request(`https://rl.baeusem.internal/correction/${encodeURIComponent(ip)}`);
  if (await cache.match(rl)) return go(request, '/correction-failed');

  const allFields: string[] = [...FIELDS.academy, ...FIELDS.univ];
  const field = allFields.includes(clip(f.get('field'), 20)) ? clip(f.get('field'), 20) : '기타';
  const url = clip(f.get('url'), 300);
  const text = [
    `[정정 요청] ${clip(f.get('name'), 100)} (${clip(f.get('id'), 40)})`,
    `항목: ${field}`,
    url.startsWith('https://baeusem.com/') ? url : '',
    '',
    body,
    '',
    `연락처: ${clip(f.get('contact'), 100) || '(없음)'}`,
  ].filter((l, i) => l !== '' || i > 2).join('\n');
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!r?.ok) return go(request, '/correction-failed');
  await cache.put(rl, new Response('1', { headers: { 'cache-control': 'max-age=60' } }));
  return go(request, '/correction-sent');
};

export const onRequestGet = async ({ request, env }: Ctx) => {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (new URL(request.url).searchParams.get('setup') !== '1') return json({ error: 'post only' }, 405);
  if (TELEGRAM_CHAT_ID) return json({ ready: true });
  if (!env.TELEGRAM_BOT_TOKEN) return json({ ready: false, token: false });
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getUpdates`, { signal: AbortSignal.timeout(8000) }).catch(() => null);
  const d = r?.ok ? ((await r.json()) as { result?: { message?: { chat?: { id: number; type: string } } }[] }) : null;
  const chats = [...new Set((d?.result ?? []).map((u) => u.message?.chat).filter((c) => c?.type === 'private').map((c) => String(c!.id)))];
  return json({ ready: false, token: true, chats });
};
