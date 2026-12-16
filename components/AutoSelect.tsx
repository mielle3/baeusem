'use client';

import type { ReactNode } from 'react';

/** 고르면 바로 폼을 보내는 선택칸 (시·도를 고르면 시·군·구 목록이 바로 나오도록). 바꿀 때 resetName 칸은 비운다 */
export function AutoSelect({ id, name, defaultValue, resetName, disabled, children }: { id: string; name: string; defaultValue?: string; resetName?: string; disabled?: boolean; children: ReactNode }) {
  return (
    <select
      id={id}
      name={name}
      defaultValue={defaultValue}
      disabled={disabled}
      onChange={(e) => {
        const f = e.currentTarget.form;
        if (!f) return;
        if (resetName) { const r = f.elements.namedItem(resetName); if (r instanceof HTMLSelectElement) r.value = ''; }
        f.requestSubmit();
      }}
    >
      {children}
    </select>
  );
}
