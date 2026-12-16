'use client';
import { useEffect, useRef } from 'react';

/**
 * 광고 자리. 원칙(운영·이용 안내): 학원·강좌 목록 사이에 넣지 않고, 글·요약의 끝에만, ‘광고’라고 표시.
 * client(ca-pub-…)·slot 이 없거나 광고 스위치가 꺼져 있으면 아무것도 그리지 않는다 (서버 쪽에서 판단해 넘김).
 */
export function AdSlot({ client, slot, enabled }: { client: string; slot: string; enabled: boolean }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!enabled || !client || !slot || pushed.current) return;
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* 광고 차단 등 — 화면에는 영향 없음 */
    }
  }, [enabled, client, slot]);
  if (!enabled || !client || !slot) return null;
  return (
    <aside className="ad-slot" aria-label="광고">
      <p className="ad-label">광고</p>
      <ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}
