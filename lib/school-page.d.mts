export type School = {
  code: string; name: string; en?: string; kind: string; office: string; officeName: string; sub?: string;
  found?: string; coed?: string; hsType?: string; special?: string; track?: string; day?: string;
  zip?: string; addr?: string; addr2?: string; tel?: string; fax?: string; web?: string;
  opened?: string; anniv?: string; loaded?: string; region?: string; majors?: string[];
  /** 45일 전부터 앞으로 100일까지의 큰 학사 일정 [시작, 끝, 이름] */
  sched?: [string, string, string][];
  /** 7일 치 점심 [날짜, 음식들, 열량(kcal)] */
  meals?: [string, string[], string][];
  /** 같은 동 학원·교습소 수 */
  near?: number;
};
export type GradeTable = Record<string, Record<string, { p50: number; academies: number } | null>>;
export type SchoolArea = { id: string; short: string; zone: string; academies: number; gf: GradeTable; brk?: Partial<Record<'초등' | '중학' | '고등', BreakStat>> };
export type SchoolBucket = { at: string; schedAt?: string; mealsAt?: string; nation: GradeTable; areas: Record<string, SchoolArea>; s: Record<string, School> };
export type SchoolListRow = [code: string, name: string, kind: string, found: string, dong?: string];
export const SCHOOL_BUCKETS: number;
export const SCHOOL_CODE: RegExp;
export function schoolBucket(code: string): number;
export function gradeOf(kind: string): 'elementary' | 'middle' | 'high' | null;
export function schoolIndexable(s: Partial<Pick<School, 'sched' | 'meals'>> & object): boolean;
export function schoolMeta(s: School, area?: SchoolArea | null, today?: string): { title: string; description: string; robots: { index: boolean; follow: boolean } };
export function schoolBody(s: School, area: SchoolArea | null | undefined, nation: GradeTable | null | undefined, o?: { url?: string; fetchedAt?: string; siblings?: SchoolListRow[] | null; schedAt?: string; mealsAt?: string; today?: string }): string;
export function schoolLd(s: School, url: string): string;
export type SchoolIndexRow = [code: string, name: string, kind: string, where: string];
export type SchoolIndex = { fetchedAt: string; total: number; rows: SchoolIndexRow[] };
export type BreakStat = [mode: string, first: string, last: string, schools: number];
export type BreakKind = '초등' | '중학' | '고등';
export type SchoolBreaks = { at: string; regions: Record<string, Record<string, BreakStat>>; offices: Record<string, Record<string, BreakStat>>; nation: Partial<Record<BreakKind, { start: BreakStat; n: number; long: number; open: BreakStat | null }>> };
export function schoolBundles(file: { fetchedAt: string; schools: School[] }, stats: unknown, sched?: { fetchedAt: string; schools: Record<string, [string, string, string][]> } | null, meals?: { fetchedAt: string; schools: Record<string, [string, string[], string][]> } | null, dongCounts?: Map<string, Map<string, number>>): { buckets: SchoolBucket[]; lists: Record<string, SchoolListRow[]>; index: SchoolIndexRow[]; fetchedAt: string; total: number; breaks: SchoolBreaks | null };
export function renderSchoolPage(shell: string, s: School, area: SchoolArea | null | undefined, nation: GradeTable | null | undefined, o: { siteUrl: string; brand: string; fetchedAt?: string; siblings?: SchoolListRow[] | null; schedAt?: string; mealsAt?: string }): string;
