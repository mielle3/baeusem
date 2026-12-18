/**
 * 배우셈 정정 요청 받기 Worker (baeusem.com/api/correction 경로만 맡는다, 2026-12-18 호규상 "메일로 받게 바꾸기")
 *  - 학원·대학 상세의 정정 요청 칸(lib/correction.mjs correctionFormHtml) → 이 Worker → Cloudflare 메일 보내기(send_email) → 운영자 메일
 *  - 받는 주소는 저장소에 두지 않는다: 배포할 때 Email Routing의 확인된 받는 주소를 읽어 MAIL_TO 값으로 넣는다(deploy-site.yml)
 *  - 성공 → /correction-sent, 실패 → /correction-failed(메일 주소 안내)
 *  - 자동 입력 거르기: 숨은 칸(website)이 채워지면 보낸 척만 한다. 같은 곳에서 1분에 한 번.
 */
import { EmailMessage } from 'cloudflare:email';
import { FIELDS } from '../../lib/correction.mjs';

const FROM = 'noreply@baeusem.com';
const go = (req, path) => Response.redirect(new URL(path, req.url).toString(), 303);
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

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('post only', { status: 405 });
    const f = await request.formData().catch(() => null);
    if (!f) return go(request, '/correction-failed');
    if (clip(f.get('website'), 200)) return go(request, '/correction-sent');
    const body = clip(f.get('body'), 1500);
    if (body.trim().length < 5 || !env.MAIL_TO) return go(request, '/correction-failed');

    const ip = request.headers.get('cf-connecting-ip') ?? 'x';
    const rl = new Request(`https://rl.baeusem.internal/correction/${encodeURIComponent(ip)}`);
    if (await caches.default.match(rl)) return go(request, '/correction-failed');

    const field = [...FIELDS.academy, ...FIELDS.univ].includes(clip(f.get('field'), 20)) ? clip(f.get('field'), 20) : '기타';
    const name = clip(f.get('name'), 100), id = clip(f.get('id'), 40), url = clip(f.get('url'), 300);
    const contact = clip(f.get('contact'), 100);
    const text = [`${name} (${id})`, `항목: ${field}`, url.startsWith('https://baeusem.com/') ? url : '', '', body, '', `연락처: ${contact || '(없음)'}`].join('\n');
    const replyTo = /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(contact) ? contact : '';
    try {
      await env.MAIL.send(new EmailMessage(FROM, env.MAIL_TO, mime(env.MAIL_TO, `[배우셈 정정 요청] ${name} · ${field}`, text, replyTo)));
    } catch (e) {
      console.log('send_email 실패', String(e));
      return go(request, '/correction-failed');
    }
    await caches.default.put(rl, new Response('1', { headers: { 'cache-control': 'max-age=60' } }));
    return go(request, '/correction-sent');
  },
};
