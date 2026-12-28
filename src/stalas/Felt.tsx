import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { L, T } from '../app/i18n';
import { Card } from '../ui/cards';
import { styleOf } from '../core/poker/bots';
import type { Hand } from '../core/poker/engine';

/** Stiliaus ženklai: uola, svarstyklės, presas, lašas, žaibas, skaitytuvai. */
const MARK: Record<string, string> = {
  uola: 'M4 19 8 8l5-3 6 6 1 8z', tvarkingas: 'M12 4v16M6 20h12M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z', spaudejas: 'M4 4h16M12 4v9M7 13h10v3H7zM4 20h16', klijuotojas: 'M12 3c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11z',
  audra: 'M13 2 5 13h6l-2 9 9-12h-6z', skaiciuotojas: 'M4 3v18M20 3v18M4 8h16M4 15h16M9 6v4M12 6v4M15 13v4M8 13v4',
};
export const Mark = ({ id }: { id: string }) => <svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d={MARK[id]} /></svg>;
export const botName = (bots: readonly (string | null)[], i: number) => { const id = bots[i]; if (!id) return L('Tu', 'You'); const same = bots.flatMap((b, k) => (b === id ? [k] : [])); return T(styleOf(id).name) + (same.length > 1 ? ' ' + (same.indexOf(i) + 1) : ''); };

/** Vietos ovale: tu visada apačioje, kiti pagal laikrodžio rodyklę. */
const POS: Record<number, [number, number][]> = {
  2: [[50, 100], [50, 0]], 3: [[50, 100], [6, 24], [94, 24]], 4: [[50, 100], [6, 24], [50, 0], [94, 24]], 5: [[50, 100], [6, 74], [6, 24], [94, 24], [94, 74]], 6: [[50, 100], [6, 74], [6, 24], [50, 0], [94, 24], [94, 74]],
  9: [[50, 100], [19, 97], [2, 66], [6, 24], [33, 0], [67, 0], [94, 24], [98, 66], [81, 97]],
};
/** Telefone vietos tik virš ir po bendrų kortų juosta, kad jų niekas neuždengtų. */
const UP: Record<number, [number, number][]> = {
  2: [[50, 100], [50, 0]], 3: [[50, 100], [5, 24], [95, 24]], 4: [[50, 100], [5, 24], [50, 0], [95, 24]], 5: [[50, 100], [8, 88], [5, 24], [95, 24], [92, 88]], 6: [[50, 100], [8, 88], [5, 24], [50, 0], [95, 24], [92, 88]],
  9: [[50, 100], [6, 88], [4, 24], [4, 0], [35, 0], [65, 0], [96, 0], [96, 24], [94, 88]],
};
/** Statymų žetonai telefone: atskirai nuo bendrų kortų, banko ir vietų. */
const CHIP: Record<string, [number, number]> = { '50,100': [73, 81], '8,88': [14, 72], '6,88': [14, 72], '92,88': [86, 72], '94,88': [86, 72], '5,24': [33, 36], '4,24': [33, 36], '95,24': [67, 36], '96,24': [67, 36], '50,0': [50, 21], '4,0': [27, 25], '35,0': [41, 18], '65,0': [59, 18], '96,0': [73, 25] };
export interface FeltProps {
  hand: Hand | null; me: number; bots: (string | null)[]; stacks: number[]; board: number[]; fmt: (x: number) => string;
  /** Matomos kortos: null – užverstos, undefined – jokių. */
  cards: (i: number) => number[] | null | undefined; best?: number[]; win?: number[]; eq?: (number | null)[]; places?: (number | undefined)[]; up: boolean; children?: ComponentChildren; pot: number; small?: boolean; /** Paspaudus vietą arba banką (−1): kaip žaista ši ranka. */ peek?: (i: number) => void;
  /** Dalijamos rankos numeris (0 – kortos jau guli) ir kada kuri korta išskrenda, sekundėmis. */ deal?: number; at?: (i: number, round: number) => number; flip?: number;
}
export function Felt(p: FeltProps) {
  const n = p.bots.length, pos = (p.up ? UP : POS)[n], h = p.hand, four = h?.variant === 'omaha', lit = new Set(p.best ?? []), over = !h || h.over, box = useRef<HTMLDivElement>(null), W = box.current?.clientWidth ?? (p.up ? 360 : 900), H = box.current?.clientHeight ?? 440;
  const off = (x: number, y: number) => `--dx:${Math.round((W * (50 - x)) / 100)}px;--dy:${Math.round((H * (44 - y)) / 100)}px`;
  return (
    <div ref={box} class={'felt' + (p.deal ? ' alive' : '') + (p.up ? ' up' : '') + (n > 6 ? ' full' : '') + (p.small ? ' small' : '') + (four ? ' omaha' : '')}>
      <div class="oval" />
      <div class="mid">
        <div class="board">{[0, 1, 2, 3, 4].map((k) => (p.board[k] === undefined ? <span key={k} class="slot" /> : <Card key={k + '-' + p.board[k]} c={p.board[k]} w={0} style={k < 3 ? `--at:${k * 0.11}s` : ''} dim={lit.size > 0 && !lit.has(p.board[k])} />))}</div>
        <div class="pot">{p.pot > 0 && (p.peek ? <button type="button" onClick={() => p.peek!(-1)}><u>{L('Bankas', 'Pot')}</u> <b>{p.fmt(p.pot)}</b><span class="sr">{L(', rankos eiga', ', hand so far')}</span></button> : <>{L('Bankas', 'Pot')} <b>{p.fmt(p.pot)}</b></>)}</div>
        {p.children}
      </div>
      {p.bots.map((b, i) => {
        const [x, y] = pos[(i - p.me + n) % n], c = p.cards(i), out = !p.stacks[i] && (!h || h.folded[i]) , last = h && [...h.log].reverse().find((l) => l.seat === i && l.street === h.street), won = p.win?.[i] ?? 0;
        const bet = h && !over ? h.bet[i] : 0, turn = h && !over && h.toAct === i, folded = h?.folded[i];
        const [bx, by] = (p.up && CHIP[x + ',' + y]) || [50 + (x - 50) * 0.62, y ? 50 + (y - 50) * 0.5 : 19.5];
        const did = won ? '+' + p.fmt(won) : last && !over ? (last.allIn ? L('viskas', 'all in') : ({ fold: L('metė', 'folded'), check: L('nestatė', 'checked'), call: L('atsakė', 'called'), raiseTo: h!.log.filter((l) => l.street === last.street && l.raise).length > 1 || last.street === 0 ? L('kėlė', 'raised') : L('statė', 'bet') })[last.kind]) : folded && !p.places?.[i] && h ? L('metė', 'folded') : null;
        return (
          <div key={i}>
            <div class={'seat' + (turn ? ' turn' : '') + (folded ? ' gone' : '') + (won ? ' won' : '') + (i === p.me ? ' me' : '')} style={`left:${x}%;top:${y}%`}>
              <div key={p.deal} class={'hole' + (four ? ' four' : '') + (p.deal && p.at ? (i === p.me ? ' fly mine' : c ? ' show' : ' fly') : '')} style={p.deal && p.at ? `${off(x, y)};${(four ? [0, 1, 2, 3] : [0, 1]).map((k) => `--a${k}:${p.at!(i, k)}s`).join(';')};--flip:${p.flip}s` : undefined}>{c === null ? (four ? [0, 1, 2, 3] : [0, 1]).map((k) => <Card key={k} c={null} w={0} />) : c ? c.map((k) => <Card key={k} c={k} w={0} dim={lit.size > 0 && !lit.has(k) && !!won} />) : null}</div>
              <div class="plate">
                <span class="who">{b && <Mark id={b} />}{botName(p.bots, i)}{b && <small>{L('botas', 'bot')}</small>}</span>
                <span class="stk">{p.places?.[i] ? L(`${p.places[i]}-a vieta`, `place ${p.places[i]}`) : out ? '–' : p.fmt(p.stacks[i])}{p.eq?.[i] != null && <em>{Math.round(p.eq[i]! * 100)} %</em>}</span>
                {did && <span class="did">{did}</span>}
              </div>
              {h && h.button === i && <i class="dealer" title={L('mygtukas', 'button')}>D</i>}
              {p.peek && <button type="button" class="tapseat" aria-label={botName(p.bots, i) + L(': kaip žaidžia', ': how they play')} onClick={() => p.peek!(i)} />}
            </div>
            {won > 0 && !!p.deal && <div class="sweep" aria-hidden="true" style={`left:${x}%;top:${y}%;${off(x, y)}`}><i /><i /><i /><i /></div>}
            {bet > 0 && <div class="stake" style={p.up && four && i === p.me ? 'left:17%;top:calc(100% + 38px)' /* prie lentelės: šalia keturių kortų vietos nebėra */ : `left:${bx}%;top:${by}%`}><i />{p.fmt(bet)}</div>}
          </div>
        );
      })}
    </div>
  );
}
