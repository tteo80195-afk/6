import { signal } from '@preact/signals';
import { useMemo } from 'preact/hooks';
import { L, T } from '../app/i18n';
import { persisted } from '../app/store';
import { sfx } from '../app/audio';
import { Seg } from '../ui/bits';
import { Card } from '../ui/cards';
import { DRILLS, drill, type DrillType } from '../core/poker/drill';
import bank from '../data/treniruoklis.json';

type Row = [DrillType, number, number[]];
const BANK = bank as unknown as Row[];
export const TOTAL = BANK.reduce((s, x) => s + x[2].length, 0);
/** Kiekvienos situacijos rezultatas: tipas, lygis ir numeris → 1 teisingai, 0 klaidingai (paskutinis bandymas). */
export const solved = persisted<Record<string, 0 | 1>>('poktren', {});
const setup = persisted<{ type: DrillType | 'visi'; level: number }>('poktrenset', { type: 'visi', level: 1 });
const keyOf = (t: string, l: number, i: number) => `${t}${l}-${i}`;
export const scoreOf = (t: DrillType, level?: number) => { let n = 0, ok = 0, all = 0; for (const [id, l, s] of BANK) if (id === t && (!level || l === level)) { all += s.length; s.forEach((_, i) => { const v = solved.value[keyOf(id, l, i)]; if (v !== undefined) { n++; ok += v; } }); } return { n, ok, all }; };
export const openTrainer = (type: DrillType) => { setup.value = { ...setup.value, type }; at.value = null; [...document.querySelectorAll<HTMLElement>('[role=tab]')].find((x) => x.textContent === L('Treniruoklis', 'Trainer'))?.click(); };

/** Kita situacija: pirma nespręstos, paskui klaidingai išspręstos, tada bet kuri. Mišriame režime dažniau parenkama silpniausia rūšis. */
function next(not?: string): { t: DrillType; l: number; i: number } {
  const { type, level } = setup.value, rows = BANK.filter(([t, l]) => l === level && (type === 'visi' || t === type)), all = rows.flatMap(([t, l, s]) => s.map((_, i) => ({ t, l, i }))).filter((x) => keyOf(x.t, x.l, x.i) !== not);
  const fresh = all.filter((x) => solved.value[keyOf(x.t, x.l, x.i)] === undefined), wrong = all.filter((x) => solved.value[keyOf(x.t, x.l, x.i)] === 0); let pool = fresh.length ? fresh : wrong.length ? wrong : all;
  if (type === 'visi' && Math.random() < 0.5) { const w = DRILLS.map((d) => ({ id: d.id, ...scoreOf(d.id) })).filter((x) => x.n >= 3).sort((a, b) => a.ok / a.n - b.ok / b.n)[0], q = w && pool.filter((x) => x.t === w.id); if (q?.length) pool = q; }
  return pool[Math.floor(Math.random() * pool.length)];
}
const at = signal<{ t: DrillType; l: number; i: number } | null>(null), said = signal<string | null>(null);

export function Trainer() {
  const cur = (at.value ??= next()), d = useMemo(() => drill(cur.t, BANK.find(([t, l]) => t === cur.t && l === cur.l)![2][cur.i])!, [cur]), a = said.value, ok = a === d.best, meta = DRILLS.find((x) => x.id === cur.t)!;
  const set = (x: Partial<typeof setup.value>) => { setup.value = { ...setup.value, ...x }; said.value = null; at.value = next(); };
  const say = (id: string) => { if (a) return; said.value = id; solved.value = { ...solved.value, [keyOf(cur.t, cur.l, cur.i)]: id === d.best ? 1 : 0 }; if (id === d.best) sfx.bell(3); else sfx.tap(); };
  const go = () => { said.value = null; at.value = next(keyOf(cur.t, cur.l, cur.i)); }, doneN = Object.keys(solved.value).length;
  return (
    <div class="trainer">
      <div class="tr-set">
        <div class="field"><span class="lab">{L('Lygis', 'Level')}</span><Seg label={L('Lygis', 'Level')} value={setup.value.level} onChange={(level) => set({ level })} options={[[1, L('Aišku', 'Clear')], [2, L('Vidutiniška', 'Medium')], [3, L('Ties riba', 'Close')]]} /></div>
        <ul class="tr-types">{[{ id: 'visi' as const, name: ['Visos rūšys', 'All kinds'] as const, about: [`${TOTAL} situacijų`, `${TOTAL} situations`] as const }, ...DRILLS].map((x) => { const s = x.id === 'visi' ? null : scoreOf(x.id); return <li key={x.id}><button type="button" aria-pressed={setup.value.type === x.id} onClick={() => set({ type: x.id })}><b>{T(x.name as [string, string])}</b><small>{s?.n ? L(`teisingai ${s.ok} iš ${s.n}`, `${s.ok} of ${s.n} right`) : T(x.about as [string, string])}</small></button></li>; })}</ul>
      </div>
      <div class="tr-stage">
        <p class="tr-kind">{T(meta.name)} <span>{L('Bankas', 'Pot')} {d.pot}</span></p>
        <h3>{T(d.spot)}</h3>
        <div class="tr-cards">
          {d.board.length > 0 && <div><small>{L('Lenta', 'Board')}</small><div class="tr-row">{d.board.map((c) => <Card key={c} c={c} w={58} />)}</div></div>}
          {d.villain && <div><small>{L('Varžovas', 'Opponent')}</small><div class="tr-row">{d.villain.map((c) => <Card key={c} c={c} w={58} />)}</div></div>}
          <div><small>{L('Tavo kortos', 'Your cards')}</small><div class="tr-row mine">{d.hero.map((c) => <Card key={c} c={c} w={76} />)}</div></div>
        </div>
        <div class="tr-ask">{d.options.map((o) => <button key={o.id} type="button" class={'btn ' + (a ? (o.id === d.best ? 'good-b' : o.id === a ? 'bad-b' : '') : 'main')} disabled={!!a} onClick={() => say(o.id)}>{T(o.label)}</button>)}</div>
        <div class="tr-why" aria-live="polite">{a ? <><p><strong>{ok ? L('Teisingai.', 'Right.') : L(`Geriau: ${T(d.options.find((o) => o.id === d.best)!.label).toLowerCase()}.`, `Better: ${T(d.options.find((o) => o.id === d.best)!.label).toLowerCase()}.`)}</strong> {T(d.why)}</p><button type="button" class="btn dark" onClick={go}>{L('Kita situacija', 'Next situation')}</button></> : <p class="soft">{L('Ką darytum?', 'What would you do?')}</p>}</div>
      </div>
      <p class="soft small">{L(`Išspręsta ${doneN} iš ${TOTAL}. Kreditai čia nestatomi. Atsakymai suskaičiuoti su paprastomis prielaidomis: varžovas meta tai, kas lentos nepataikė, o vėliau daugiau nestatoma. Todėl ties riba galimi ir kiti geri sprendimai.`, `Solved ${doneN} of ${TOTAL}. No credits are staked here. Answers are calculated with simple assumptions: opponents fold what misses the board and nobody bets later. Close spots can therefore have other good answers.`)}</p>
    </div>
  );
}
