/**
 * NEIS 학원 분야(REALM_SC_NM) → 화면 분야 묶음.
 * 원문 예: '입시.검정 및 보습', '예능(대)', '국제화', '기예(대)', '직업기술', '기타(대)', '종합(대)', '독서실', '인문사회(대)', '정보', '특수교육(대)'
 */
export type RealmGroup = 'tutoring' | 'arts' | 'lang' | 'craft' | 'vocational' | 'humanities' | 'it' | 'general' | 'reading' | 'etc';

export const REALMS: { id: RealmGroup; label: string; hint: string }[] = [
  { id: 'tutoring', label: '입시·보습', hint: '국어·영어·수학 등 교과' },
  { id: 'arts', label: '예체능', hint: '음악·미술·무용·체육' },
  { id: 'lang', label: '외국어', hint: '어학·실용외국어' },
  { id: 'craft', label: '기예', hint: '실용음악·댄스·요리·바둑 등' },
  { id: 'vocational', label: '직업기술', hint: '컴퓨터·미용·간호조무·사무 등' },
  { id: 'humanities', label: '인문사회', hint: '고시·자격시험 등' },
  { id: 'it', label: '정보', hint: '정보처리·코딩' },
  { id: 'general', label: '종합', hint: '여러 분야를 함께 운영' },
  { id: 'reading', label: '독서실', hint: '독서실·스터디카페 등록 시설' },
  { id: 'etc', label: '기타', hint: '그 밖의 분야' },
];
export const REALM_LABEL = Object.fromEntries(REALMS.map((r) => [r.id, r.label])) as Record<RealmGroup, string>;

export function realmGroupOf(raw: string | null | undefined): RealmGroup {
  const r = raw ?? '';
  if (/입시|보습/.test(r)) return 'tutoring';
  if (/예능/.test(r)) return 'arts';
  if (/국제화/.test(r)) return 'lang';
  if (/기예/.test(r)) return 'craft';
  if (/직업기술/.test(r)) return 'vocational';
  if (/인문사회/.test(r)) return 'humanities';
  if (/^정보/.test(r)) return 'it';
  if (/종합/.test(r)) return 'general';
  if (/독서실/.test(r)) return 'reading';
  return 'etc';
}
