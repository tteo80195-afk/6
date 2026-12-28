import { persisted } from './store';
import type { Text } from '../core/game';
import { UNIT } from '../core/units';

export type Lang = 'lt' | 'en';
export const lang = persisted<Lang>('lang', 'lt', (l) => l === 'lt' || l === 'en');

/** Tekstas dabartine kalba: vertimai laikomi šalia vietos, kurioje naudojami. */
export const L = (lt: string, en: string) => (lang.value === 'lt' ? lt : en);
/** Raundų aprašymuose skaičiai saugomi su tašku; lietuviškai rodomas kablelis. */
export const T = (t: Text) => (lang.value === 'lt' ? t[0].replace(/(\d)\.(?=\d)/g, '$1,') : t[1]);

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
/** Kreditų vienetai → tekstas su dviem skaitmenimis (nukertama, ne apvalinama). */
export const cr = (u: number) => num(Math.trunc(u / 100) / 100, 2);
/** Trumpai: be nulinių šimtųjų. */
export const crs = (u: number) => num(Math.trunc(u / 100) / 100, u % UNIT ? 2 : 0);
/** „1 kreditas, 2 kreditai, 10 kreditų“ – sveikiems kreditams. */
export const kred = (n: number) => num(n) + ' ' + (lang.value === 'lt' ? plural(n, 'kreditas', 'kreditai', 'kreditų') : n === 1 ? 'credit' : 'credits');
export const signed = (u: number) => (u > 0 ? '+' : u < 0 ? '−' : '') + cr(Math.abs(u));
export const pct = (x: number, d = 2) => num(x * 100, d) + (lang.value === 'lt' ? ' %' : '%');
export const mul = (m: number) => '×' + (m >= 1000 ? num(m, 0) : m < 10 ? num(Math.trunc(m * 10_000 + 1e-6) / 10_000, 4, 2) : num(Math.trunc(m * 100 + 1e-6) / 100, 2));
export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0');
}
