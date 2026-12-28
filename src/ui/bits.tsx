import { First, Intro } from './first';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { L, T, cr, mul, num, pct, signed } from '../app/i18n';
import type { GameDef, Text } from '../core/game';
import { balance, gapMs, history, limits, now, readyAt, stats, type Rec, reminding } from '../app/bank';
import { UNIT } from '../core/units';
import { home } from '../app/yards';
import { sfx } from '../app/audio';
import rtpData from '../data/rtp.json';

export type Row = { sim: number; se: number; hit: number; rounds: number };
export const SIM = rtpData as unknown as Record<string, Record<string, Row>>;

export function Seg<V extends string | number>(p: { value: V; options: readonly (readonly [V, ComponentChildren])[]; onChange: (v: V) => void; disabled?: boolean; label?: string }) {
  return (
    <div class="seg" role="group" aria-label={p.label}>
      {p.options.map(([v, t]) => (
        <button type="button" key={v} aria-pressed={v === p.value} disabled={p.disabled} onClick={() => { sfx.tap(); p.onChange(v); }}>{t}</button>
      ))}
    </div>
  );
}

export function Switch(p: { on: boolean; set: (v: boolean) => void; children: ComponentChildren; disabled?: boolean }) {
  return <label class="switch"><input type="checkbox" checked={p.on} disabled={p.disabled} onChange={(e) => p.set(e.currentTarget.checked)} />{p.children}</label>;
}

const parse = (s: string) => { const v = Number(s.replace(/[\s\u00a0]/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };

/** Skaičiaus laukas, priimantis ir kablelį, ir tašką. */
export function NumIn(p: { value: number; set: (v: number) => void; min: number; max: number; d?: number; disabled?: boolean; children?: ComponentChildren; label: ComponentChildren; hint?: ComponentChildren; aria?: string }) {
  const d = p.d ?? 2;
  const [raw, setRaw] = useState<string | null>(null);
  const commit = () => {
    if (raw === null) return;
    const v = parse(raw);
    if (v !== null) p.set(Math.min(p.max, Math.max(p.min, Math.round(v * 10 ** d) / 10 ** d)));
    setRaw(null);
  };
  return (
    <label class="field">
      <span>{p.label}{p.hint && <em>{p.hint}</em>}</span>
      <div class="inp">
        <input inputMode="decimal" aria-label={p.aria} disabled={p.disabled} value={raw ?? num(p.value, d, d === 2 ? 2 : 0)}
          onFocus={(e) => e.currentTarget.select()} onInput={(e) => setRaw(e.currentTarget.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { commit(); e.currentTarget.blur(); } }} />
        {p.children}
      </div>
    </label>
  );
}

export const bet = signal(10 * UNIT); // bendras statymas tarp žaidimų
export const MIN_BET = UNIT / 10;
export function BetInput(p: { disabled?: boolean; label?: string }) {
  const max = () => Math.min(balance.value, limits.value.now.maxBet ?? Infinity, 1e6 * UNIT);
  const set = (v: number) => { bet.value = Math.floor(Math.max(MIN_BET, Math.min(v, Math.max(MIN_BET, max()))) / 100) * 100; };
  return (
    <NumIn label={p.label ?? L('Statymas', 'Bet')} hint={L('žaidimo kreditai', 'play credits')} value={bet.value / UNIT} set={(v) => set(Math.round(v * UNIT))} min={MIN_BET / UNIT} max={1e6} disabled={p.disabled}>
      <button type="button" disabled={p.disabled} onClick={(e) => { e.preventDefault(); sfx.tap(); set(bet.value / 2); }}>½</button>
      <button type="button" disabled={p.disabled} onClick={(e) => { e.preventDefault(); sfx.tap(); set(bet.value * 2); }}>2×</button>
      <button type="button" disabled={p.disabled} onClick={(e) => { e.preventDefault(); sfx.tap(); set(MIN_BET); }}>{L('min', 'min')}</button>
      <button type="button" disabled={p.disabled} onClick={(e) => { e.preventDefault(); sfx.tap(); set(max()); }}>{L('maks', 'max')}</button>
    </NumIn>
  );
}

/** RTP visada matomas pačiame žaidime: teorinis, simuliuotas ir tavo faktinis. */
export function RtpStrip<P>({ def, p, cfg }: { def: GameDef<P, any>; p: P; cfg?: string }) {
  const rows = SIM[def.id] ?? {};
  const row = cfg && rows[cfg] ? rows[cfg] : null;
  const total = Object.values(rows).reduce((s, r) => s + r.rounds, 0);
  const st = stats.value[def.id];
  return (
    <div class="rtp">
      <span>RTP<b>{pct(def.rtp(p))}</b> <em class="soft">{def.rtp(p) === 1 ? L('namų dalies nėra', 'no house edge') : L(`vidutiniškai prarandi ${num((1 - def.rtp(p)) * 100, 2)} iš 100`, `on average you lose ${num((1 - def.rtp(p)) * 100, 2)} of every 100`)}</em></span>
      {row
        ? <span>{L(`Simuliacija, ${num(row.rounds / 1e6)} mln.`, `Simulated, ${num(row.rounds / 1e6)}M`)}<b>{pct(row.sim)}</b> <em class="soft">±{num(row.se * 196, 2)}</em></span>
        : total > 0 && <span class="soft">{L(`Patikrinta ${num(total / 1e6)} mln. raundų`, `Checked over ${num(total / 1e6)}M rounds`)}</span>}
      <span>{L('Tavo faktinis', 'Your actual')}<b>{st?.wagered ? pct(st.returned / st.wagered, 1) : '–'}</b> {st && <em class="soft">{num(st.n)} {L('raund.', 'rounds')}</em>}</span>
      <Verify game={def.id} />
    </div>
  );
}

/** Paskutinio raundo patikra vienu paspaudimu. */
export function Verify({ game }: { game: string }) {
  const last = history.value.find((r) => r.game === game && r.seed);
  return <a href={home(last ? 'tikrinti/' + last.id : 'tikrinti')}>{last ? L('Patikrinti paskutinį raundą', 'Verify the last round') : L('Kaip tai patikrinti', 'How to verify')}</a>;
}

/** Telefone nuslinkus žemyn lenta gali būti nematoma: jei matoma mažiau nei pusė, švelniai parodoma. */
export function showStage(any = false) {
  const el = document.querySelector<HTMLElement>('.table .stage, main .cab, main .ring, main .opening, main .arena, main .pot'); if (!el || (!any && innerWidth > 860)) return; const r = el.getBoundingClientRect(), top = 100, bottom = innerHeight - 82;
  if (Math.min(r.bottom, bottom) - Math.max(r.top, top) < Math.min(r.height, bottom - top) / 2) scrollTo({ top: scrollY + r.top - top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/** Pagrindinis mygtukas. Kol nepraėjo tempo laikas, paspaudimai ignoruojami, o juostelė rodo likusį laiką. */
export function MainBtn(p: { onClick: () => void; disabled?: boolean; cool?: boolean; tip?: false; children: ComponentChildren }) {
  void now.value;
  const left = p.cool === false ? 0 : readyAt.value - Date.now();
  return (<>
    {p.tip !== false && <First />}
    <button class="btn main wide" disabled={p.disabled} onClick={() => { p.onClick(); showStage(); }}>
      {p.children}
      {left > 30 && <i key={readyAt.value} class="cool" style={`animation-duration:${gapMs.value}ms;animation-delay:${left - gapMs.value}ms`} />}
    </button>
  </>);
}

export function Tabs(p: { tabs: { label: string; body: () => ComponentChildren }[] }) {
  const [i, set] = useState(0);
  return (
    <div class="panel under">
      <div class="tabs" role="tablist">
        {p.tabs.map((t, k) => <button type="button" role="tab" aria-selected={k === i} onClick={() => set(k)}>{t.label}</button>)}
      </div>
      <div role="tabpanel">{p.tabs[i].body()}</div>
    </div>
  );
}

export function RecTable({ list, names }: { list: Rec[]; names?: (id: string) => string }) {
  if (!list.length) return <p class="soft">{L('Dar nė vieno raundo.', 'No rounds yet.')}</p>;
  return (
    <div class="scroll"><table>
      <thead><tr>{names && <th>{L('Žaidimas', 'Game')}</th>}<th>{L('Baigtis', 'Outcome')}</th><th class="r">{L('Statyta', 'Bet')}</th><th class="r">{L('Skirtumas', 'Net')}</th><th class="r">{L('Tikrinti', 'Verify')}</th></tr></thead>
      <tbody>{list.map((r) => (
        <tr key={r.id}>
          {names && <td>{names(r.game)}</td>}
          <td>{T(r.text)}</td><td class="r">{cr(r.bet)}</td>
          <td class={'r ' + (r.payout > r.bet ? 'good' : '')}>{signed(r.payout - r.bet)}</td>
          <td class="r">{r.seed ? <a href={home('tikrinti/' + r.id)}>{L('nr. ', 'no. ')}{r.seed.nonce}</a> : '–'}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

export function SimTable({ def }: { def: GameDef }) {
  const rows = SIM[def.id] ?? {};
  return (
    <div class="stack">
      <div class="scroll"><table>
        <thead><tr><th>{L('Nustatymas', 'Setting')}</th><th class="r">{L('Teorija', 'Theory')}</th><th class="r">{L('Simuliacija', 'Simulated')}</th><th class="r">{L('95 % paklaida', '95% margin')}</th><th class="r">{L('Mokančių raundų', 'Paying rounds')}</th><th class="r">{L('Raundų', 'Rounds')}</th></tr></thead>
        <tbody>{def.configs.map((c) => { const r = rows[c.key]; return (
          <tr key={c.key}><td>{T(c.label)}</td><td class="r">{pct(def.rtp(c.p), 3)}</td><td class="r">{r ? pct(r.sim, 3) : '–'}</td><td class="r">{r ? '±' + num(r.se * 196, 3) : '–'}</td><td class="r">{r ? pct(r.hit, 2) : '–'}</td><td class="r">{r ? num(r.rounds) : '–'}</td></tr>
        ); })}</tbody>
      </table></div>
      <p class="soft small prose">{def.note && T(def.note) + ' '}{L('RTP – kiek iš 100 pastatytų kreditų vidutiniškai grįžta per labai daug raundų. Simuliacija naudoja tą patį žaidimo kodą, ją gali pakartoti pats: ', 'RTP is how many of every 100 credits staked come back on average over very many rounds. The simulation runs the same game code; repeat it yourself: ')}<a href={home('tikrinti/sim/' + def.id)}>{L('paleisti simuliaciją', 'run a simulation')}</a>.</p>
    </div>
  );
}

/** Bendri skirtukai po kiekvienu žaidimu. */
export function GameInfo({ def, how, extra }: { def: GameDef; how: ComponentChildren; extra?: { label: string; body: () => ComponentChildren }[] }) {
  return <Tabs tabs={[
    { label: L('Kaip žaisti', 'How to play'), body: () => <div class="prose"><Intro />{how}</div> },
    ...(extra ?? []),
    { label: L('RTP ir simuliacija', 'RTP and simulation'), body: () => <SimTable def={def} /> },
    { label: L('Istorija', 'History'), body: () => <RecTable list={history.value.filter((r) => r.game === def.id).slice(0, 25)} /> },
  ]} />;
}

export function LastResults({ game, fmt }: { game: string; fmt?: (r: Rec) => string }) {
  const n = innerWidth < 860 ? 5 : 9;
  return <div class="last" aria-hidden="true">{history.value.filter((r) => r.game === game).slice(0, n).reverse().map((r) => <span key={r.id} class={r.payout > r.bet ? 'w' : ''}>{fmt ? fmt(r) : mul(r.payout / r.bet)}</span>)}</div>;
}

export interface AutoCfg { count: number; stopWin: number; stopLoss: number; onWin: number; onLoss: number }
/**
 * Automatinis žaidimas. `round` sužaidžia vieną raundą ir grąžina grynąjį rezultatą (null – sustoti).
 */
export function useAuto(round: () => Promise<number | null>) {
  const [on, setOn] = useState(false);
  const [left, setLeft] = useState(0);
  const [cfg, setCfg] = useState<AutoCfg>({ count: 25, stopWin: 0, stopLoss: 100, onWin: 0, onLoss: 0 });
  const run = useRef(false), fn = useRef(round), conf = useRef(cfg);
  fn.current = round; conf.current = cfg;
  useEffect(() => () => { run.current = false; }, []);
  const start = async () => {
    if (run.current) return;
    run.current = true; setOn(true);
    const base = bet.value; let net = 0, n = Math.min(100, conf.current.count);
    while (run.current && n > 0) {
      setLeft(n);
      const wait = readyAt.value - Date.now(); // tempo riba galioja ir automatiniam žaidimui
      if (wait > 0) await new Promise((r) => setTimeout(r, wait + 5));
      if (!run.current || document.hidden || reminding.value) break; // kol žaidėjas nežiūri, automatiškai nestatoma
      const r = await fn.current();
      if (r === null) break;
      net += r; n--;
      const c = conf.current;
      if (c.stopWin && net >= c.stopWin * UNIT) break;
      if (-net >= c.stopLoss * UNIT) break;
      const k = r > 0 ? c.onWin : c.onLoss;
      if (r !== 0) bet.value = Math.max(MIN_BET, k ? Math.floor((bet.value * (1 + k / 100)) / 100) * 100 : base);
    }
    bet.value = base; run.current = false; setOn(false);
  };
  const stop = () => { run.current = false; };
  return { on, left, start, stop, cfg, setCfg };
}
export function AutoFields({ a }: { a: ReturnType<typeof useAuto> }) {
  const set = (k: keyof AutoCfg) => (v: number) => a.setCfg({ ...a.cfg, [k]: v });
  return (
    <>
      <NumIn label={L('Raundų skaičius', 'Number of rounds')} hint={L('iki 100', 'up to 100')} value={a.on ? a.left : a.cfg.count} set={set('count')} min={1} max={100} d={0} disabled={a.on} />
      <div class="two">
        <NumIn label={L('Laimėjus keisti, %', 'After a win, %')} value={a.cfg.onWin} set={set('onWin')} min={-90} max={400} d={0} disabled={a.on} />
        <NumIn label={L('Pralaimėjus, %', 'After a loss, %')} value={a.cfg.onLoss} set={set('onLoss')} min={-90} max={400} d={0} disabled={a.on} />
        <NumIn label={L('Sustoti, kai +', 'Stop at +')} value={a.cfg.stopWin} set={set('stopWin')} min={0} max={1e7} d={0} disabled={a.on} />
        <NumIn label={L('Sustoti, kai −', 'Stop at −')} value={a.cfg.stopLoss} set={set('stopLoss')} min={1} max={1e7} d={0} disabled={a.on} />
      </div>
      <p class="soft small">{L('Procentai – kiek po raundo pakeisti statymą, 0 grąžina pradinį. Pralaimėjimo riba privaloma. Didinant statymą po pralaimėjimo vidutinė grąža nesikeičia, tik labiau svyruoja rezultatas.', 'The percentages change the bet after each round; 0 returns it to the first one. A loss limit is required. Raising bets after losses does not change the average return, it only makes the swings larger.')}</p>
    </>
  );
}
export function ManualAuto({ auto, set, disabled }: { auto: boolean; set: (v: boolean) => void; disabled?: boolean }) {
  return <Seg value={auto ? 'a' : 'm'} options={[['m', L('Pats', 'Manual')], ['a', L('Automatiškai', 'Auto')]]} onChange={(v) => set(v === 'a')} disabled={disabled} label={L('Režimas', 'Mode')} />;
}

/** Tarpo klavišas – pagrindinis veiksmas, kai fokusas ne lauke. */
export function useKeys(map: Record<string, () => void>) {
  const m = useRef(map); m.current = map;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(el.tagName) || document.querySelector('.veil')) return;
      if (e.key === ' ' && el.tagName === 'BUTTON') return;
      const h = m.current[e.key === ' ' ? 'space' : e.key.toLowerCase()];
      if (h) { e.preventDefault(); h(); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);
}

export function Dialog(p: { title: string; children: ComponentChildren; close?: () => void; big?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const all = () => [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href], select, summary') ?? [])];
    all()[0]?.focus();
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') p.close?.();
      if (e.key !== 'Tab' || !ref.current) return;
      const els = all();
      if (!els.length) return;
      const i = els.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); els[els.length - 1].focus(); }
      else if (!e.shiftKey && (i < 0 || i === els.length - 1)) { e.preventDefault(); els[0].focus(); }
    };
    addEventListener('keydown', f);
    return () => { removeEventListener('keydown', f); before?.focus?.(); };
  }, []);
  return (
    <div class="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) p.close?.(); }}>
      <div class={'dialog' + (p.big ? ' big' : '')} role="dialog" aria-modal="true" aria-label={p.title} ref={ref}>
        <h2>{p.title}</h2>
        {p.children}
      </div>
    </div>
  );
}

export function PavHead({ title, children }: { title: Text; children?: ComponentChildren }) {
  return <header class="pav-head"><h1>{T(title)}</h1>{children && <p>{children}</p>}</header>;
}

const P = (d: string) => (props: Record<string, unknown>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {...props}><path d={d} /></svg>;
export const Icon = {
  sound: P('M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12'),
  mute: P('M4 9v6h4l5 4V5L8 9H4zM17 9.5l5 5M22 9.5l-5 5'),
  sun: P('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5'),
  moon: P('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'),
  user: P('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 4-6 8-6s7.4 2 8 6'),
  check: P('M4 12.5 9.5 18 20 6.5'), x: P('M6 6l12 12M18 6 6 18'), play: P('M7 4v16l13-8z'), pause: P('M8 5v14M16 5v14'),
  left: P('M15 5l-7 7 7 7'), right: P('M9 5l7 7-7 7'), clock: P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2'),
};

/** Siaurame ekrane pasirinktas žaidimas visada matomas skirtukų juostoje. */
export function useScrollActive(dep: unknown) {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.games [aria-current]'), box = el?.parentElement;
    if (el && box) box.scrollLeft = el.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
  }, [dep]);
}
