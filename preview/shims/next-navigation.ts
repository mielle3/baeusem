import { useSyncExternalStore } from 'react';
import { getLoc, navigate, subscribe, back } from '../router';

export class NotFoundError extends Error {}
export function notFound(): never {
  throw new NotFoundError('not found');
}
export function useSearchParams() {
  return useSyncExternalStore(subscribe, () => getLoc().query, () => getLoc().query);
}
export function useRouter() {
  return { push: navigate, replace: (h: string) => navigate(h, false), back };
}
export function usePathname() {
  return useSyncExternalStore(subscribe, () => getLoc().path, () => getLoc().path);
}
