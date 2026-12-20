export const BUCKETS: number;
export function bucketOf(id: string): number;
export function academyMeta(a: unknown): { title: string; description: string };
export function academyBody(a: unknown, regionId?: string | null, image?: unknown): string;
export function renderAcademyPage(shell: string, a: unknown, o: { siteUrl: string; brand: string; regionId?: string | null; image?: unknown }): string;
export function kvTable(rows: [string, unknown][]): string;
