'use client';

import { useEffect, useRef, useState } from 'react';
import type { Academy } from '@/lib/data/types';
import { fmtKm } from '@/lib/geo';

/**
 * 카카오 지도 (NEXT_PUBLIC_KAKAO_JS_KEY 가 있을 때만 쓰임 — 없으면 NearbyResults가 기존 지도를 씀).
 * 카카오 개발자 콘솔에서 JavaScript 키를 받고 사이트 도메인(baeusem.com)을 등록해야 지도가 뜬다.
 * 키·도메인 없이 이 환경에서는 그려 보지 못했다 (docs/INTEGRATIONS.md).
 */
type Center = { lat: number; lng: number; label: string };
const RING = '#1F5C45';
const CENTER = '#B5603A';

let loader: Promise<any> | null = null;
function loadKakao(key: string): Promise<any> {
  if ((window as any).kakao?.maps?.Map) return Promise.resolve((window as any).kakao);
  loader ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    s.async = true;
    s.onload = () => (window as any).kakao.maps.load(() => resolve((window as any).kakao));
    s.onerror = () => reject(new Error('카카오 지도 스크립트를 불러오지 못함'));
    document.head.appendChild(s);
  });
  return loader;
}

export function KakaoMap({ appKey, center, radius, rows, onPick }: { appKey: string; center: Center | null; radius: number; rows: { a: Academy; d: number }[]; onPick: (lat: number, lng: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const drawn = useRef<any[]>([]);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    loadKakao(appKey)
      .then((kakao) => {
        if (dead || !el.current || map.current) return;
        map.current = new kakao.maps.Map(el.current, { center: new kakao.maps.LatLng(37.45, 126.8), level: 6 });
        map.current.setZoomable(true);
        kakao.maps.event.addListener(map.current, 'click', (e: any) => pick.current(e.latLng.getLat(), e.latLng.getLng()));
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      dead = true;
    };
  }, [appKey]);

  useEffect(() => {
    const kakao = (window as any).kakao;
    if (!ready || !kakao || !map.current || !center) return;
    for (const o of drawn.current) o.setMap(null);
    drawn.current = [];
    const c = new kakao.maps.LatLng(center.lat, center.lng);
    const ring = new kakao.maps.Circle({ center: c, radius: radius * 1000, strokeWeight: 2, strokeColor: RING, strokeOpacity: 0.9, strokeStyle: 'dash', fillColor: RING, fillOpacity: 0.06 });
    ring.setMap(map.current);
    drawn.current.push(ring);
    const step = radius > 5 ? 2 : 1;
    for (let k = step; k < radius; k += step) {
      const r = new kakao.maps.Circle({ center: c, radius: k * 1000, strokeWeight: 1, strokeColor: RING, strokeOpacity: 0.35, fillOpacity: 0 });
      r.setMap(map.current);
      drawn.current.push(r);
    }
    const mid = new kakao.maps.CustomOverlay({ position: c, content: `<span class="pin-center" title="${center.label}" style="display:block;width:14px;height:14px;border-radius:50%;background:${CENTER};border:3px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"></span>`, yAnchor: 0.5 });
    mid.setMap(map.current);
    drawn.current.push(mid);
    rows.forEach(({ a, d }, i) => {
      const inside = d <= radius;
      const ov = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(a.location!.lat, a.location!.lng),
        content: `<span class="pin ${inside ? 'in' : 'out'}" title="${a.name.replace(/"/g, '&quot;')} · ${fmtKm(d)}">${inside ? i + 1 : ''}</span>`,
        yAnchor: 0.5,
      });
      ov.setMap(map.current);
      drawn.current.push(ov);
    });
    map.current.setBounds(ring.getBounds(), 16, 16, 16, 16);
  }, [ready, center, radius, rows]);

  return (
    <div className="map-frame">
      <div ref={el} className="map" role="application" aria-label="학원 위치 지도 (카카오맵). 지도를 누르면 반경 중심이 옮겨집니다." />
      {failed && <p className="map-fail">카카오 지도를 불러오지 못했습니다(키·도메인 등록 확인). 목록은 그대로 쓸 수 있습니다.</p>}
    </div>
  );
}
