'use client';

import { useSyncExternalStore } from 'react';
import { emptyData, myDataSchema, STORAGE_KEY, type MyData } from '@/lib/my/schema';

/**
 * 기기 저장소(localStorage) 기반 개인 기록. 서버·분석 도구로 보내지 않는다.
 * 저장이 막힌 환경(사생활 보호 모드 등)에서는 화면에서만 유지하고 안내한다.
 */

type State = { data: MyData; ready: boolean; storageOk: boolean; loadError: string | null };

/**
 * 기록장 여러 개: 아이마다 하나, 보호자 본인(나의 배움) 하나. 기록장마다 따로 저장한다.
 * 첫 기록장(main)은 예전과 같은 저장 키를 써서 기존 기록이 그대로 이어진다.
 */
export type ProfileKind = 'child' | 'self';
export interface Profile { id: string; label: string; kind: ProfileKind }
export interface Profiles { active: string; list: Profile[] }
const PROFILES_KEY = 'baeusem:profiles:v1';
const DEFAULT_PROFILES: Profiles = { active: 'main', list: [{ id: 'main', label: '우리 아이', kind: 'child' }] };
const keyOf = (id: string) => (id === 'main' ? STORAGE_KEY : `${STORAGE_KEY}:${id}`);
let profiles: Profiles = DEFAULT_PROFILES;
let profileSnap: Profiles = DEFAULT_PROFILES;
let profilesLoaded = false;
function loadProfiles() {
  if (profilesLoaded || typeof window === 'undefined') return;
  profilesLoaded = true;
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    const p = raw ? (JSON.parse(raw) as Profiles) : null;
    if (p && Array.isArray(p.list) && p.list.length && p.list.some((x) => x.id === p.active)) profiles = p;
  } catch {
    /* 저장소 없음 */
  }
  profileSnap = { ...profiles, list: [...profiles.list] };
}
function saveProfiles() {
  try {
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    /* 저장소 없음 */
  }
}
const currentKey = () => {
  loadProfiles();
  return keyOf(profiles.active);
};

let state: State = { data: emptyData(), ready: false, storageOk: true, loadError: null };
const listeners = new Set<() => void>();
const SERVER_STATE: State = { data: emptyData(), ready: false, storageOk: true, loadError: null };

function emit() {
  for (const l of listeners) l();
}

function load() {
  if (state.ready || typeof window === 'undefined') return;
  let storageOk = true;
  let data = emptyData();
  let loadError: string | null = null;
  try {
    const raw = window.localStorage.getItem(currentKey());
    if (raw) {
      const parsed = myDataSchema.safeParse(JSON.parse(raw));
      if (parsed.success) data = parsed.data;
      else loadError = '저장된 기록 형식을 읽지 못했습니다. 기존 기록은 지우지 않았습니다.';
    }
    window.localStorage.setItem('baeusem:probe', '1');
    window.localStorage.removeItem('baeusem:probe');
  } catch {
    storageOk = false;
  }
  state = { data, ready: true, storageOk, loadError };
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === currentKey() || e.key === PROFILES_KEY) {
      if (e.key === PROFILES_KEY) profilesLoaded = false;
      state = { ...state, ready: false };
      load();
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export function updateMy(fn: (d: MyData) => MyData) {
  load();
  const next = { ...fn(state.data), updatedAt: new Date().toISOString() };
  let storageOk = state.storageOk;
  // 읽기에 실패한 기존 기록이 있으면 덮어쓰지 않는다
  if (!state.loadError) {
    try {
      window.localStorage.setItem(currentKey(), JSON.stringify(next));
      storageOk = true;
    } catch {
      storageOk = false;
    }
  }
  state = { ...state, data: next, storageOk };
  emit();
}

export function replaceMy(data: MyData) {
  state = { ...state, loadError: null };
  updateMy(() => data);
}

export function clearMy() {
  try {
    window.localStorage.removeItem(currentKey());
  } catch {
    /* 저장소 없음 */
  }
  state = { ...state, data: emptyData(), loadError: null };
  emit();
}

export function useMy(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => SERVER_STATE,
  );
}

/* ───────── 기록장(사람) 고르기 ───────── */
const profileListeners = new Set<() => void>();
function profilesChanged() {
  profileSnap = { ...profiles, list: [...profiles.list] };
  for (const l of profileListeners) l();
  state = { data: emptyData(), ready: false, storageOk: true, loadError: null };
  load();
  emit();
}

export function useProfiles(): Profiles {
  return useSyncExternalStore(
    (l) => {
      profileListeners.add(l);
      return () => profileListeners.delete(l);
    },
    () => {
      loadProfiles();
      return profileSnap;
    },
    () => DEFAULT_PROFILES,
  );
}

export function switchProfile(id: string) {
  loadProfiles();
  if (!profiles.list.some((p) => p.id === id) || profiles.active === id) return;
  profiles = { ...profiles, active: id };
  saveProfiles();
  profilesChanged();
}

export function addProfile(kind: ProfileKind, label: string) {
  loadProfiles();
  const id = `p${Date.now().toString(36)}`;
  profiles = { active: id, list: [...profiles.list, { id, label: label.slice(0, 20) || (kind === 'self' ? '나' : '아이'), kind }] };
  saveProfiles();
  profilesChanged();
}

export function renameProfile(id: string, label: string) {
  loadProfiles();
  profiles = { ...profiles, list: profiles.list.map((p) => (p.id === id ? { ...p, label: label.slice(0, 20) || p.label } : p)) };
  saveProfiles();
  profileSnap = { ...profiles, list: [...profiles.list] };
  for (const l of profileListeners) l();
}

/** 지금 기록장을 지우고 목록에서도 뺀다 (첫 기록장은 내용만 지움) */
export function removeActiveProfile() {
  loadProfiles();
  const id = profiles.active;
  try {
    window.localStorage.removeItem(keyOf(id));
  } catch {
    /* 저장소 없음 */
  }
  if (id !== 'main') profiles = { active: 'main', list: profiles.list.filter((p) => p.id !== id) };
  saveProfiles();
  profilesChanged();
}

/* ───────── 전체 기록장 묶음 (구글 드라이브 동기화·전체 백업용) ───────── */
export interface Bundle { app: 'baeusem'; v: 1; savedAt: string; profiles: Profiles; records: Record<string, MyData> }

export function exportBundle(): Bundle {
  loadProfiles();
  const records: Record<string, MyData> = {};
  for (const p of profiles.list) {
    try {
      const raw = window.localStorage.getItem(keyOf(p.id));
      const parsed = raw ? myDataSchema.safeParse(JSON.parse(raw)) : null;
      records[p.id] = parsed?.success ? parsed.data : emptyData();
    } catch {
      records[p.id] = emptyData();
    }
  }
  return { app: 'baeusem', v: 1, savedAt: new Date().toISOString(), profiles: { ...profiles, list: [...profiles.list] }, records };
}

/** 가장 최근에 고친 기록장의 시각 (동기화 비교용) */
export function latestUpdate(b: Bundle): string {
  return Object.values(b.records).reduce((m, r) => (r.updatedAt > m ? r.updatedAt : m), '');
}

export function importBundle(b: Bundle): boolean {
  if (!['baeusem', 'eduieum'].includes(b?.app) || !b.profiles?.list?.length) return false;   // 'eduieum'은 2026-12-16 이름 바꾸기 전에 내보낸 파일
  const records: Record<string, MyData> = {};
  for (const p of b.profiles.list) {
    const r = myDataSchema.safeParse(b.records?.[p.id]);
    records[p.id] = r.success ? r.data : emptyData();
  }
  try {
    for (const p of b.profiles.list) window.localStorage.setItem(keyOf(p.id), JSON.stringify(records[p.id]));
    profiles = { active: b.profiles.list.some((p) => p.id === b.profiles.active) ? b.profiles.active : b.profiles.list[0]!.id, list: b.profiles.list };
    saveProfiles();
  } catch {
    return false;
  }
  profilesChanged();
  return true;
}
