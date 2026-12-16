'use client';

import { useEffect, useState } from 'react';
import { OFFICES, officeShort } from '@/lib/data/offices';
import type { AreaEntry } from '@/lib/data/catalog';

/**
 * 지역 고르기: 시·도 → 시·군·구 → 읍·면·동 (세 칸).
 * 폼으로 보내는 값: area='B10' 또는 'B10|강남구', dong='대치동' (없으면 빈 값)
 * 읍·면·동은 도로명 주소에서 뽑은 것이라 리(里)는 없다.
 */
export function AreaSelect({ areas, value, dong, id = 'area', compact = false }: { areas: AreaEntry[]; value?: string; dong?: string; id?: string; compact?: boolean }) {
  const order = (c: string) => OFFICES.findIndex((o) => o.code === c);
  const sorted = [...areas].sort((a, b) => order(a.office) - order(b.office));
  const [office0, zone0] = (value ?? '').split('|');
  const [office, setOffice] = useState(office0 ?? '');
  const [zone, setZone] = useState(zone0 ?? '');
  const [d, setD] = useState(dong ?? '');
  // 마지막으로 고른 지역을 이 기기에 기억 (주소에 지역이 없을 때만 채움)
  useEffect(() => {
    if (value) return;
    try {
      const saved = JSON.parse(localStorage.getItem('baeusem:area') ?? 'null') as { o: string; z: string; d: string } | null;
      if (saved?.o && areas.some((a) => a.office === saved.o)) { setOffice(saved.o); setZone(saved.z ?? ''); setD(saved.d ?? ''); }
    } catch { /* 저장소 없음 */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 아래 연령별 안내에서 지역을 바꾸면 이 칸도 따라 바뀐다
  useEffect(() => {
    const sync = () => {
      try {
        const v = JSON.parse(localStorage.getItem('baeusem:area') ?? 'null') as { o: string; z: string; d: string } | null;
        setOffice(v?.o ?? ''); setZone(v?.z ?? ''); setD(v?.d ?? '');
      } catch { /* 저장소 없음 */ }
    };
    window.addEventListener('baeusem:area-external', sync);
    return () => window.removeEventListener('baeusem:area-external', sync);
  }, []);
  useEffect(() => {
    try { if (office) localStorage.setItem('baeusem:area', JSON.stringify({ o: office, z: zone, d })); else localStorage.removeItem('baeusem:area'); window.dispatchEvent(new Event('baeusem:area')); } catch { /* 저장소 없음 */ }
  }, [office, zone, d]);
  const area = sorted.find((a) => a.office === office);
  const zoneEntry = area?.zones.find((z) => z.zone === zone);
  const n = (v: number) => v.toLocaleString('ko-KR');
  return (
    <div className={compact ? 'area-pick compact' : 'area-pick'}>
      <input type="hidden" name="area" value={office ? (zone ? `${office}|${zone}` : office) : ''} />
      <input type="hidden" name="dong" value={zone && d ? d : ''} />
      <select id={id} aria-label="시·도" value={office} onChange={(e) => { setOffice(e.target.value); setZone(''); setD(''); }}>
        <option value="">전국</option>
        {sorted.map((a) => <option key={a.office} value={a.office}>{officeShort(a.office)}</option>)}
      </select>
      <select aria-label="시·군·구" value={zone} disabled={!area} onChange={(e) => { setZone(e.target.value); setD(''); }}>
        <option value="">{area ? '시·군·구 전체' : '시·군·구'}</option>
        {area?.zones.map((z) => <option key={z.zone} value={z.zone}>{z.zone} ({n(z.count)})</option>)}
      </select>
      <select aria-label="읍·면·동" value={d} disabled={!zoneEntry?.dongs?.length} onChange={(e) => setD(e.target.value)}>
        <option value="">{zoneEntry ? '읍·면·동 전체' : '읍·면·동'}</option>
        {zoneEntry?.dongs?.map(([name, c]) => <option key={name} value={name}>{name} ({n(c)})</option>)}
      </select>
    </div>
  );
}
