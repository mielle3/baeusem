// 정적 사이트·미리보기: 학교 자료는 /data/s/<묶음>.json, 지역별 목록은 /data/sr/<지역ID>.json
declare const __DATA_BASE__: string;
const DATA_BASE = typeof __DATA_BASE__ !== 'undefined' ? __DATA_BASE__ : '';
import { SCHOOL_CODE, schoolBucket, type SchoolBucket, type SchoolBreaks, type SchoolIndex, type SchoolListRow } from '@/lib/school-page.mjs';
const get = (p: string) => fetch(p).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export const getSchoolBucket = (code: string): Promise<SchoolBucket | null> => (SCHOOL_CODE.test(code) ? get(`${DATA_BASE}data/s/${schoolBucket(code)}.json`) : Promise.resolve(null));
export const getRegionSchools = (id: string): Promise<SchoolListRow[] | null> => get(`${DATA_BASE}data/sr/${encodeURIComponent(id)}.json`);
let index: Promise<SchoolIndex | null> | null = null;
export const getSchoolIndex = () => (index ??= get(`${DATA_BASE}data/schools-index.json`));
let breaks: Promise<SchoolBreaks | null> | null = null;
export const getSchoolBreaks = () => (breaks ??= get(`${DATA_BASE}data/school-breaks.json`));
