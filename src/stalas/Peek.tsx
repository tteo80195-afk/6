import { useEffect, useRef } from 'preact/hooks';
import { L, T, num } from '../app/i18n';
import { styleOf } from '../core/poker/bots';
import type { Hand } from '../core/poker/engine';
import { Mark, botName } from './Felt';
import type { Room } from './room';

const big = (c: string) => c.toUpperCase();
const STREETS = () => [L('Prieš flopą', 'Before the flop'), L('Flopas', 'Flop'), L('Turnas', 'Turn'), L('Riveris', 'River')];

/** Rankos eiga ir varžovo įpročiai prie stalo: tik tai, ką matė visi; naujausia gatvė viršuje. Vieta −1 – visa ranka be vieno žaidėjo. */
export function Peek({ i, h, r, bots, fmt, close }: { i: number; h: Hand; r: Room; bots: (string | null)[]; fmt: (x: number) => string; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null), bot = i < 0 ? null : bots[i], s = r.seen[i];
  useEffect(() => { const from = document.activeElement as HTMLElement | null, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; box.current?.focus({ preventScroll: true }); addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); from?.focus?.({ preventScroll: true }); }; }, []);
  const spot = i < 0 ? '' : [h.button === i && L('dalintojas', 'dealer'), h.sbSeat === i && L('mažasis blindas', 'small blind'), h.bbSeat === i && L('didysis blindas', 'big blind')].filter(Boolean).join(', ');
  const said = (l: Hand['log'][number], first: boolean) => { const you = l.seat === r.me, w = (a: string, b: string, en: string) => L(you ? b : a, en), all = l.allIn ? L(' (viskas)', ' (all in)') : '';
    return botName(bots, l.seat) + ' ' + (l.kind === 'fold' ? w('metė', 'metei', 'folded') : l.kind === 'check' ? w('nestatė', 'nestatei', 'checked') : l.kind === 'call' ? w('atsakė', 'atsakei', 'called') + ' ' + fmt(l.paid) : (first ? w('statė', 'statei', 'bet') : w('kėlė iki', 'kėlei iki', 'raised to')) + ' ' + fmt(l.to!)) + all; };
  return (
    <div class="peek" role="dialog" aria-label={L('Rankos eiga', 'Hand so far')}>
      <h3>{bot && <Mark id={bot} />}{i < 0 ? L('Rankos eiga', 'Hand so far') : botName(bots, i)}{bot && <small>{L('botas', 'bot')}</small>}</h3>
      <button ref={box} type="button" class="btn slim" onClick={close}>{L('Uždaryti', 'Close')}</button>
      {i >= 0 && <p>{[spot, L(`turi ${num(h.stacks[i] / h.bb)} didžiųjų blindų`, `${num(h.stacks[i] / h.bb)} big blinds left`)].filter(Boolean).join(', ').replace(/^./, big)}. {bot && <span class="abt">{T(styleOf(bot).about).replace(/^./, big)}. </span>}{s.hands > 0 && L(`Prie šio stalo: rankų ${s.hands}, žaidė ${num((100 * s.vpip) / s.hands)} %, kėlė ${num((100 * s.pfr) / s.hands)} %.`, `At this table: ${s.hands} hands, played ${num((100 * s.vpip) / s.hands)}%, raised ${num((100 * s.pfr) / s.hands)}%.`)}</p>}
      <dl>{STREETS().slice(0, h.street + 1).map((name, k) => { const log = h.log.filter((l) => l.street === k), bet = log.findIndex((l) => l.raise); return <div key={k}><dt>{name}</dt><dd>{log.length ? log.map((l, j) => <span key={j} class={l.seat === i ? 'on' : l.kind === 'fold' ? 'soft' : ''}>{said(l, k > 0 && j === bet)}</span>) : L('dar niekas neveikė', 'nobody has acted yet')}</dd></div>; }).reverse()}</dl>
    </div>
  );
}
