'use client';
import { useState } from 'react';

/**
 * 정보 정정 요청 (P0 조건부): 서버 저장소가 없는 동안 이메일 작성 화면으로 넘긴다.
 * 개인정보를 주소(URL)에 넣지 않도록 연락처 입력란은 두지 않는다.
 */
export function CorrectionForm({ academyId, academyName, contactEmail, initialField = '교습비' }: { academyId: string; academyName: string; contactEmail: string; initialField?: string }) {
  const [open, setOpen] = useState(false);
  const [field, setField] = useState(initialField);
  const [body, setBody] = useState('');
  if (!open) {
    return <button type="button" className="btn sm" onClick={() => setOpen(true)}>정보가 다르면 알려 주세요</button>;
  }
  if (!contactEmail) {
    return <p className="notice">정정 접수 주소가 아직 설정되지 않았습니다 (공개 전 설정 예정).</p>;
  }
  const subject = `[정정 요청] ${academyName} (${academyId}) - ${field}`;
  const href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <fieldset className="cf">
      <legend>정정 요청</legend>
      <div className="fields">
        <div className="field">
          <label htmlFor="cf-field">어떤 정보인가요</label>
          <select id="cf-field" value={field} onChange={(e) => setField(e.target.value)}>
            {['교습비', '과정명', '주소·전화', '운영 상태', '기타'].map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="cf-body">무엇이 다른가요 (근거가 있으면 함께)</label>
        <textarea id="cf-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1500} />
        <p className="help">아이 이름·연락처 같은 개인정보는 적지 마세요.</p>
      </div>
      <div className="row">
        <a className="btn primary sm" href={href}>메일로 보내기</a>
        <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>닫기</button>
      </div>
    </fieldset>
  );
}
