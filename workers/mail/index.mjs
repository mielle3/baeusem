/**
 * 배우셈 정정 요청 메일 Worker (2026-12-18 호규상 "메일로 받게 바꾸기")
 *  - 학원·대학 상세의 정정 요청 칸(lib/correction.mjs correctionFormHtml) → Pages 함수 /api/correction(자동 입력 거르기·1분 제한)
 *    → 이 Worker(mail.baeusem.com, lib/correction.mjs MAIL_WORKER) → Cloudflare 메일 보내기(send_email) → 운영자 메일
 *  - Pages 도메인에서는 Worker 경로(route)가 Pages보다 먼저 돌지 않아(2026-12-18 확인: route 배포 뒤에도 Pages가 405) 함수가 넘겨 준다
 *  - 받는 주소는 저장소에 두지 않는다: 배포할 때 Email Routing의 확인된 받는 주소를 읽어 MAIL_TO 값으로 넣는다(deploy-site.yml)
 *  - 성공 → /correction-sent, 실패 → /correction-failed(메일 주소 안내)
 */
import { EmailMessage } from 'cloudflare:email';
import { FIELDS } from '../../lib/correction.mjs';

const FROM = 'noreply@baeusem.com';
const go = (_req, path) => Response.redirect(`https://baeusem.com${path}`, 303);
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
    const body = clip(f.get('body'), 1500);
    if (body.trim().length < 5 || !env.MAIL_TO) return go(request, '/correction-failed');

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
    return go(request, '/correction-sent');
  },
};
