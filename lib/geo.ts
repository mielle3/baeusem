import type { GeoPoint } from './data/types';

/** 직선거리(km). 도보·차량 이동 거리나 시간이 아니다 (명세 12.3) */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371.0088;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const RADIUS_OPTIONS = [0.5, 1, 2, 3, 5, 10] as const;

export function fmtKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

export function precisionNote(p: GeoPoint['precision']): string | null {
  if (p === 'street') return '도로 위치 기준 (오차 가능)';
  if (p === 'area') return '동네 위치 기준 (오차 큼)';
  return null;
}

/** 지도에 올리지 못한 학원 표시: 주소는 있으나 지도에서 못 찾음 / 공개 자료에 주소 없음 */
export function unlocatedNote(a: { location?: GeoPoint | null; address: { road: string | null } }): { label: string; why: string } | null {
  if (a.location) return null;
  return a.address.road
    ? { label: '지도 위치 미확인', why: '교육청 신고 주소를 지도에서 찾지 못했습니다 (새로 난 도로, 주소 표기 오류 등).' }
    : { label: '주소 미공개', why: '교육청 공개 자료에 주소가 없습니다.' };
}

/** 한국 영역 대략 범위 — 이상치 좌표 격리용 */
export function inKorea(p: { lat: number; lng: number }): boolean {
  return p.lat > 33 && p.lat < 38.7 && p.lng > 124.5 && p.lng < 131;
}
