/**
 * 정보 정정 요청: 받는 곳의 원천 하나.
 *  - 쪽 안 입력칸(form) → POST /api/correction → 텔레그램 봇으로 운영자에게 (functions/api/correction.ts)
 *  - 텔레그램이 안 되면 메일(contact@baeusem.com → 운영자 Gmail)
 * 봇 열쇠(TELEGRAM_BOT_TOKEN)는 Cloudflare Pages 비밀값에만 둔다. 대화방 번호는 비밀이 아니라 여기 적는다(열쇠 없이는 쓸 수 없음).
 */
export const CORRECTION_EMAIL = 'contact@baeusem.com';
/** 운영자 텔레그램 대화방 번호. 비어 있으면 /api/correction?setup=1 로 확인해 채운다 */
export const TELEGRAM_CHAT_ID = '';
/** 어떤 정보인지 고르는 칸: 쪽 종류마다 그 쪽에 있는 정보만 */
export const FIELDS = {
  academy: ['교습비', '과정명', '주소·전화', '운영 상태', '기타'],
  univ: ['입학정원·경쟁률', '충원율·중도탈락률', '학과', '지역·이름', '기타'],
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function correctionMailto(name, id, url) {
  const subject = `[정정 요청] ${name} (${id})`;
  const body = `쪽 주소: ${url}\n\n어떤 정보가 다른가요 (교습비·과정·주소·전화·운영 상태 등):\n\n맞는 정보와 근거(교육청 등록 내용 등):\n\n답을 받을 연락처(선택):\n`;
  return `mailto:${CORRECTION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** 상세 쪽 아래 정정 요청 칸 (자바스크립트 없이 동작하는 접힘 + form). 학원(서버 함수)·대학(정적 쪽)이 같은 것을 쓴다 */
export function correctionFormHtml(kind, name, id, url) {
  return `<details class="cf-box" id="correction"><summary class="btn sm">정보가 다르면 정정 요청</summary>
<form class="cf" method="post" action="/api/correction">
<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="name" value="${esc(name)}"><input type="hidden" name="url" value="${esc(url)}">
<div class="field"><label for="cf-field">어떤 정보인가요</label><select id="cf-field" name="field">${FIELDS[kind].map((f) => `<option>${esc(f)}</option>`).join('')}</select></div>
<div class="field"><label for="cf-body">무엇이 다른가요 (맞는 정보와 근거)</label><textarea id="cf-body" name="body" required minlength="5" maxlength="1500"></textarea></div>
<div class="field"><label for="cf-contact">답을 받을 연락처 (선택)</label><input id="cf-contact" name="contact" maxlength="100" autocomplete="email"><p class="help">답장에만 쓰고 공개하지 않습니다. 아이 이름 같은 개인정보는 적지 마세요.</p></div>
<div class="sr-only" aria-hidden="true"><label for="cf-web">비워 두세요</label><input id="cf-web" name="website" tabindex="-1" autocomplete="off"></div>
<div class="row"><button class="btn primary sm" type="submit">보내기</button><a class="btn ghost sm" href="${esc(correctionMailto(name, id, url))}">메일로 보내기</a></div>
</form></details>`;
}
