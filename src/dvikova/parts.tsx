import type { ComponentChildren } from 'preact';
import { L, T } from '../app/i18n';
import { commit } from '../core/sg1';
import type { Odds } from './odds';
import { BOTS, next, type Opened } from './state';

export const nameOf = (i: number) => (i < 0 ? L('Tu', 'You') : T(BOTS[i].name));
export function Sign({ i, small }: { i: number; small?: boolean }) { return <span class={'sign' + (i < 0 ? ' me' : '') + (small ? ' small' : '')} aria-hidden="true">{i < 0 ? L('TU', 'ME') : BOTS[i].sym}</span>; }
export const BotTag = ({ i }: { i: number }) => (i < 0 ? null : <small class="bot">{L('botas', 'bot')}</small>);

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const Die = ({ v, roll, land }: { v: number; roll?: boolean; land?: boolean }) => <svg class={'die' + (roll ? ' roll' : land ? ' land' : '')} viewBox="0 0 60 60" role="img" aria-label={roll ? '…' : String(v)}><rect x="2" y="2" width="56" height="56" />{PIPS[v].map((k) => <circle key={k} cx={15 + (k % 3) * 15} cy={15 + Math.floor(k / 3) * 15} r="5.4" />)}</svg>;
export const Sun = () => <svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="11" />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M27 14 30 4l3 10z" transform={`rotate(${i * 45} 30 30)`} />)}</svg>;
export const Moon = () => <svg viewBox="0 0 60 60" aria-hidden="true"><path d="M37 8a23 23 0 1 0 15 32A19 19 0 0 1 37 8z" /></svg>;

const cut = (x: string) => x.slice(0, 8) + '…' + x.slice(-4);
/** Užraktai: prieš raundą matomos tik maišos, po jo – patys skaičiai. */
export function Locks({ who, round, shown }: { who: number[]; round: Opened | null; shown: boolean }) {
  const k = round ?? next.value, s = k.s, open = shown;
  return (
    <details class="locks">
      <summary>{open ? L('Slapti skaičiai atskleisti', 'Secret numbers revealed') : L('Slapti skaičiai užrakinti', 'Secret numbers locked')} <span class="soft">{L('kodas', 'code')} {k.code}, {L('raundas', 'round')} {k.nonce}</span></summary>
      <p class="soft small">{L('Prieš raundą kiekvienas dalyvis sugalvoja slaptą skaičių ir parodo tik jo maišą – atspaudą, iš kurio skaičiaus nesužinosi. Baigtis skaičiuojama iš visų skaičių kartu, todėl nė vienas dalyvis jos vienas nenulemia. Žaidžiant prieš botus visi skaičiai sukuriami tavo naršyklėje.', 'Before the round every player picks a secret number and shows only its hash, a fingerprint that does not give the number away. The outcome comes from all the numbers together, so no single player decides it. When you play against bots, all numbers are created in your browser.')}</p>
      <ul>{who.map((w, k) => <li key={k}><b>{nameOf(w)}</b><code>{cut(commit(s[k]))}</code>{open && <code class="ok" title={s[k]}>{cut(s[k])}</code>}</li>)}</ul>
    </details>
  );
}
const share = (x: number) => (x > 0 && x < 0.005 ? '<1' : x < 1 && x > 0.995 ? '>99' : String(Math.round(x * 100))) + L(' %', '%');
/** Gyva galimybė laimėti: skaičiuojama tik iš to, kas jau parodyta ekrane. */
export const Chance = ({ v, foe }: { v: Odds; foe: string }) => <span class="chance" role="img" aria-live="off" aria-label={L(`Galimybė laimėti dabar: tu ${share(v[0])}, ${foe} ${share(v[1])}, lygiosios ${share(1 - v[0] - v[1])}`, `Chance to win right now: you ${share(v[0])}, ${foe} ${share(v[1])}, tie ${share(1 - v[0] - v[1])}`)}><b>{share(v[0])}</b><i title={L('Tamsus tarpas – lygiosios', 'The dark gap is a tie')} style={`--a:${v[0]};--b:${v[1]}`} /><b>{share(v[1])}</b></span>;
export const Say = ({ children }: { children?: ComponentChildren }) => <p class="dv-say" aria-live="polite">{children}</p>;
