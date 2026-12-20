export const BUCKETS: number;
export function bucketOf(id: string): number;
export function academyIndexable(a: unknown): boolean;
export function academyMeta(a: unknown): { title: string; description: string; robots: { index: boolean; follow: boolean } };
/** 지역 학교 목록 한 줄 [코드, 이름, 학교급, 설립, 동] (lib/school-page.mjs SchoolListRow와 같음) */
type SchoolRow = [string, string, string, string, string?];
export function nearSchoolsHtml(a: { address?: { road?: string | null; detail?: string | null }; zone?: string | null }, regionId: string, rows: SchoolRow[] | null | undefined): string;
export function academyBody(a: unknown, regionId?: string | null, image?: unknown, url?: string, schools?: SchoolRow[] | null): string;
export function renderAcademyPage(shell: string, a: unknown, o: { siteUrl: string; brand: string; regionId?: string | null; image?: unknown; schools?: SchoolRow[] | null }): string;
export function kvTable(rows: [string, unknown][]): string;
