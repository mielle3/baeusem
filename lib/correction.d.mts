export const CORRECTION_EMAIL: string;
export const MAIL_WORKER: string;
export const TELEGRAM_CHAT_ID: string;
export const FIELDS: { academy: string[]; school: string[]; univ: string[] };
export function correctionMailto(name: string, id: string, url: string): string;
export function correctionFormHtml(kind: 'academy' | 'school' | 'univ', name: string, id: string, url: string): string;
export function classifyCorrection(f: { website?: unknown; body?: string; contact?: string }): 'spam' | 'ad' | 'ok';
export function isSpam(f: { website?: unknown; body?: string; contact?: string }): boolean;
