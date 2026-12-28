import { reelStop } from '../app/moments';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { L, T, cr, crs, mul, num, pct, plural, signed } from '../app/i18n';
import { onBreak, play, settings, stopReason, toast } from '../app/bank';
import { sfx } from '../app/audio';
import { BetInput, GameInfo, MainBtn, RtpStrip, bet, showStage, useKeys } from '../ui/bits';
import { Canvas, reduced } from '../ui/canvas';
import { LINES, ONE, automatas, type Slot, type SlotO, type Win } from '../core/games/slots';
import { DEMO_OF, demoOf, falls } from '../core/premijos';
import DATA from '../data/automatai.json';
import { Glyph } from './art';
import { Machine } from './machine';
import { SKINS } from './scenes';

type Stat = { rounds: number; rtp: number; se: number; sd: number; hit: number; over: number; big: number; cap: number; max: number };
const stat = (id: string) => (DATA as unknown as Record<string, Stat>)[id];
interface Say { kind: 'idle' | 'run' | 'end'; sum: number; note: string; left?: number; mult?: number; star?: number; card?: Card }
/** Kortelė virš būgnų: kas ką tik prasidėjo arba baigėsi. `sign` – burtais parinktas ženklas. */
interface Card { big: string; text: string; sub?: string; sign?: number }

export function SlotView({ slot }: { slot: Slot }) {
  const m = useMemo(() => new Machine(slot), [slot.id]), [busy, setBusy] = useState(false), [say, setSay] = useState<Say>({ kind: 'idle', sum: 0, note: '' }), [res, setRes] = useState<{ o: SlotO; bet: number; payout: number } | null>(null);
  const alive = useRef(true), tumble = slot.reels.length < 2, sk = SKINS[slot.id];
  useEffect(() => { alive.current = true; m.sound = { stop: reelStop, pop: () => sfx.drop(0.8), grow: () => sfx.whoosh(0.35), comb: () => sfx.chip() }; return () => { alive.current = false; m.skip = true; }; }, [m]);
  // Pavyzdys: ta pati animacija su iš anksto žinoma sėkla. Bankas nekviečiamas, todėl kreditai, istorija, sėklos ir ribos nepaliečiami; vietoj kreditų rodomi daugikliai
  const [demo, setDemo] = useState(false), halt = useRef(false), fmt = (v: number, d = demo) => (d ? mul(v / ONE) : cr(v));
  const value = (pay: number, b: number) => Math.floor((b * pay) / ONE);
  const describe = (w: Win, b: number, mult = 1, d = demo) => { const x = `${w.n} × ${T(slot.syms[w.sym])}`, v = fmt(value(w.pay * mult, b), d); return (w.line !== undefined ? L(`${w.line + 1} linija: `, `Line ${w.line + 1}: `) : w.ways ? L(`${w.ways} ${plural(w.ways, 'būdas', 'būdai', 'būdų')}: `, `${w.ways} ${w.ways > 1 ? 'ways' : 'way'}: `) : '') + x + ', ' + v; };

  const tag = (w: Win, b: number, mult: number, d = demo) => ({ cells: w.cells, text: fmt(value(w.pay * mult, b), d) });

  const go = async () => {
    if (demo) return; if (busy) { m.skip = true; return; }
    const b = bet.value, r = play(automatas, { slot: slot.id }, b, 2500, 90_000); if (!r) return; sfx.bet();
    if (await show(r.o, b, false)) { r.finish(); end(r.o, b, r.payout); }
  };
  const example = async () => {
    if (busy || demo) return; const s = stopReason(); if (s) return toast(s, 'warn');
    const o = demoOf(slot); setDemo(true); showStage(true); setTimeout(() => document.querySelector<HTMLElement>('.dock .stop')?.focus({ preventScroll: true }), 60);
    if (await show(o, ONE, true)) end(o, ONE, o.total, true); else if (alive.current) close();
  };
  const close = () => { setBusy(false); setDemo(false); setRes(null); setSay({ kind: 'idle', sum: 0, note: '' }); m.reset(); setTimeout(() => document.querySelector<HTMLElement>('.dock .btn.main')?.focus({ preventScroll: true }), 60); };
  const end = (o: SlotO, b: number, payout: number, d = false) => { setBusy(false); setRes({ o, bet: b, payout }); setSay({ kind: 'end', sum: payout, note: '', mult: tumble ? Math.max(1, ...o.steps.filter((s) => s.wins.length).map((s) => s.mult)) : undefined, card: payout > b && slot.bonus.is(o) ? { big: fmt(payout, d), text: L('premija baigta', 'bonus complete') } : undefined }); m.skip = false; if (payout > b) sfx.win(payout / b); };
  /** Parodo visus žingsnius; false – puslapis uždarytas arba pavyzdys sustabdytas. */
  const show = async (o: SlotO, b: number, ex: boolean) => {
    const off = () => !alive.current || halt.current, q = settings.value.fast || reduced(); halt.current = m.skip = false; m.fast = q ? 0.55 : 1; setBusy(true); setRes(null); let sum = 0;
    for (const [i, st] of o.steps.entries()) {
      m.mood(st.kind === 'free' || st.kind === 'hold' || st.kind === 'respin' ? 1 : tumble ? Math.min(1, i / 5) : 0);
      // Surinkti koriai jau garantuoti, todėl rodoma jų suma; ką atnešė šis kartojimas, parašoma tik jam pasibaigus
      const hold = st.kind === 'hold', was = o.steps[i - 1], combs = (s: typeof st) => s.values!.reduce((a, v) => a + (v || 0), 0), base: Say = { kind: 'run', sum: value(sum + (hold ? combs(was) : 0), b), note: '', left: st.kind === 'free' ? (o.steps[i - 1]?.kind === 'free' ? o.steps[i - 1].left! : 10) - 1 : hold ? (was.left ?? 3) - 1 : st.left, mult: tumble && slot.id === 'kalve' ? st.mult : undefined, star: st.kind === 'free' ? o.star : undefined };
      if (st.kind === 'respin') base.note = L('Pakartotinis sukimas', 'Respin'); setSay(base);
      await m.play(st, i === 0 || o.steps[i - 1].kind !== st.kind); if (off()) return false;
      if (hold) { base.left = st.left; base.sum = value(sum + combs(st), b); setSay({ ...base }); }
      const wide = st.kind === 'free' && st.grown?.length ? st.wins[st.wins.length - 1] : null, plain = wide ? st.wins.slice(0, -1) : st.wins;
      if (plain.length) { sum += plain.reduce((a, w) => a + w.pay, 0) * st.mult; m.showWin(plain.flatMap((w) => w.cells), plain.length === 1 ? plain[0].line : -1, plain.map((w) => tag(w, b, st.mult, ex))); setSay({ ...base, sum: value(sum, b), note: plain.length > 1 ? L(`${plain.length} laimėjimai`, `${plain.length} wins`) : describe(plain[0], b, st.mult, ex), left: st.left ?? base.left }); sfx.bell(Math.min(i, 9)); await m.wait(st.kind === 'free' ? 620 : tumble ? 560 : o.steps.length > 1 ? 800 : 500); }
      if (wide) { await m.expand(st.grown!, wide.sym); sum += wide.pay; m.showWin(wide.cells, -1, [tag(wide, b, 1, ex)]); setSay({ ...base, sum: value(sum, b), note: describe(wide, b, 1, ex), left: st.left ?? base.left }); sfx.bell(6); await m.wait(1000); }
      if (st.add) { setSay({ ...base, sum: value(sum, b), note: L(`+${st.add} nemokamų sukimų`, `+${st.add} free spins`), left: st.kind === 'free' ? st.left : 10, star: o.star, card: { big: `+${st.add}`, text: L('nemokamų sukimų', 'free spins'), sub: slot.id === 'svente' ? L('visos išmokos ×2', 'all payouts ×2') : L(`${T(slot.syms[o.star!])}: šis simbolis užpildo visą būgną`, `${T(slot.syms[o.star!])}: this symbol expands to fill whole reels`), sign: st.kind === 'free' ? undefined : o.star } }); m.mood(1); sfx.horn(); await m.wait(st.kind !== 'free' && o.star !== undefined ? 2400 : 1500); }
      if (slot.id === 'koriai' && i === 0 && o.steps.length > 1) { setSay({ ...base, note: L('Koriai lieka, lentyna pildoma', 'Honeycombs stay, the shelf fills up'), left: 3, card: { big: String(m.combs), text: L(`${plural(m.combs, 'korys', 'koriai', 'korių')} lieka vietoje`, 'honeycombs stay in place'), sub: L('kiekvienas naujas korys grąžina 3 kartojimus', 'every new honeycomb resets the respins to 3') } }); m.mood(1); sfx.horn(); await m.wait(1500); }
      if (tumble && st.wins.length && i < o.steps.length - 1) await m.burst(st.wins.flatMap((w) => w.cells));
      if (off()) return false;
    }
    return true;
  };
  // Po raundo paskutinio žingsnio laimėjimai rodomi po vieną
  const last = res?.o.steps[res.o.steps.length - 1], [k, setK] = useState(0);
  useEffect(() => { setK(0); if (!last?.wins.length) return; const t = setInterval(() => setK((x) => x + 1), 1300); return () => clearInterval(t); }, [res]);
  const cur = last?.wins.length ? last.wins[k % last.wins.length] : null;
  useEffect(() => { if (cur && res) m.showWin(cur.cells, cur.line ?? -1, [tag(cur, res.bet, last!.mult)]); }, [cur]);
  useKeys({ space: () => void go() });

  const net = res ? res.payout - res.bet : 0, d = stat(slot.id), free = say.star !== undefined || (say.kind === 'run' && say.left !== undefined && slot.id === 'svente');
  // Premijos pabaiga: suma, kiek sukimų, daugiklis. Grąžinus mažiau nei statyta – be spalvos ir garso, tik skaičiai
  const n = res ? (tumble ? falls(res.o) : res.o.steps.length - 1) : 0, sumup = res && slot.bonus.is(res.o) ? (tumble ? L('Griūčių', 'Collapses') : slot.extra.nemokami ? L('Nemokamų sukimų', 'Free spins') : L('Kartojimų', 'Respins')) + `: ${n} · ` + (demo ? L(`iš 100 grįžtų ${num(res.payout / 100, 2, 0)}`, `100 would return ${num(res.payout / 100, 2, 0)}`) : L(`iš viso ${mul(res.payout / res.bet)} statymo`, `${mul(res.payout / res.bet)} the bet in total`)) : '';
  const status = say.kind === 'run' && say.left !== undefined ? (slot.id === 'koriai' ? L(`Korių ${m.combs} iš 15 · liko kartojimų: ${say.left}`, `${m.combs} of 15 honeycombs · respins left: ${say.left}`) : free || slot.id === 'observatorija' ? L(`Liko nemokamų sukimų: ${say.left}`, `Free spins left: ${say.left}`) + (slot.id === 'svente' ? L(', išmokos ×2', ', payouts ×2') : '') : '') : '';
  return (
    <div class="slot" style={`--sink:${sk.ink};--sglow:${sk.glow};--sframe:${sk.frame};--ssky:${sk.sky}`}>
      <div class={'stage cab ' + slot.id + (demo ? ' demo' : '')}>
        <Canvas draw={m.back} wake={m.wakeBack} label={T(slot.name)} />
        <div class="reelbox" aria-hidden="true" ref={(e) => { m.place = e && ((b) => { e.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`; e.parentElement!.style.setProperty('--ry', m.geom.y + 'px'); }); }}><Canvas draw={m.draw} wake={m.wake} />
          {say.card && <div class={'moment ' + say.kind} key={say.kind + say.left}><b>{say.card.big}</b><span>{say.card.text}</span>{say.card.sign !== undefined && <i>{slot.syms.slice(0, -1).map((_, i) => <u key={i} class={i === say.card!.sign ? 'on' : ''}><Glyph slot={slot.id} s={i} /></u>)}</i>}{say.card.sub && <small>{say.card.sub}</small>}</div>}</div>
        {demo && <p class="ex">{L('pavyzdys', 'example')}</p>}
        <header class="cab-top">
          {slot.id === 'kalve' ? <ol class="ladder" aria-label={L('Daugiklis', 'Multiplier')}>{[1, 2, 3, 4, 5, 6].map((x) => <li key={x} class={(say.mult ?? 1) === x || (x === 6 && (say.mult ?? 1) > 6) ? 'on' : ''}>×{x === 6 && (say.mult ?? 1) > 6 ? say.mult : x}</li>)}</ol>
            : status ? <p class="status">{status}{say.star !== undefined && <span>{L('Simbolis', 'Symbol')} <Glyph slot={slot.id} s={say.star} size={34} /></span>}</p> : <h1>{T(slot.name)}</h1>}
        </header>
        <div class={'cab-say' + (say.kind === 'idle' ? ' idle' : '')} aria-live="polite">
          {say.kind === 'run' ? <><strong class={say.sum > 0 ? 'num' : ''}>{say.sum > 0 ? fmt(say.sum) : '\u00a0'}</strong><span style={say.note ? '' : 'visibility:hidden'}>{say.note || '\u00a0'}</span></>
            : res ? <><strong class={'num' + (net > 0 ? ' plus' : '')}>{res.payout > 0 ? fmt(res.payout) : '0'}{net > 0 && !sumup && <em>{mul(res.payout / res.bet)}</em>}</strong><span>{res.o.capped ? L('Pasiekta 5 000× riba. ', 'The 5,000× cap was reached. ') : ''}{sumup ? sumup : cur && res.o.steps.length === 1 ? describe(cur, res.bet, last!.mult) : res.payout === 0 ? L('Laimėjimo nėra', 'No win') : net > 0 ? signed(net) : L(`Grąžinta ${cr(res.payout)} iš ${cr(res.bet)}`, `${cr(res.payout)} of ${cr(res.bet)} returned`)}</span></>
              : <><strong>{'\u00a0'}</strong><span>{T(slot.mech)}</span></>}
        </div>
      </div>
      <div class="panel dock">
        {demo ? <><p class="small">{L('Pavyzdys be kreditų. Balansas, istorija ir ribos nesikeičia.', 'An example without credits. Balance, history and limits stay as they are.')}</p><button type="button" class="btn dark wide stop" onClick={() => { if (busy) halt.current = m.skip = true; else close(); }}>{busy ? L('Sustabdyti pavyzdį', 'Stop the example') : L('Baigti pavyzdį', 'Close the example')}</button></>
          : <><BetInput disabled={busy} /><MainBtn onClick={() => void go()}>{busy ? L('Praleisti animaciją', 'Skip the animation') : <>{L('Sukti', 'Spin')}<span class="only-m">&nbsp;{crs(bet.value)}</span></>}</MainBtn></>}
      </div>
      {d?.sd && <dl class="facts">
        <div><dt>{L('Grąžina bent kiek', 'Returns something')}</dt><dd>{pct(d.hit, 1)} <small>{L('sukimų', 'of spins')}</small></dd></div>
        <div><dt>{L('Grąžina daugiau nei statymą', 'Returns more than the bet')}</dt><dd>{pct(d.over, 1)} <small>{L('sukimų', 'of spins')}</small></dd></div>
        <div><dt>{L('Svyravimai', 'Volatility')}</dt><dd>{T(slot.vol)} <small>{L('standartinis nuokrypis', 'standard deviation')} {num(d.sd, 1)}×</small></dd></div>
        <div><dt>{L(`Didžiausias per ${num(d.rounds / 1e9)} mlrd. sukimų`, `Largest in ${num(d.rounds / 1e9)} billion spins`)}</dt><dd>{num(Math.min(d.max, slot.cap / ONE))}× <small>{d.cap ? L(`riba 5 000×, ją pasiekia 1 iš ${num(Math.round(d.rounds / d.cap / 1e5) / 10, 1)} mln.`, `cap 5,000×, hit by 1 in ${num(Math.round(d.rounds / d.cap / 1e5) / 10, 1)}M`) : L('riba 5 000× nepasiekta', 'cap 5,000× never reached')}</small></dd></div>
      </dl>}
      <RtpStrip def={automatas} p={{ slot: slot.id }} cfg={slot.id} />
      <GameInfo def={automatas} how={<><Bonus slot={slot} off={busy || demo || onBreak.value} go={() => void example()} /><Rules slot={slot} /></>} extra={[{ label: L('Išmokos', 'Payouts'), body: () => <Pays slot={slot} /> }, { label: L('Juostos', 'Reel strips'), body: () => <Strips slot={slot} /> }]} />
    </div>
  );
}

/** Premijos pavyzdys ir tikras jos dažnis – tas pats skaičius, kaip matematika.json (Slot.bonus.p). */
function Bonus({ slot, off, go }: { slot: Slot; off: boolean; go: () => void }) {
  const { name, p, exact } = slot.bonus, every = num(1 / p, p > 0.01 ? 1 : 0);
  return <div class="bonus"><button type="button" class="btn" disabled={off} onClick={go}>{L('Parodyti premiją', 'Show the bonus')}</button>
    <p><b>{T(name)}: {L(`1 iš ${every} sukimų`, `1 in ${every} spins`)}</b><small>{exact ? L('Dažnis apskaičiuotas tiksliai.', 'This frequency is calculated exactly.') : L('Dažnis išmatuotas per 1 mlrd. sukimų.', 'This frequency was measured over 1 billion spins.')} {L(`Rodomas vidurinis iš ${DEMO_OF} atvejų: pusė būna mažesni.`, `This is the middle one of ${DEMO_OF} cases: half are smaller.`)}</small></p></div>;
}
const x4 = (v: number) => '×' + num(v / ONE, 3, 0);
function Pays({ slot }: { slot: Slot }) {
  const lim = slot.extra.ribos as number[] | undefined, scat = slot.extra.skliaidosIsmokos as number[] | undefined, ids = slot.syms.map((_, i) => i).reverse(), lines = !lim && !!slot.extra.linijos, spec = [slot.extra.laukinis, slot.extra.laukinisIrSkliaida, slot.extra.skliaida, slot.extra.korys];
  const rows = (s: number): [string, number][] => { const p = slot.pays[s]; if (!p || !p.some(Boolean)) { return scat && spec.includes(s) && (s === slot.extra.skliaida || s === slot.extra.laukinisIrSkliaida) ? [5, 4, 3].map((n) => [String(n), scat[n]]) : []; } return lim ? p.map((v, i) => [i === p.length - 1 ? lim[i] + '+' : lim[i + 1] - 1 > lim[i] ? `${lim[i]}–${lim[i + 1] - 1}` : String(lim[i]), v] as [string, number]).reverse() : p.map((v, n) => [String(n), v] as [string, number]).filter((x) => x[1]).reverse(); };
  const tag = (s: number) => (s === slot.extra.laukinisIrSkliaida ? L('keičia bet kurį simbolį, 3 duoda nemokamus sukimus', 'replaces any symbol, 3 give free spins') : s === slot.extra.laukinis ? L('keičia bet kurį paprastą simbolį', 'replaces any regular symbol') : s === slot.extra.skliaida ? L('3 bet kur duoda nemokamus sukimus', '3 anywhere give free spins') : s === slot.extra.korys ? L('6 pradeda pildyti lentyną', '6 start filling the shelf') : '');
  return (
    <div class="stack">
      <div class="paytable" style={`--reel:${SKINS[slot.id].reel};--rink:${slot.id === 'observatorija' ? '#fff' : '#2a1a10'}`}>{ids.map((s) => <div key={s}><Glyph slot={slot.id} s={s} /><div><h3>{T(slot.syms[s])}</h3>{tag(s) && <p>{tag(s)}</p>}<table><tbody>{rows(s).map(([n, v]) => <tr key={n}><td>{n}</td><td class="r">{x4(v)}</td><td class="r amt">{crs(Math.floor((bet.value * v) / ONE))}</td></tr>)}</tbody></table></div></div>)}</div>
      <p class="soft small prose">{L(`Paskutiniame stulpelyje – kreditai, kai statymas ${cr(bet.value)}.`, `The last column shows credits at a bet of ${cr(bet.value)}.`)} {lines ? L('Išmoka – visas statymas, padaugintas iš šio skaičiaus, už kiekvieną liniją. Kelių linijų išmokos sudedamos.', 'Payout = total bet × this number, for each line. Payouts from several lines are added up.') : lim ? L('Kairėje – kiek vienodų simbolių, viduryje – iš kiek dauginamas visas statymas.', 'Left: how many matching symbols. Middle: what the total bet is multiplied by.') : L('Išmoka – visas statymas, padaugintas iš šio skaičiaus ir iš būdų skaičiaus.', 'Payout = total bet × this number × the number of ways.')}</p>
      {lines && <><h3>{L('Linijos', 'Lines')}</h3><div class="lines">{LINES.map((l, i) => <figure key={i}><svg viewBox="0 0 50 30" aria-hidden="true">{Array.from({ length: 15 }, (_, k) => <rect key={k} x={Math.floor(k / 3) * 10 + 1} y={(k % 3) * 10 + 1} width="8" height="8" rx="1.5" fill="var(--line)" />)}<polyline points={l.map((r, c) => `${c * 10 + 5},${r * 10 + 5}`).join(' ')} fill="none" stroke="var(--pav)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" /></svg><figcaption>{i + 1}</figcaption></figure>)}</div></>}
      {slot.id === 'koriai' && <><h3>{L('Korių vertės', 'Honeycomb values')}</h3><div class="scroll"><table class="vals"><thead><tr><th>{L('Vertė', 'Value')}</th>{(slot.extra.vertes as number[]).map((v) => <th key={v} class="r">{x4(v)}</th>)}</tr></thead><tbody><tr><td>{L('Šansas', 'Chance')}</td>{(slot.extra.verciuSvoriai as number[]).map((v, i) => <td key={i} class="r">{pct(v / 1000, 1)}</td>)}</tr></tbody></table></div><p class="small">{L('Užpildžius visus 15 langelių, pridedama ×1 000.', 'Filling all 15 cells adds ×1,000.')}</p></>}
    </div>
  );
}
function Strips({ slot }: { slot: Slot }) {
  const one = slot.reels.length === 1;
  return <div class="stack"><p class="prose">{one ? L('Visi langeliai traukiami iš šios vienos juostos: kiek kartų simbolis joje yra, toks jo šansas.', 'Every cell is drawn from this single strip: a symbol’s chance equals how often it appears here.') : L('Tikros juostos nuo viršaus iki apačios. Būgnas sustoja bet kurioje vietoje su vienoda tikimybe, matomi trys simboliai iš eilės.', 'The real strips, top to bottom. A reel is equally likely to stop at any position and shows three symbols in a row.')}</p>
    <div class={'strips' + (one ? ' one' : '')} style={`--reel:${SKINS[slot.id].reel}`}>{slot.reels.map((r, i) => <div key={i}><b>{one ? '' : i + 1} <small>{r.length}</small></b>{r.map((s, k) => <Glyph key={k} slot={slot.id} s={s} />)}</div>)}</div></div>;
}
function Rules({ slot }: { slot: Slot }) {
  const t: Record<string, [string, string][]> = {
    gintaras: [['Moka 3, 4 arba 5 vienodi simboliai iš eilės nuo kairiojo būgno bet kurioje iš 10 linijų.', 'Three, four or five matching symbols in a row, starting from the left reel, pay on any of the 10 lines.'], ['Gintaras būna tik ant 2, 3 ir 4 būgno. Pasirodęs jis užpildo visą būgną ir keičia bet kurį simbolį.', 'Amber appears only on reels 2, 3 and 4. It spreads over the whole reel and replaces any symbol.'], ['Po to gintaro būgnai lieka vietoje, o kiti vieną kartą persukami nemokamai.', 'The amber reels then stay in place while the others spin once more for free.']],
    svente: [['Linijų nėra. Simbolis moka, jei yra ant trijų ar daugiau būgnų iš eilės nuo kairės, bet kurioje eilėje. Lapas, gilė ir uoga moka nuo keturių.', 'There are no lines. A symbol pays when it appears on three or more reels in a row from the left, in any position. Leaf, acorn and berry pay from four.'], ['Jei ant būgno yra keli tokie simboliai, išmoka didėja: 2, 1 ir 3 pelėdos ant trijų būgnų – tai 2 × 1 × 3 = 6 būdai, ir kiekvienas moka.', 'Several matching symbols on a reel raise the payout: 2, 1 and 3 owls on three reels make 2 × 1 × 3 = 6 ways, and each one pays.'], ['Trys žvaigždės bet kur duoda 10 nemokamų sukimų, kuriuose visos išmokos dvigubos. Dar trys žvaigždės prideda 10, iš viso iki 100.', 'Three stars anywhere give 10 free spins with all payouts doubled. Three more stars add 10, up to 100 in total.']],
    kalve: [['Moka 6 ar daugiau vienodų simbolių bet kurioje lauko vietoje.', 'Six or more matching symbols anywhere on the grid pay.'], ['Laimėję simboliai subyra, likę nukrenta, o iš viršaus atkrenta nauji.', 'Winning symbols crumble, the rest fall and new ones drop in from above.'], ['Pirmos išmokos dauginamos iš 1, po griūties – iš 2, po kitos – iš 3 ir taip toliau, kol nebėra ką išmokėti.', 'The first payouts are multiplied by 1, those after a collapse by 2, then by 3 and so on, until nothing pays.']],
    turgus: [['Moka grupės iš 5 ar daugiau vienodų vaisių, susilietusių kraštinėmis. Kampai nesiskaito.', 'Groups of five or more matching fruits that touch side to side pay. Corners do not count.'], ['Išmokėtos grupės dingsta, vaisiai nukrenta ir gali susidaryti naujos grupės.', 'Paid groups disappear, the fruits above fall and new groups may form.'], ['Kuo didesnė grupė, tuo didesnė išmoka: 25 ir daugiau moka daugiausia.', 'Larger groups pay more; 25 or more pay the most.']],
    koriai: [['Vienodi simboliai moka iš kairės 10 linijų, bitė ant 2, 3 ir 4 būgno keičia bet kurį paprastą simbolį.', 'Matching symbols pay from the left on 10 lines; the bee on reels 2, 3 and 4 replaces any regular symbol.'], ['Kiekvienas korys turi vertę. Jei jų iškrenta 6 ar daugiau, koriai lieka, o kiti langeliai sukami iš naujo.', 'Every honeycomb carries a value. When six or more land, they stay and the other cells spin again.'], ['Tokių sukimų yra 3, o naujam koriui iškritus vėl lieka 3. Kiekviename laisvame langelyje korys kaskart iškrenta su 5,5 % tikimybe.', 'There are 3 such respins, and a new honeycomb sets the count back to 3. Each free cell has a 5.5% chance of a honeycomb every time.'], ['Pabaigoje išmokama visų korių suma, o už pilną lentyną pridedama ×1 000. Jei korių mažiau nei 6, jų vertės nemokamos.', 'At the end all honeycomb values are paid, and a full shelf adds ×1,000. With fewer than six honeycombs, their values are not paid.']],
    observatorija: [['Trys ar daugiau vienodų simbolių iš kairės moka bet kurioje iš 10 linijų. Gaublys, žvaigždynas ir saulė moka jau nuo dviejų.', 'Three or more matching symbols from the left pay on any of the 10 lines. The globe, constellation and sun pay from two.'], ['Teleskopas keičia bet kurį simbolį, visada tą, kuris moka daugiausia. Trys teleskopai bet kur duoda 10 nemokamų sukimų.', 'The telescope replaces any symbol, always the one that pays most. Three telescopes anywhere give 10 free spins.'], ['Prieš nemokamus sukimus atsitiktinai parenkamas vienas simbolis. Kai jo yra ant tiek būgnų, už kiek jis moka, jis užpildo juos visus ir moka visose 10 linijų, net jei būgnai negretimi.', 'One symbol is picked at random before the free spins. When it lands on as many reels as it needs to pay, it fills them all and pays on all 10 lines, even if the reels are not adjacent.'], ['Trys teleskopai nemokamuose sukimuose prideda dar 10, iš viso iki 100.', 'Three telescopes during free spins add 10 more, up to 100 in total.']],
  };
  return <><ul>{t[slot.id].map((x, i) => <li key={i}>{T(x)}</li>)}</ul><p>{L('Baigtis žinoma iškart paspaudus, animacija ją tik parodo. Būgnai (lauko stulpeliai) visada stoja vienodu ritmu ir niekada dirbtinai nelėtėja. Automatinio sukimo nėra, tarp sukimų bent 2,5 sekundės.', 'The result is known the moment you press; the animation only shows it. The reels always stop at the same pace and never slow down for suspense. There is no autoplay, and at least 2.5 seconds pass between spins.')}</p></>;
}
