// 정적 사이트·미리보기: 대학 자료는 /data/univ/ 파일에서 받아 온다
declare const __DATA_BASE__: string;
const DATA_BASE = typeof __DATA_BASE__ !== 'undefined' ? __DATA_BASE__ : '';
import type { UnivDept, UnivGalleryFile, UnivHistoryFile, UnivIndex, UnivScholarshipFile } from '@/lib/data/universities';
const get = (p: string) => fetch(p).then((r) => (r.ok ? r.json() : null)).catch(() => null);
let index: Promise<UnivIndex | null> | null = null;
const depts = new Map<string, Promise<UnivDept[] | null>>();
export const getUnivIndex = () => (index ??= get(`${DATA_BASE}data/univ/index.json`));
export const getUnivDepts = (code: string) => {
  if (!/^\d+$/.test(code)) return Promise.resolve(null);
  if (!depts.has(code)) depts.set(code, get(`${DATA_BASE}data/univ/${code}.json`));
  return depts.get(code)!;
};
let scholarship: Promise<UnivScholarshipFile | null> | null = null;
export const getUnivScholarship = () => (scholarship ??= get(`${DATA_BASE}data/univ/scholarship.json`));
let history: Promise<UnivHistoryFile | null> | null = null;
export const getUnivHistory = () => (history ??= get(`${DATA_BASE}data/univ/history.json`));
let gallery: Promise<UnivGalleryFile | null> | null = null;
export const getUnivGallery = () => (gallery ??= get(`${DATA_BASE}data/univ/gallery.json`));
let deptNames: Promise<Record<string, string[]> | null> | null = null;
export const getUnivDeptNames = () => (deptNames ??= get(`${DATA_BASE}data/univ/dept-names.json`));
