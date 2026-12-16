'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { siteConfig } from '@/lib/config';
import { exportBundle, importBundle, latestUpdate, useMy, type Bundle } from './store';
import { fmtDateTime } from '@/lib/labels';

/**
 * 저장 방식 두 가지
 *   device: 이 기기(브라우저)에만 저장 — 기본값, 로그인 없음
 *   drive : 이 기기 + 본인 구글 드라이브 ‘앱 전용 공간(appDataFolder)’에 사본 — 고칠 때마다 자동 저장
 * 어느 쪽이든 기록은 먼저 이 기기에 저장된다. 배우셈 서버는 없고 기록을 받지 않는다.
 * 권한은 drive.appdata(이 앱이 만든 파일만) 하나.
 */
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE = 'baeusem-records.json';
const OLD_FILE = 'eduieum-records.json';   // 2026-12-16 이름 바꾸기 전 파일: 찾아서 다음 저장 때 새 이름으로 바꾼다
const API = 'https://www.googleapis.com/drive/v3';
const UP = 'https://www.googleapis.com/upload/drive/v3';
const K_MODE = 'baeusem:store-mode';
const K_LAST = 'baeusem:drive-last';
const K_TOKEN = 'baeusem:drive-token'; // 탭을 새로 고쳐도 1시간 안에는 다시 로그인하지 않게 (sessionStorage)

type Mode = 'device' | 'drive';
type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
declare global {
  interface Window { google?: { accounts: { oauth2: { initTokenClient: (c: { client_id: string; scope: string; callback: (r: { access_token?: string; error?: string; expires_in?: number }) => void; error_callback?: (e: { type?: string }) => void }) => TokenClient } } } }
}

/* ───────── 공유 상태 (상단 막대·설정 탭이 같이 씀) ───────── */
interface State { mode: Mode; busy: boolean; msg: string; last: string | null; token: { v: string; exp: number } | null }
let state: State = { mode: 'device', busy: false, msg: '', last: null, token: null };
let loaded = false;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
const ls = {
  get: (k: string, s: Storage | undefined = globalThis.localStorage) => { try { return s?.getItem(k) ?? null; } catch { return null; } },
  set: (k: string, v: string | null, s: Storage | undefined = globalThis.localStorage) => { try { if (v == null) s?.removeItem(k); else s?.setItem(k, v); } catch { /* 저장소 없음 */ } },
};
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  let token: State['token'] = null;
  try { token = JSON.parse(ls.get(K_TOKEN, sessionStorage) ?? 'null'); } catch { /* 없음 */ }
  state = { ...state, mode: ls.get(K_MODE) === 'drive' ? 'drive' : 'device', last: ls.get(K_LAST), token: token && token.exp > Date.now() + 60_000 ? token : null };
}
function useDrive() {
  return useSyncExternalStore((f) => { load(); subs.add(f); return () => subs.delete(f); }, () => (load(), state), () => state);
}

/* ───────── 구글 로그인·드라이브 ───────── */
let client: TokenClient | null = null;
let waiter: ((t: string | null) => void) | null = null;

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('구글 로그인 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));
    document.head.appendChild(s);
  });
}
const validToken = () => (state.token && state.token.exp > Date.now() + 60_000 ? state.token.v : null);

/** 반드시 누름(클릭) 안에서 불러야 로그인 창이 막히지 않는다 */
async function getToken(): Promise<string | null> {
  const t = validToken();
  if (t) return t;
  await loadGis();
  if (!client) {
    client = window.google!.accounts.oauth2.initTokenClient({
      client_id: siteConfig.googleClientId,
      scope: SCOPE,
      callback: (r) => {
        if (r.access_token) {
          const token = { v: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 };
          ls.set(K_TOKEN, JSON.stringify(token), sessionStorage);
          set({ token });
        }
        waiter?.(r.access_token ?? null);
        waiter = null;
      },
      error_callback: () => { waiter?.(null); waiter = null; },
    });
  }
  return new Promise((res) => { waiter = res; client!.requestAccessToken({ prompt: '' }); });
}

async function call(t: string, url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${t}`, ...(init.headers ?? {}) } });
  if (r.status === 401) { ls.set(K_TOKEN, null, sessionStorage); set({ token: null }); throw new Error('구글 로그인이 끝났습니다. 다시 눌러 주세요.'); }
  if (!r.ok) throw new Error(`구글 드라이브 응답 오류 (${r.status})`);
  return r;
}
async function findFile(t: string): Promise<string | null> {
  const r = await call(t, `${API}/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${FILE}' or name='${OLD_FILE}'`)}&fields=files(id)`);
  return ((await r.json()).files?.[0]?.id as string | undefined) ?? null;
}
function markSynced() { const now = new Date().toISOString(); ls.set(K_LAST, now); set({ last: now }); }
async function upload(t: string, b: Bundle) {
  const id = await findFile(t);
  const body = JSON.stringify(b);
  if (id) {
    await call(t, `${UP}/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
    await call(t, `${API}/files/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FILE }) });   // 옛 이름 파일이면 새 이름으로
  } else {
    const bd = 'baeusem' + Date.now();
    const multi = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--`;
    await call(t, `${UP}/files?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${bd}` }, body: multi });
  }
  markSynced();
}
async function download(t: string): Promise<Bundle | null> {
  const id = await findFile(t);
  if (!id) return null;
  return (await (await call(t, `${API}/files/${id}?alt=media`)).json()) as Bundle;
}
async function removeRemote(t: string) {
  const id = await findFile(t);
  if (id) await call(t, `${API}/files/${id}`, { method: 'DELETE' });
}

type Kind = 'sync' | 'push' | 'pull' | 'remove';
async function run(kind: Kind): Promise<boolean> {
  if (state.busy) return false;
  set({ busy: true, msg: '' });
  try {
    const t = await getToken();
    if (!t) { set({ msg: '구글 로그인이 취소되었습니다.' }); return false; }
    const local = exportBundle();
    if (kind === 'remove') { await removeRemote(t); ls.set(K_LAST, null); set({ last: null, msg: '구글 드라이브의 사본을 삭제했습니다. 이 기기의 기록은 유지됩니다.' }); return true; }
    if (kind === 'push') { await upload(t, local); set({ msg: '이 기기의 기록을 구글 드라이브에 저장했습니다.' }); return true; }
    const remote = await download(t);
    if (!remote) {
      if (kind === 'pull') { set({ msg: '드라이브에 저장된 기록이 없습니다. 기록이 있는 기기에서 먼저 구글 드라이브를 선택해 주세요.' }); return false; }
      await upload(t, local); set({ msg: '구글 드라이브에 저장했습니다. 휴대폰·PC에서 같은 계정으로 구글 드라이브를 선택하면 같은 기록을 볼 수 있습니다.' }); return true;
    }
    const rT = latestUpdate(remote), lT = latestUpdate(local);
    const localNew = lT > (state.last ?? '');
    if (kind === 'pull' || rT > lT) {
      if (kind === 'sync' && localNew && lT !== rT && !confirm('이 기기와 구글 드라이브 모두에 새로 수정한 기록이 있습니다.\n\n[확인] 드라이브 기록으로 바꾸기\n[취소] 이 기기 기록을 드라이브에 저장하기')) { await upload(t, local); set({ msg: '이 기기의 기록을 드라이브에 저장했습니다.' }); return true; }
      if (kind === 'pull' && lT > rT && !confirm('이 기기의 기록이 드라이브보다 최신입니다. 드라이브 기록으로 바꿀까요?')) { set({ msg: '불러오기를 취소했습니다.' }); return false; }
      if (!importBundle(remote)) { set({ msg: '드라이브 파일을 읽지 못했습니다. 이 기기 기록은 그대로입니다.' }); return false; }
      markSynced();
      set({ msg: `드라이브의 기록을 가져왔습니다 (${fmtDateTime(rT)} 수정본).` });
    } else if (lT > rT) {
      await upload(t, local); set({ msg: '이 기기의 최신 기록을 드라이브에 저장했습니다.' });
    } else { markSynced(); set({ msg: '이미 같은 기록입니다.' }); }
    return true;
  } catch (e) {
    set({ msg: (e as Error).message || '동기화 중 문제가 생겼습니다.' });
    return false;
  } finally { set({ busy: false }); }
}

async function chooseMode(m: Mode) {
  if (m === state.mode) return;
  if (m === 'drive') {
    if (await run('sync')) { ls.set(K_MODE, 'drive'); set({ mode: 'drive' }); }
  } else {
    ls.set(K_MODE, 'device');
    set({ mode: 'device', msg: '이제 이 기기에만 저장합니다. 구글 드라이브의 사본은 유지되며, 설정·백업에서 삭제할 수 있습니다.' });
  }
}

/* ───────── 학습 기록 맨 위: 저장 방식 고르기 ───────── */
export function StorageMode() {
  const s = useDrive();
  const { data } = useMy();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const first = useRef(true);

  // 구글 모드: 고친 뒤 5초 있다가 드라이브에도 저장 (로그인이 살아 있을 때만; 로그인은 누름 안에서만 열 수 있음)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (s.mode !== 'drive' || !validToken()) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const t = validToken();
      if (t) upload(t, exportBundle()).then(() => set({ msg: '' })).catch((e) => set({ msg: (e as Error).message }));
    }, 5_000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [data.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!siteConfig.googleClientId) return null;
  const live = s.mode === 'drive' && !!s.token && s.token.exp > Date.now();
  const status = s.busy ? '구글 드라이브와 동기화 중…'
    : s.msg ? s.msg
    : s.mode === 'device' ? '현재 브라우저에만 저장됩니다. 다른 기기에서 보려면 구글 드라이브를 선택하세요.'
    : live ? `수정할 때마다 구글 드라이브에도 저장됩니다${s.last ? ` · 마지막 ${fmtDateTime(s.last)}` : ''}.`
    : `구글 로그인이 끝났습니다. ‘지금 동기화’를 누르면 다른 기기에서 수정한 내용을 가져옵니다${s.last ? ` · 마지막 ${fmtDateTime(s.last)}` : ''}.`;
  return (
    <div className="store-mode" role="group" aria-labelledby="store-mode-h">
      <span id="store-mode-h" className="store-mode-h">저장 위치</span>
      <div className="store-seg">
        <button type="button" aria-pressed={s.mode === 'device'} disabled={s.busy} onClick={() => chooseMode('device')}>이 기기에만</button>
        <button type="button" aria-pressed={s.mode === 'drive'} disabled={s.busy} onClick={() => chooseMode('drive')}>이 기기 + 구글 드라이브</button>
      </div>
      {s.mode === 'drive' && !live && <button type="button" className="btn sm" disabled={s.busy} onClick={() => run('sync')}>지금 동기화</button>}
      {live && <button type="button" className="btn sm ghost" disabled={s.busy} onClick={() => run('sync')}>다시 동기화</button>}
      <p className="store-mode-s small" role="status">{status}</p>
    </div>
  );
}

/* ───────── 설정·백업 탭: 자세한 설명과 수동 단추 ───────── */
export function DriveSync() {
  const s = useDrive();
  if (!siteConfig.googleClientId) return null;
  return (
    <div className="card stack drive-sync">
      <h3>저장 위치: 이 기기 또는 구글 드라이브</h3>
      <table className="kv-table small">
        <tbody>
          <tr><th scope="row">이 기기에만</th><td>로그인 없이 현재 브라우저에 저장합니다. 다른 기기에서는 볼 수 없고, 브라우저 데이터를 삭제하면 기록도 삭제됩니다.</td></tr>
          <tr><th scope="row">이 기기 + 구글 드라이브</th><td>이 기기와 본인 구글 드라이브의 앱 전용 공간에 함께 저장합니다. 같은 구글 계정으로 로그인하면 휴대폰과 PC에서 같은 기록을 볼 수 있습니다. 모든 기록장이 함께 저장됩니다.</td></tr>
          <tr><th scope="row">배우셈이 받는 것</th><td>없습니다. 기록은 브라우저와 구글 사이에서만 전송되며, 배우셈은 드라이브의 다른 파일에 접근할 수 없습니다.</td></tr>
        </tbody>
      </table>
      <p className="small sub">지금: <strong>{s.mode === 'drive' ? '이 기기 + 구글 드라이브' : '이 기기에만'}</strong>{s.last ? ` · 마지막 동기화 ${fmtDateTime(s.last)}` : ''} · 저장 위치는 학습 기록 맨 위에서 바꿀 수 있습니다.</p>
      <div className="row">
        <button className="btn" type="button" disabled={s.busy} onClick={() => run('push')}>이 기기 기록을 드라이브에 덮어쓰기</button>
        <button className="btn" type="button" disabled={s.busy} onClick={() => run('pull')}>드라이브 기록으로 바꾸기</button>
        <button className="btn ghost" type="button" disabled={s.busy} onClick={() => { if (confirm('구글 드라이브의 배우셈 사본을 삭제할까요? 이 기기의 기록은 유지됩니다.')) void run('remove').then((ok) => { if (ok) void chooseMode('device'); }); }}>드라이브 사본 삭제</button>
      </div>
      {s.msg && <p className="small sub" role="status">{s.msg}</p>}
    </div>
  );
}
