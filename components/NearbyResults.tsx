'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Academy } from '@/lib/data/types';
import { distanceKm, fmtKm, RADIUS_OPTIONS } from '@/lib/geo';
import { AcademyCard } from './AcademyCard';
import { KakaoMap } from './KakaoMap';

/** 카카오 지도 키(공개용 JavaScript 키)가 빌드 때 들어오면 카카오 지도, 없으면 개발용 OpenStreetMap */
const KAKAO_JS_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? '';
import 'leaflet/dist/leaflet.css';

/** 지도 위 선 색 (SVG 속성에는 CSS 변수가 안 먹어 값으로 둔다. globals.css --accent, --hot 과 같은 값) */
const MAP_RING = '#1F5C45';
const MAP_CENTER = '#B5603A';

type Center = { lat: number; lng: number; label: string };

/**
 * 반경 검색: 지도 + 목록. 중심은 ① 내 위치 ② 지도 클릭 ③ 결과의 가운데(기본).
 * 거리는 직선거리. 좌표가 없는 학원은 반경 검색에서 빠지고 그 수를 따로 알린다.
 * 지도 바탕은 개발 중 OpenStreetMap 타일 (운영 전 공급자 결정 필요).
 */
export function NearbyResults({ academies, initialRadius = 3 }: { academies: Academy[]; initialRadius?: number }) {
  const located = useMemo(() => academies.filter((a) => a.location), [academies]);
  const unlocated = academies.length - located.length;
  const centroid = useMemo<Center | null>(() => {
    if (!located.length) return null;
    // 결과가 여러 지역에 흩어져 있으면 가장 많이 모인 시군구의 가운데를 기본 중심으로
    const byZone = new Map<string, Academy[]>();
    for (const a of located) byZone.set(`${a.sourceOffice}|${a.zone}`, [...(byZone.get(`${a.sourceOffice}|${a.zone}`) ?? []), a]);
    const top = [...byZone.values()].sort((x, y) => y.length - x.length)[0]!;
    const lat = top.reduce((s, a) => s + a.location!.lat, 0) / top.length;
    const lng = top.reduce((s, a) => s + a.location!.lng, 0) / top.length;
    return { lat, lng, label: `${top[0]!.zone ?? ''} 학원들의 가운데` };
  }, [located]);

  const [center, setCenter] = useState<Center | null>(null);
  const [radius, setRadius] = useState<number>(initialRadius);
  const [geoMsg, setGeoMsg] = useState('');
  const c = center ?? centroid;

  const rows = useMemo(() => {
    if (!c) return [];
    return located.map((a) => ({ a, d: distanceKm(c, a.location!) })).sort((x, y) => x.d - y.d);
  }, [located, c]);
  const inside = rows.filter((r) => r.d <= radius);
  const outsideNearest = rows.find((r) => r.d > radius);

  function locateMe() {
    if (!('geolocation' in navigator)) return setGeoMsg('이 브라우저는 위치 확인을 지원하지 않습니다. 지도를 눌러 중심을 정해 주세요.');
    setGeoMsg('위치 확인 중…');
    navigator.geolocation.getCurrentPosition(
      (p) => { setCenter({ lat: p.coords.latitude, lng: p.coords.longitude, label: '내 위치' }); setGeoMsg(''); },
      () => setGeoMsg('위치 권한이 없어 내 위치를 쓸 수 없습니다. 지도를 눌러 중심을 정하거나 지역을 골라 주세요.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  return (
    <div className="nearby">
      <div className="nearby-map">
        <div className="radius-bar" role="group" aria-label="반경 선택">
          <span className="kicker">검색 반경</span>
          {RADIUS_OPTIONS.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={radius === r} onClick={() => setRadius(r)}>{r < 1 ? `${r * 1000}m` : `${r}km`}</button>
          ))}
        </div>
        {KAKAO_JS_KEY ? (
          <KakaoMap appKey={KAKAO_JS_KEY} center={c} radius={radius} rows={rows} onPick={(lat, lng) => setCenter({ lat, lng, label: '지도에서 고른 지점' })} />
        ) : (
          <LeafletMap center={c} radius={radius} rows={rows} onPick={(lat, lng) => setCenter({ lat, lng, label: '지도에서 고른 지점' })} />
        )}
        <div className="map-foot">
          <button type="button" className="btn sm" onClick={locateMe}>내 위치</button>
          <span className="small sub">중심: {c ? c.label : '좌표가 있는 학원이 없습니다'} · 지도를 누르면 중심이 옮겨집니다</span>
        </div>
        {geoMsg && <p className="small notice" role="status">{geoMsg}</p>}
      </div>
      <div className="nearby-list">
        <p className="count-line" role="status">
          <strong className="num">{inside.length}</strong>곳 <span className="sub">· 반경 {fmtKm(radius)} 안 · 가까운 순</span>
        </p>
        {unlocated > 0 && <p className="small sub">위치를 확인하지 못한 {unlocated}곳은 반경 검색에서 빠졌습니다. 아래 ‘위치 확인 안 된 학원’에서 볼 수 있습니다.</p>}
        {inside.length === 0 && (
          <div className="empty">
            <p><strong>검색 반경 안에 학원이 없습니다.</strong></p>
            {outsideNearest && <p className="sub small">가장 가까운 곳은 {fmtKm(outsideNearest.d)} 떨어진 {outsideNearest.a.name}입니다.</p>}
            {outsideNearest && <button type="button" className="btn sm" onClick={() => setRadius(RADIUS_OPTIONS.find((r) => r >= outsideNearest.d) ?? 10)}>검색 반경 넓히기</button>}
          </div>
        )}
        <ol className="alist">
          {inside.map(({ a, d }) => <li key={a.id}><AcademyCard a={a} distance={d} /></li>)}
        </ol>
        {unlocated > 0 && (
          <details className="unlocated">
            <summary>지도에 없는 학원 {unlocated}곳</summary>
            <p className="small sub">교육청 신고 주소를 지도에서 찾지 못했거나 주소가 공개되지 않은 곳입니다. 학원 정보와 교습비는 그대로 볼 수 있고, 지도와 거리 검색에서만 빠집니다.</p>
            <ol className="alist">{academies.filter((a) => !a.location).map((a) => <li key={a.id}><AcademyCard a={a} /></li>)}</ol>
          </details>
        )}
      </div>
    </div>
  );
}

function LeafletMap({ center, radius, rows, onPick }: { center: Center | null; radius: number; rows: { a: Academy; d: number }[]; onPick: (lat: number, lng: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const L = useRef<any>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    import('leaflet').then((mod) => {
      if (dead || !el.current || map.current) return;
      const Lf = (mod as any).default ?? mod;
      L.current = Lf;
      map.current = Lf.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, fadeAnimation: false, zoomAnimation: false });
      Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current);
      layer.current = Lf.layerGroup().addTo(map.current);
      map.current.on('click', (e: any) => pick.current(e.latlng.lat, e.latlng.lng));
      map.current.setView([37.45, 126.8], 12);
      setFailed(false);
    }).catch(() => setFailed(true));
    return () => {
      dead = true;
      try { map.current?.stop(); map.current?.remove(); } catch { /* 이미 정리됨 */ }
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const Lf = L.current;
    if (!Lf || !map.current || !center) return;
    layer.current.clearLayers();
    const circle = Lf.circle([center.lat, center.lng], { radius: radius * 1000, color: MAP_RING, weight: 2, fillOpacity: 0.06, dashArray: '6 6' }).addTo(layer.current);
    // 거리 눈금 링 (5km 이하 1km 간격, 그 이상 2km 간격)
    const step = radius > 5 ? 2 : 1;
    for (let k = step; k < radius; k += step) Lf.circle([center.lat, center.lng], { radius: k * 1000, color: MAP_RING, weight: 1, opacity: 0.35, fill: false, interactive: false }).addTo(layer.current);
    Lf.circleMarker([center.lat, center.lng], { radius: 7, color: '#fff', weight: 3, fillColor: MAP_CENTER, fillOpacity: 1 }).bindTooltip(center.label).addTo(layer.current);
    rows.forEach(({ a, d }, i) => {
      const inside = d <= radius;
      Lf.marker([a.location!.lat, a.location!.lng], {
        icon: Lf.divIcon({ className: '', html: `<span class="pin ${inside ? 'in' : 'out'}">${inside ? i + 1 : ''}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
        keyboard: false,
      }).bindTooltip(`${a.name} · ${fmtKm(d)}`).addTo(layer.current);
    });
    map.current.fitBounds(circle.getBounds(), { padding: [16, 16], animate: false });
  }, [center, radius, rows]);

  return (
    <div className="map-frame">
      <div ref={el} className="map" role="application" aria-label="학원 위치 지도. 지도를 누르면 반경 중심이 옮겨집니다." />
      {failed && <p className="map-fail">지도를 불러오지 못했습니다. 목록 보기는 이용할 수 있습니다.</p>}
    </div>
  );
}
