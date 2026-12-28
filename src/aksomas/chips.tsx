import { signal } from '@preact/signals';
import { L, crs, num, signed } from '../app/i18n';
import { sfx } from '../app/audio';
import { UNIT } from '../core/units';

export const CHIPS = [1, 5, 25, 100, 500, 2500];
export const chip = signal(5);
const tone = (credits: number) => { let i = 0; CHIPS.forEach((c, k) => { if (credits >= c) i = k; }); return i; };
const short = (c: number) => (c >= 1000 ? num(Math.floor(c / 100) / 10, 1, 0) + 'k' : num(c, 1, 0));

/** Telefone pradėjus raundą stalas grąžinamas į ekraną, jei buvo nuslinktas. */
export function toStage() {
  const e = innerWidth < 860 && document.querySelector('.stage'), top = e ? e.getBoundingClientRect().top : 0;
  if (e && (top < 104 || top > innerHeight * 0.4)) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/** Kortos kelias iš dėžutės: vėlinimas, o jau gulinčiai kortai – tik apvertimas vietoje. */
export const fly = (ms = 0) => `--d:${ms}ms`;
export const FLIP = '--anim:ak-flip;--cover:ak-flip-back', STILL = '--anim:none;--cover:none';
export const Shoe = () => <div class="shoe" aria-hidden="true"><i /><i /><i /></div>;

/** Žetonas: spalva pagal vertę, skaičius visada parašytas. */
export function Chip({ units, size = 34, net }: { units: number; size?: number; net?: number }) {
  const c = units / UNIT;
  // Po raundo: pralaimėjęs žetonas išblunka, laimėjęs parodo savo prieaugį
  return <i class={`chip k${tone(c)}${net === undefined ? '' : net > 0 ? ' paid' : net < 0 ? ' lost' : ' back'}`} style={`--s:${size}px`}><b>{short(c)}</b>{net !== undefined && net > 0 && <em>{signed(net).replace(/[.,]00$/, '')}</em>}</i>;
}
export function ChipPicker({ disabled }: { disabled?: boolean }) {
  return (
    <div class="chippick" role="group" aria-label={L('Žetono vertė', 'Chip value')}>
      {CHIPS.map((c) => <button key={c} type="button" aria-pressed={chip.value === c} disabled={disabled} title={crs(c * UNIT)} onClick={() => { chip.value = c; sfx.chip(); }}><Chip units={c * UNIT} size={44} /></button>)}
    </div>
  );
}

export type Bets = Record<string, number>;
export const sumBets = (b: Bets) => Object.values(b).reduce((s, x) => s + x, 0);
/** Žetonų stalas su atšaukimu ir pakartojimu – bendras ruletei ir bakarai. */
export class BetBook {
  bets = signal<Bets>({});
  past = signal<Bets[]>([]);
  last = signal<Bets>({});
  put(id: string, units = chip.value * UNIT) { this.past.value = [...this.past.value.slice(-49), this.bets.value]; this.bets.value = { ...this.bets.value, [id]: (this.bets.value[id] ?? 0) + units }; sfx.chip(); }
  undo() { const p = this.past.value; if (!p.length) return; this.bets.value = p[p.length - 1]; this.past.value = p.slice(0, -1); sfx.tap(); }
  set(b: Bets) { this.past.value = [...this.past.value.slice(-49), this.bets.value]; this.bets.value = b; sfx.chip(); }
  clear() { if (sumBets(this.bets.value)) this.set({}); }
  repeat() { this.set(this.last.value); }
  double() { this.set(Object.fromEntries(Object.entries(this.bets.value).map(([k, v]) => [k, v * 2]))); }
}
export function BookBtns({ book, disabled }: { book: BetBook; disabled?: boolean }) {
  const some = sumBets(book.bets.value) > 0;
  return (
    <div class="bookbtns">
      <button class="btn slim" disabled={disabled || !book.past.value.length} onClick={() => book.undo()}>{L('Atšaukti', 'Undo')}</button>
      {some ? <button class="btn slim" disabled={disabled} onClick={() => book.double()}>2×</button>
        : <button class="btn slim" disabled={disabled || !sumBets(book.last.value)} onClick={() => book.repeat()}>{L('Pakartoti', 'Repeat')}</button>}
      <button class="btn slim" disabled={disabled || !some} onClick={() => book.clear()}>{L('Nuimti', 'Clear')}</button>
    </div>
  );
}
