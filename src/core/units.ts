/** Kreditai – sveikieji vienetai: 1 kreditas = 10 000 vienetų. Daugikliai turi iki 4 skaitmenų po kablelio. */
export const UNIT = 10_000;

/** Išmoka = floor(statymas × daugiklis), skaičiuojama vien sveikaisiais skaičiais. */
export function payout(stake: number, mult: number): number {
  const m = Math.round(mult * 10_000), p = stake * m;
  if (p <= Number.MAX_SAFE_INTEGER) return Math.floor(p / 10_000);
  return Number((BigInt(stake) * BigInt(m)) / 10_000n);
}
/** Nukirsti iki 4 skaitmenų: floor(a / b · 10 000) / 10 000 sveikiesiems a, b. */
export const floor4 = (a: number, b: number) => Math.floor((a * 10_000) / b) / 10_000;
