/** 한글 조사 고르기: 앞말 끝 글자의 받침으로 정한다 (닫는 따옴표는 건너뛰고, 한글이 아니면 받침 없음으로 본다) */
const jong = (w: string) => {
  const t = w.replace(/[\s’'"」』)\]]+$/, ''); // 닫는 따옴표·괄호 앞 글자로 본다
  const c = t.charCodeAt(t.length - 1) - 0xac00;
  return c >= 0 && c < 11172 ? c % 28 : 0;
};
/** 이/가 */
export const iGa = (w: string) => `${w}${jong(w) ? '이' : '가'}`;
/** 으로/로 (ㄹ 받침은 '로') */
export const euro = (w: string) => { const j = jong(w); return `${w}${j && j !== 8 ? '으로' : '로'}`; };
