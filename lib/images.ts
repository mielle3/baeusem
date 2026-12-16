/**
 * 학교·학원 그림. 공공자료(NEIS·교육청·대학알리미)에는 사진이 없어서, 따로 받은 그림을 이 목록 하나로 붙인다.
 * 목록 파일: data/processed/images.json (scripts/images-registry.ts). 그림이 있으면 상세 화면·링크 미리보기에 무조건 쓴다.
 */
import registry from '@/data/processed/images.json';

export interface EntityImage {
  /** 사이트 안 주소 (/assets/img/…) */
  src: string;
  kind: 'photo' | 'logo';
  alt: string;
  /** 저작자 */
  credit: string;
  /** 이용 허락 (예: CC BY-SA 4.0) */
  license: string;
  /** 원본 파일 화면 */
  sourceUrl: string;
  /** 어디서 받았는지 (예: 위키미디어 공용, 학원 제공) */
  via: string;
}
export interface ImageRegistry {
  univ: Record<string, EntityImage>;
  academy: Record<string, EntityImage>;
}

const reg = registry as ImageRegistry;
export const univImage = (code: string): EntityImage | null => reg.univ?.[code] ?? null;
export const academyImage = (id: string): EntityImage | null => reg.academy?.[id] ?? null;
