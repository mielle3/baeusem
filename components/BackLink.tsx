'use client';

import Link from 'next/link';
import type { MouseEvent } from 'react';

/** 목록에서 들어왔으면 뒤로 가기(고른 조건·스크롤 유지), 아니면 기본 주소로 */
export function BackLink({ href, label }: { href: string; label: string }) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
    } catch { /* 기본 이동 */ }
  }
  return <Link href={href} onClick={onClick}>← {label}</Link>;
}
