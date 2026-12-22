import { z } from 'zod';

/**
 * '우리 아이 기록' — 이 기기에만 저장되는 개인 기록 (명세 6.5 확장).
 * 실명·학교명·연락처는 받지 않는다(반·번호·담임 호칭은 보호자가 원하면 적음). 서버·분석 도구로 보내지 않는다.
 */

export const STORAGE_KEY = 'baeusem:my:v1';

const id = z.string().min(1).max(64);
const text = (max: number) => z.string().max(max);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const won = z.number().int().min(0).max(100_000_000).nullable();

export const periodSchema = z.object({
  value: z.number().int().min(1).max(60).nullable(),
  unit: z.enum(['month', 'weeks', 'days', 'session', 'term', 'course', 'unknown']),
});

export const childSchema = z.object({
  nickname: text(20),
  birthYear: z.number().int().min(1990).max(2100),
  /** 조기 입학 -1 / 보통 0 / 유예 +1 */
  gradeOffset: z.number().int().min(-1).max(1).default(0),
});

export const sessionSchema = z.object({
  day: z.number().int().min(0).max(6), // 0 = 월요일
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
});

export const enrollmentSchema = z.object({
  id,
  /** 공개 학원정보와 연결한 경우 */
  academyId: z.string().max(64).nullable(),
  name: text(80),
  subject: text(20),
  fee: won,
  feePeriod: periodSchema,
  extraFees: won,
  startOn: isoDate.nullable(),
  endOn: isoDate.nullable(),
  sessions: z.array(sessionSchema).max(14),
  memo: text(2000),
});

export const consultationSchema = z.object({
  id,
  academyId: z.string().max(64).nullable(),
  academyName: text(80),
  date: isoDate,
  course: text(80),
  quotedFee: won,
  period: periodSchema,
  totalMinutes: z.number().int().min(0).max(100_000).nullable(),
  requiredExtras: won,
  optionalExtras: won,
  schedule: text(200),
  memo: text(4000),
  toCheck: text(2000),
});

export const journalSchema = z.object({
  id,
  date: isoDate,
  title: text(120),
  body: text(20_000),
  tags: z.array(text(20)).max(10),
});

export const todoSchema = z.object({
  id,
  text: text(200),
  due: isoDate.nullable(),
  done: z.boolean(),
});

export const compareItemSchema = z.object({
  academyId: z.string().max(64),
  name: text(80),
  courseId: z.string().max(80).nullable(),
});

/** 학년도별 학교생활 (초1~고3). 학교명·실명은 받지 않는다 */
export const schoolYearSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  classNo: text(10).default(''),
  number: text(10).default(''),
  teacher: text(40).default(''),
  care: text(120).default(''),
  afterSchool: text(500).default(''),
  memo: text(2000).default(''),
  /** 대학 학년도 */
  univ: text(60).default(''),
  major: text(60).default(''),
  studentNo: text(20).default(''),
  advisor: text(40).default(''),
  club: text(120).default(''),
  credits: text(40).default(''),
  courses: text(1000).default(''),
});

export const memoSchema = z.object({
  id,
  title: text(120),
  body: text(20_000),
  updatedAt: z.string(),
});

export const myDataSchema = z.object({
  version: z.literal(1),
  child: childSchema.nullable(),
  enrollments: z.array(enrollmentSchema).max(200),
  consultations: z.array(consultationSchema).max(500),
  journal: z.array(journalSchema).max(5000),
  todos: z.array(todoSchema).max(1000),
  compare: z.array(compareItemSchema).max(3),
  school: z.array(schoolYearSchema).max(30).default([]),
  memos: z.array(memoSchema).max(2000).default([]),
  updatedAt: z.string(),
});

export type MyData = z.infer<typeof myDataSchema>;
export type Enrollment = z.infer<typeof enrollmentSchema>;
export type Consultation = z.infer<typeof consultationSchema>;
export type JournalEntry = z.infer<typeof journalSchema>;
export type Todo = z.infer<typeof todoSchema>;
export type Child = z.infer<typeof childSchema>;
export type CompareItem = z.infer<typeof compareItemSchema>;
export type SchoolYear = z.infer<typeof schoolYearSchema>;
export type Memo = z.infer<typeof memoSchema>;

export function emptyData(): MyData {
  return { version: 1, child: null, enrollments: [], consultations: [], journal: [], todos: [], compare: [], school: [], memos: [], updatedAt: new Date(0).toISOString() };
}

/** 가져오기 파일 검증. 실패하면 기존 기록을 건드리지 않는다 */
export function parseImport(json: string): { ok: true; data: MyData } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'JSON 파일이 아닙니다.' };
  }
  const r = myDataSchema.safeParse(raw);
  if (!r.success) return { ok: false, error: '파일 형식이 맞지 않습니다. 이 서비스에서 내보낸 파일인지 확인해 주세요.' };
  return { ok: true, data: r.data };
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
