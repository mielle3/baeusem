'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { updateMy, useMy } from './my/store';

/** 비교 담기. 3곳 초과 시 교체 대상을 고르게 하고 기존 선택을 조용히 지우지 않는다 (명세 17.3) */
export function CompareButton({ academyId, courseId = null, name }: { academyId: string; courseId?: string | null; name: string }) {
  const { data, ready } = useMy();
  const dlg = useRef<HTMLDialogElement>(null);
  const [msg, setMsg] = useState('');
  const inList = data.compare.some((c) => c.academyId === academyId);

  function toggle() {
    if (inList) {
      updateMy((d) => ({ ...d, compare: d.compare.filter((c) => c.academyId !== academyId) }));
      setMsg(`${name}을(를) 비교 목록에서 뺐습니다.`);
      return;
    }
    if (data.compare.length >= 3) {
      dlg.current?.showModal();
      return;
    }
    updateMy((d) => ({ ...d, compare: [...d.compare, { academyId, name, courseId }] }));
    setMsg(`${name}을(를) 비교 목록에 담았습니다. (${data.compare.length + 1}/3)`);
  }

  function replace(targetId: string) {
    updateMy((d) => ({ ...d, compare: d.compare.map((c) => (c.academyId === targetId ? { academyId, name, courseId } : c)) }));
    dlg.current?.close();
    setMsg(`${name}(으)로 교체했습니다.`);
  }

  return (
    <>
      <button type="button" className="btn sm" data-ic={inList ? 'check' : 'plus'} aria-pressed={inList} onClick={toggle} disabled={!ready}>
        {inList ? '비교 목록에 있음' : '비교 담기'}
      </button>
      <span className="sr-only" role="status">{msg}</span>
      <dialog ref={dlg} aria-labelledby={`dlg-${academyId}`}>
        <p className="dlg-title" id={`dlg-${academyId}`}><strong>비교는 3곳까지 할 수 있습니다</strong></p>
        <p className="sub">{name}을(를) 담으려면 뺄 학원을 하나 골라 주세요.</p>
        <div className="stack">
          {data.compare.map((c) => (
            <button key={c.academyId} type="button" className="btn swap-btn" onClick={() => replace(c.academyId)}>
              <span>{c.name}</span> <span>이 학원과 교체</span>
            </button>
          ))}
        </div>
        <div className="row dlg-actions">
          <button type="button" className="btn ghost" onClick={() => dlg.current?.close()}>취소</button>
          <Link className="btn" href="/compare">학원 비교 보기</Link>
        </div>
      </dialog>
    </>
  );
}

