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
/** 버릴 광고(유흥·성인·도박·불법 대출 등). 2026-12-21·22 '매직미러' 광고가 정정 요청 칸으로 들어옴(호규상 "이상한 광고인지 네가 판단해") */
const BAD_WORDS = new RegExp([
  '매직미러', '터치룸', '구미식', '노래빠', '노래방\\s*도우미', '룸살롱', '풀싸롱', '셔츠룸', '하이퍼블릭', '퍼블릭\\s*룸', '레깅스룸', '쩜오', '텐프로', '가라오케', '유흥', '호빠', '호스트바',
  '키스방', '오피(?:스텔)?\\s*(?:언니|출장|안내)', '휴게텔', '립카페', '건마', '출장\\s*(?:안마|마사지|샵)', '스웨디시', '조건\\s*만남', '애인\\s*대행', '성인\\s*(?:용품|사이트|방송)', '야동',
  '카지노', '토토', '바카라', '슬롯', '홀덤', '먹튀', '사설\\s*배팅', '파워볼', '그래프\\s*게임',
  '작업\\s*대출', '내구제', '당일\\s*대출', '무직자\\s*대출', '신불자', '대포(?:통장|폰)', '비아그라', '시알리스', '마약', '떨\\s*팝니다',
].join('|'));
/** 돈이 될 수 있는 광고·제휴 문의 (버리지 않고 표시해서 알림) */
const BIZ_WORDS = /광고|제휴|협찬|마케팅|홍보|입점|체험단|상위\s*노출|대행|스폰서|원고료|배너|파트너십|PR\b/i;
const PHONE = /01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/g;

/**
 * 정정 요청 판정: 'spam'(버림) · 'ad'(광고·제휴 문의로 표시해 알림) · 'ok'(정정 요청)
 *  - spam: 숨은 칸이 채워짐, BAD_WORDS, 본문에 같은 휴대폰 번호 되풀이, 링크 3개 이상, 연락처 칸에 글 대신 광고 제목(전화번호+40자 넘음)
 */
export function classifyCorrection({ website = '', body = '', contact = '' }) {
  if (String(website).trim()) return 'spam';
  const all = `${body}\n${contact}`;
  if (BAD_WORDS.test(all)) return 'spam';
  const phones = (String(body).match(PHONE) ?? []).map((p) => p.replace(/\D/g, ''));
  if (phones.some((p, i) => phones.indexOf(p) !== i)) return 'spam';
  if ((all.match(/https?:\/\//g) ?? []).length > 2) return 'spam';
  if (String(contact).length > 40 && PHONE.test(String(contact))) return 'spam';
  // 낱말 목록에 없는 새 업종 광고도 글 모양으로 판단: 정정 요청은 짧고 '무엇이 다른지'를 말하지만, 광고는 길고 상담·가격 안내와 연락처를 되풀이한다
  const t = String(body);
  const score = [
    t.length > 500,
    (t.match(/상담|문의|예약|가격|안내|방문|이용/g) ?? []).length >= 5,
    /[ㅣ｜|].*01[016789]|01[016789].*[ㅣ｜|]/.test(all),
    /자주\s*묻는|문의가\s*많은|처음\s*(?:가는|오시는)\s*분/.test(t),
    phones.length > 0 && !/교습비|과정|주소|전화번호|이전|폐원|휴원|정원|강사|잘못|다릅|틀렸|바뀌|변경/.test(t),
  ].filter(Boolean).length;
  if (score >= 3) return 'spam';
  return BIZ_WORDS.test(all) ? 'ad' : 'ok';
}
export const isSpam = (f) => classifyCorrection(f) === 'spam';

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
