// 미리보기: 지역 요약 수치(약 170KB)를 묶어 넣는다
import data from '../../data/processed/region-stats.json';
import type { RegionStats } from '@/lib/data/regions';
export const getRegionStats = (): RegionStats | null => data as unknown as RegionStats;
