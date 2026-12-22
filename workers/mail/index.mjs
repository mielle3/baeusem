/**
 * 배우셈 정정 요청 Worker: 텔레그램(주, 2026-12-19 호규상 "텔레그램으로 오게", "메일은 잘 확인 안해") + 메일(기록용, 2026-12-18)
 *  - 학원·대학 상세의 정정 요청 칸(lib/correction.mjs correctionFormHtml) → Pages 함수 /api/correction(1분 제한)
 *    → 이 Worker(mail.baeusem.com, lib/correction.mjs MAIL_WORKER) → 텔레그램 봇(비밀값 TELEGRAM_BOT_TOKEN, 대화방 lib/correction.mjs TELEGRAM_CHAT_ID)
 *      + Cloudflare 메일 보내기(send_email, 비밀값 MAIL_TO). 둘 중 하나라도 가면 보냄으로 본다.
 *  - GET ?setup=1 — 대화방 번호가 비어 있을 때만, 봇에 /start 를 보낸 대화방 번호를 알려 준다(한 번 쓰고 코드에 적음)
 *  - Pages 도메인에서는 Worker 경로(route)가 Pages보다 먼저 돌지 않아(2026-12-18 확인: route 배포 뒤에도 Pages가 405) 함수가 넘겨 준다
 *  - 받는 주소는 저장소에 두지 않는다: 배포할 때 Email Routing의 확인된 받는 주소를 읽어 MAIL_TO 값으로 넣는다(deploy-site.yml)
 *  - 광고 판정(lib/correction.mjs classifyCorrection): 이상한 광고는 보낸 척만(/correction-sent, x-baeusem-result: filtered),
 *    돈이 될 수 있는 광고·제휴 문의는 '[배우셈 광고·제휴 문의]'로 표시해 알림(2026-12-22 호규상 "이상한 광고인지 네가 판단해")
 *  - 성공 → /correction-sent, 실패 → /correction-failed(메일 주소 안내)
 */
import { EmailMessage } from 'cloudflare:email';
import { FIELDS, TELEGRAM_CHAT_ID, classifyCorrection } from '../../lib/correction.mjs';

const FROM = 'noreply@baeusem.com';
const go = (_req, path, result = '') => {
  const r = Response.redirect(`https://baeusem.com${path}`, 303);
  if (!result) return r;
  const h = new Headers(r.headers); h.set('x-baeusem-result', result); // 배포 뒤 거르기가 실제로 도는지 확인용(보낸 척과 구별)
  return new Response(null, { status: 303, headers: h });
};
const clip = (v, n) => String(v ?? '').replace(/\s+$/g, '').slice(0, n);
const b64 = (s) => { const u = new TextEncoder().encode(s); let t = ''; for (const c of u) t += String.fromCharCode(c); return btoa(t); };
const wrap = (s) => s.replace(/.{1,76}/g, '$&\r\n');

function mime(to, subject, text, replyTo) {
  return [
    `From: =?UTF-8?B?${b64('배우셈 정정 요청')}?= <${FROM}>`,
    `To: ${to}`,
    replyTo ? `Reply-To: ${replyTo}` : '',
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@baeusem.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(text)),
  ].filter((l, i, a) => l !== '' || i === a.length - 2).join('\r\n');
}

async function telegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return false;
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!r?.ok) console.log('텔레그램 실패', r?.status);
  return !!r?.ok;
}

async function setup(env) {
  const json = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (TELEGRAM_CHAT_ID) return json({ ready: true, token: !!env.TELEGRAM_BOT_TOKEN });
  if (!env.TELEGRAM_BOT_TOKEN) return json({ ready: false, token: false });
  const api = (m) => fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${m}`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
  const [me, d] = await Promise.all([api('getMe'), api('getUpdates')]);
  const chats = [...new Set((d?.result ?? []).map((u) => u.message?.chat).filter((c) => c?.type === 'private').map((c) => String(c.id)))];
  return json({ ready: false, token: true, bot: me?.result?.username ?? null, updates: d?.ok ? d.result.length : d?.description ?? 'error', chats });
}

export default {
  async fetch(request, env) {
    if (request.method === 'GET' && new URL(request.url).searchParams.get('setup') === '1') return setup(env);
    if (request.method !== 'POST') return new Response('post only', { status: 405 });
    const f = await request.formData().catch(() => null);
    if (!f) return go(request, '/correction-failed');
    const body = clip(f.get('body'), 1500);
    if (body.trim().length < 5) return go(request, '/correction-failed');

    const field = [...FIELDS.academy, ...FIELDS.univ].includes(clip(f.get('field'), 20)) ? clip(f.get('field'), 20) : '기타';
    const name = clip(f.get('name'), 100), id = clip(f.get('id'), 40), url = clip(f.get('url'), 300);
    const contact = clip(f.get('contact'), 100);
    const kind = classifyCorrection({ website: f.get('website') ?? '', body, contact });
    if (kind === 'spam') return (console.log('광고 버림', id), go(request, '/correction-sent', 'filtered'));
    const text = [`${name} (${id})`, `항목: ${field}`, url.startsWith('https://baeusem.com/') ? url : '', '', body, '', `연락처: ${contact || '(없음)'}`].join('\n');
    const replyTo = /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(contact) ? contact : '';
    const [tg, mail] = await Promise.all([
      telegram(env, `${kind === 'ad' ? '[배우셈 광고·제휴 문의]' : '[배우셈 정정 요청]'}\n${text}`),
      env.MAIL_TO
        ? env.MAIL.send(new EmailMessage(FROM, env.MAIL_TO, mime(env.MAIL_TO, `${kind === 'ad' ? '[배우셈 광고·제휴 문의]' : '[배우셈 정정 요청]'} ${name} · ${field}`, text, replyTo))).then(() => true, (e) => (console.log('send_email 실패', String(e)), false))
        : false,
    ]);
    if (!tg && !mail) return go(request, '/correction-failed');
    return go(request, '/correction-sent', kind);
  },
};
