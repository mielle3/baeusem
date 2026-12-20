export type School = {
  code: string; name: string; en?: string; kind: string; office: string; officeName: string; sub?: string;
  found?: string; coed?: string; hsType?: string; special?: string; track?: string; day?: string;
  zip?: string; addr?: string; addr2?: string; tel?: string; fax?: string; web?: string;
  opened?: string; anniv?: string; loaded?: string; region?: string;
};
export type GradeTable = Record<string, Record<string, { p50: number; academies: number } | null>>;
export type SchoolArea = { id: string; short: string; zone: string; academies: number; gf: GradeTable };
export type SchoolBucket = { at: string; nation: GradeTable; areas: Record<string, SchoolArea>; s: Record<string, School> };
export type SchoolListRow = [code: string, name: string, kind: string, found: string];
export const SCHOOL_BUCKETS: number;
export function schoolBucket(code: string): number;
export function gradeOf(kind: string): 'elementary' | 'middle' | 'high' | null;
export function schoolMeta(s: School, area?: SchoolArea | null): { title: string; description: string };
export function schoolBody(s: School, area: SchoolArea | null | undefined, nation: GradeTable | null | undefined, o?: { url?: string; fetchedAt?: string }): string;
export function schoolLd(s: School, url: string): string;
export function schoolBundles(file: { fetchedAt: string; schools: School[] }, stats: unknown): { buckets: SchoolBucket[]; lists: Record<string, SchoolListRow[]> };
export function renderSchoolPage(shell: string, s: School, area: SchoolArea | null | undefined, nation: GradeTable | null | undefined, o: { siteUrl: string; brand: string; fetchedAt?: string }): string;
