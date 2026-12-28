import type { Text } from '../core/game';
import { basketball, football, tennis, type Params, type Sport } from '../core/games/sportas';
/** Išgalvotos vietovės, komandos ir slapyvardžiai. Ženklai – iš mūsų pačių automatų simbolių. */
export interface Team { place: string; name: string; col: string; sign: [slot: string, sym: number]; /** futbolas, krepšinis: puolimas ir gynyba (daugiau – praleidžia daugiau); tenisas: padavimas ir priėmimas. */ x: number; y: number }
/** Ant komandos spalvos skaitomas tekstas: baltas arba tamsus, kuris kontrastingesnis (visada bent 4,5:1). */
export const inkOn = (col: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(col.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), l = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 1.05 / (l + 0.05) >= 4.5 ? '#fff' : '#0b0f0a'; };
const t = (place: string, name: string, col: string, slot: string, sym: number, x: number, y: number): Team => ({ place, name, col, sign: [slot, sym], x, y });
export const TEAMS: Record<Sport, Team[]> = {
  f: [
    t('Tolmiesčio', 'Varpai', '#c7302b', 'kalve', 5, 1.32, 0.78), t('Ūkanų', 'Švyturiai', '#1f5fa8', 'gintaras', 5, 1.12, 0.86), t('Akmenupio', 'Kalviai', '#3a3f4d', 'kalve', 2, 0.94, 0.74), t('Rasakiemio', 'Gilės', '#8a5a1e', 'svente', 1, 0.86, 1.02), t('Smilgynės', 'Pelėdos', '#5b3a8c', 'svente', 5, 1.2, 1.08),
    t('Vėtrakalnio', 'Kometos', '#0f7f8c', 'observatorija', 1, 1.42, 1.16), t('Drevynės', 'Bitės', '#c98a00', 'koriai', 6, 1.02, 0.94), t('Sidabrynės', 'Inkarai', '#24447a', 'gintaras', 3, 0.8, 0.9), t('Miglabalio', 'Būgnai', '#d0561c', 'svente', 6, 0.98, 1.22), t('Žiogupio', 'Pasagos', '#2e7d3c', 'kalve', 0, 0.72, 1.1)],
  k: [
    t('Auksalės', 'Saulės', '#d98200', 'observatorija', 7, 1.05, 0.98), t('Girnupio', 'Planetos', '#8c3b7a', 'observatorija', 4, 1.02, 0.96), t('Šaltžemio', 'Skydai', '#1d5f80', 'kalve', 4, 0.97, 0.95), t('Vėjalaukio', 'Burės', '#c7302b', 'gintaras', 4, 1.01, 1.02),
    t('Eglynčių', 'Priekalai', '#3a3f4d', 'kalve', 3, 0.98, 1), t('Dūmakiemio', 'Mėnuliai', '#4a4fae', 'observatorija', 0, 0.95, 0.99), t('Uogrėvos', 'Drugiai', '#6a3fb5', 'svente', 4, 1.04, 1.04), t('Tylupio', 'Ešeriai', '#1b7a6a', 'gintaras', 2, 0.94, 1.03)],
  t: [
    t('Pajūris', 'Kregždė', '#1f5fa8', 'gintaras', 0, 0.665, 0.03), t('Miškas', 'Šerkšnas', '#1d7f8c', 'observatorija', 6, 0.65, 0.045), t('Pelkė', 'Viksva', '#2e7d3c', 'koriai', 0, 0.63, 0.05), t('Kalvos', 'Griausmas', '#3a3f4d', 'kalve', 5, 0.68, 0.01),
    t('Pieva', 'Smilga', '#c98a00', 'koriai', 1, 0.625, 0.035), t('Giria', 'Kadagys', '#4b6b1f', 'svente', 0, 0.64, 0.02), t('Ežeras', 'Nendrė', '#1b7a6a', 'gintaras', 1, 0.635, 0.04), t('Slėnis', 'Žarija', '#d0431c', 'kalve', 6, 0.655, 0.015)],
};
export const LEAGUE: Record<Sport, Text> = { f: ['Miglos futbolo lyga', 'Mist Football League'], k: ['Girių krepšinio lyga', 'Greenwood Basketball League'], t: ['Smilgų teniso turas', 'Bentgrass Tennis Tour'] };
export const SPORT: Record<Sport, Text> = { f: ['Futbolas', 'Football'], k: ['Krepšinis', 'Basketball'], t: ['Tenisas', 'Tennis'] };
export const paramsOf = (s: Sport, h: number, a: number): Params => { const A = TEAMS[s][h], B = TEAMS[s][a]; return s === 'f' ? football(A.x, B.y, B.x, A.y) : s === 'k' ? basketball(A.x, B.y, B.x, A.y) : tennis(A.x, A.y, B.x, B.y); };
