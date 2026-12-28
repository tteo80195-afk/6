import { persisted } from './store';
import type { Text } from './game';

export type Lang = 'lt' | 'en';
export const lang = persisted<Lang>('lang', 'lt');

/** Tekstas dabartine kalba: vertimai laikomi šalia vietos, kurioje naudojami. */
export const L = (lt: string, en: string) => (lang.value === 'lt' ? lt : en);
export const T = (t: Text) => (lang.value === 'lt' ? t[0] : t[1]);

/** Lietuviška daugiskaita: 1 raundas, 2 raundai, 10 raundų. */
export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a >= 10 && a <= 20) return many;
  return b === 1 ? one : b >= 2 && b <= 9 ? few : many;
}

const nf: Record<string, Intl.NumberFormat> = {};
export function num(x: number, d = 0, min = d) {
  const k = lang.value + d + '-' + min;
  nf[k] ??= new Intl.NumberFormat(lang.value === 'lt' ? 'lt-LT' : 'en-GB', { minimumFractionDigits: min, maximumFractionDigits: d });
  return nf[k].format(x);
}
/** Kreditai saugomi šimtosiomis dalimis. */
export const cr = (cents: number) => num(cents / 100, 2);
export const crShort = (cents: number) => (Math.abs(cents) >= 1e8 ? num(cents / 1e8, 2) + ' M' : num(cents / 100, cents % 100 ? 2 : 0));
export const signed = (cents: number) => (cents > 0 ? '+' : cents < 0 ? '−' : '') + cr(Math.abs(cents));
export const pct = (x: number, d = 2) => num(x * 100, d) + ' %';
export const mul = (m: number) => '×' + (m >= 1000 ? num(m, 0) : num(m, 2));
export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0');
}
