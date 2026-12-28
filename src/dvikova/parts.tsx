import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { L, T } from '../app/i18n';
import type { GameDef, Text } from '../core/game';
import { jointSeed } from '../core/games/dvikovos';
import { FairStream, commit } from '../core/sg1';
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
const Bolt = ({ open }: { open?: boolean }) => <svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d={open ? 'M8 11V7a4 4 0 0 1 7.600-1.700' : 'M8 11V7a4 4 0 0 1 8 0v4'} fill="none" stroke="currentColor" stroke-width="2.500" /><path d="M5 11h14v10H5z" /></svg>;
export interface Redo { def: GameDef<any, any>; p: unknown; o: unknown }
/** Užraktai: prieš raundą matomos tik maišos, po jo – patys skaičiai, jų palyginimas ir perskaičiuota baigtis. */
export function Locks({ who, round, shown, redo }: { who: number[]; round: Opened | null; shown: boolean; redo?: Redo | null }) {
  const k = round ?? next.value, s = k.s, open = shown && !!round, seen = useRef<Record<string, string[]>>({}), [again, setAgain] = useState<{ nonce: number; same: boolean; text: Text } | null>(null), [forge, setForge] = useState(false);
  const now = useMemo(() => who.map((_, i) => commit(s[i])), [k.nonce, k.code, who.length]), id = k.code + k.nonce;
  // Įsimenama, kas buvo parodyta iki starto; po raundo lyginama būtent su tuo
  const keep = (key: string, list: string[]) => { const old = seen.current[key] ?? []; seen.current[key] = list.map((h, i) => old[i] ?? h); };
  if (!open) keep(id, now);
  // Kito raundo užraktai parodomi dar prieš jį pradedant
  const n = next.value, ahead = useMemo(() => (open ? who.map((_, i) => commit(n.s[i])) : []), [open, n.nonce, who.length]); if (open) keep(n.code + n.nonce, ahead);
  const was = seen.current[id] ?? now, same = now.every((h, i) => !was[i] || h === was[i]), few = who.length <= 7;
  useEffect(() => { setAgain(null); setForge(false); }, [k.nonce, open]);
  const count = () => { if (!redo) return; const o = redo.def.play(new FairStream(jointSeed(s), k.code, k.nonce), redo.p); setAgain({ nonce: k.nonce, same: JSON.stringify(o) === JSON.stringify(redo.o), text: redo.def.show(redo.p, o) }); };
  const fake = forge ? s[0].slice(0, -1) + (s[0].endsWith('0') ? '1' : '0') : '';
  return (
    <details class="locks">
      <summary><span>{open ? L('Slapti skaičiai atskleisti', 'Secret numbers revealed') : L('Slapti skaičiai užrakinti', 'Secret numbers locked')}</span>
        {few && <span class={'bolts' + (open ? ' open' : '')} aria-hidden="true">{who.map((w, i) => <span key={i}><Sign i={w} small /><Bolt open={open} /></span>)}</span>}
        {open ? <span class={same ? 'good' : 'bad'}>{same ? L('užraktai sutampa', 'locks match') : L('užraktai nesutampa', 'locks do not match')}</span> : <span class="soft">{L('kodas', 'code')} {k.code}, {L('raundas', 'round')} {k.nonce}</span>}</summary>
      <p class="soft small">{L('Prieš raundą kiekvienas dalyvis sugalvoja slaptą skaičių ir parodo tik jo maišą – atspaudą, iš kurio skaičiaus nesužinosi. Baigtis skaičiuojama iš visų skaičių kartu, todėl nė vienas dalyvis jos vienas nenulemia. Žaidžiant prieš botus visi skaičiai sukuriami tavo naršyklėje.', 'Before the round every player picks a secret number and shows only its hash, a fingerprint that does not give the number away. The outcome comes from all the numbers together, so no single player decides it. When you play against bots, all numbers are created in your browser.')}</p>
      <ol class="proof">
        <li><b>{L('Užraktai prieš startą', 'Locks before the start')}</b><ul>{who.map((w, i) => <li key={i}><span class="nm">{nameOf(w)} <BotTag i={w} /></span><code>{cut(was[i] ?? now[i])}</code></li>)}</ul></li>
        <li class={open ? '' : 'later'}><b>{L('Skaičiai po raundo', 'Numbers after the round')}</b>{open ? <ul>{who.map((w, i) => <li key={i}><span class="nm">{nameOf(w)}</span><code title={s[i]}>{cut(s[i])}</code><span class={!was[i] || now[i] === was[i] ? 'good' : 'bad'}>{!was[i] || now[i] === was[i] ? L('atitinka užraktą', 'fits the lock') : L('neatitinka', 'does not fit')}</span></li>)}</ul>
          : <p class="soft small">{L('Pamatysi juos, kai raundas baigsis.', 'You will see them when the round is over.')}</p>}</li>
        <li class={open ? '' : 'later'}><b>{L('Baigtis iš visų skaičių', 'Outcome from all the numbers')}</b>{open ? <><p class="small soft">{L('Skaičiai sujungiami į vieną raundo sėklą', 'The numbers are joined into one round seed')} <code>{cut(jointSeed(s))}</code></p>
          {redo && <div class="row"><button class="btn slim" onClick={count}>{L('Perskaičiuoti', 'Recalculate')}</button><button class="btn slim" aria-pressed={forge} onClick={() => setForge(!forge)}>{L('O jei kas pakeistų skaičių?', 'What if someone changed a number?')}</button></div>}
          {again && again.nonce === k.nonce && <p class="small" role="status"><span class={again.same ? 'good' : 'bad'}>{again.same ? L('Sutampa.', 'It matches.') : L('Nesutampa.', 'It does not match.')}</span> {T(again.text)}</p>}
          <p class="small soft">{L('Kito raundo užraktai jau parinkti:', 'The next round’s locks are already set:')} {ahead.slice(0, 2).map((h, i) => <span key={i}>{i ? ', ' : ''}{nameOf(who[i])} <code>{cut(h)}</code></span>)}</p>
          {forge && <p class="small" role="status">{L('Pakeitus vieną paskutinį tavo skaičiaus ženklą, užraktas būtų', 'Change just the last character of your number and its lock becomes')} <code>{cut(commit(fake))}</code>{L(', o prieš startą parodytas', ', while the one shown before the start is')} <code>{cut(was[0] ?? now[0])}</code>. {L('Klastotė matoma iškart.', 'The forgery shows at once.')}</p>}</>
          : <p class="soft small">{L('Kol skaičiai užrakinti, baigties nežino nė vienas dalyvis.', 'While the numbers are locked, no player knows the outcome.')}</p>}</li>
      </ol>
    </details>
  );
}
const share = (x: number) => (x > 0 && x < 0.005 ? '<1' : x < 1 && x > 0.995 ? '>99' : String(Math.round(x * 100))) + L(' %', '%');
/** Gyva galimybė laimėti: skaičiuojama tik iš to, kas jau parodyta ekrane. */
export const Chance = ({ v, foe }: { v: Odds; foe: string }) => <span class="chance" role="img" aria-live="off" aria-label={L(`Galimybė laimėti dabar: tu ${share(v[0])}, ${foe} ${share(v[1])}, lygiosios ${share(1 - v[0] - v[1])}`, `Chance to win right now: you ${share(v[0])}, ${foe} ${share(v[1])}, tie ${share(1 - v[0] - v[1])}`)}><b>{share(v[0])}</b><i title={L('Tamsus tarpas – lygiosios', 'The dark gap is a tie')} style={`--a:${v[0]};--b:${v[1]}`} /><b>{share(v[1])}</b></span>;
export const Say = ({ children }: { children?: ComponentChildren }) => <p class="dv-say" aria-live="polite">{children}</p>;
