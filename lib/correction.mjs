/**
 * 정보 정정 요청: 받는 곳의 원천 하나.
 *  - 쪽 안 입력칸(form) → POST /api/correction(Pages 함수) → Worker baeusem-mail(workers/mail, MAIL_WORKER) → 운영자 텔레그램(주)·메일(기록용) (2026-12-19 호규상 "텔레그램으로 오게")
 *  - 보내기가 실패하면 /correction-failed 가 메일 주소(contact@baeusem.com → 운영자 Gmail)를 안내
 */
export const CORRECTION_EMAIL = 'contact@baeusem.com';
/** 메일 Worker 주소(workers/mail/wrangler.toml 전용 주소와 같게) */
export const MAIL_WORKER = 'https://mail.baeusem.com/';
/** 정정 요청을 받을 텔레그램 대화방 번호(봇에 /start 뒤 GET /api/correction?setup=1 로 확인해 적는다) */
export const TELEGRAM_CHAT_ID = '9147579489';
/** 어떤 정보인지 고르는 칸: 쪽 종류마다 그 쪽에 있는 정보만 */
export const FIELDS = {
  academy: ['교습비', '과정명', '주소·전화', '운영 상태', '기타'],
  school: ['주소·전화', '홈페이지', '설립일·개교기념일', '학교 이름·구분', '기타'],
  univ: ['입학정원·경쟁률', '충원율·중도탈락률', '학과', '지역·이름', '기타'],
};

/**
 * 광고 거르기(2026-12-21 '매직미러' 광고가 교습비 정정으로 들어옴): 받는 곳 Worker가 한 번 본다.
 *  - 숨은 칸(website)이 채워짐 · 본문에 같은 전화번호가 두 번 나옴(연락처 칸과 겹치는 것은 괜찮음) · 링크가 둘 넘음 · 유흥·도박 광고 낱말
 *  걸리면 보낸 척만 하고 텔레그램·메일로 넘기지 않는다.
 */
const AD_WORDS = /매직미러|터치룸|구미식|노래빠|룸살롱|풀싸롱|셔츠룸|하이퍼블릭|가라오케|유흥|출장\s*(안마|마사지)|카지노|토토|바카라|슬롯|홀덤/;
export function isSpam({ website = '', body = '', contact = '' }) {
  if (String(website).trim()) return true;
  const all = `${body}\n${contact}`;
  if (AD_WORDS.test(all)) return true;
  const phones = (String(body).match(/01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/g) ?? []).map((p) => p.replace(/\D/g, ''));
  if (phones.some((p, i) => phones.indexOf(p) !== i)) return true;
  return (all.match(/https?:\/\//g) ?? []).length > 2;
}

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
