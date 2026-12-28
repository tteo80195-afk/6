import { L, T, num, plural } from '../app/i18n';
import { each, persisted } from '../app/store';
import type { Text } from '../core/game';
import type { Leak } from '../core/poker/review';
import { DRILLS, type DrillType } from '../core/poker/drill';
import { analyse } from './Review';
import { hands } from './room';
import { openTrainer, scoreOf } from './Trainer';

interface Day { at: number; n: number; d: number; m: [code: Leak, bb: number][] }
/** Lengvas savaitės žurnalas: tik klaidų rūšys ir kaina, be kortų. */
const week = persisted<Day[]>('pokersav', [], each(() => true));
const WEEK = 7 * 864e5; let timer = 0;
/** Naujos rankos išanalizuojamos po vieną laisvu metu. */
export function syncWeek() {
  clearTimeout(timer); const last = week.value.reduce((a, x) => Math.max(a, x.at), 0), todo = hands.value.filter((h) => h.variant !== 'omaha' && h.at > last && h.at > Date.now() - WEEK).sort((a, b) => a.at - b.at)[0]; if (!todo) return;
  timer = setTimeout(() => { const d = analyse(todo); week.value = [...week.value.filter((x) => x.at > Date.now() - WEEK), { at: todo.at, n: 1, d: d.length, m: d.flatMap((x) => (x.code && x.level !== 'ok' ? [[x.code, Math.round((10 * x.loss) / todo.bb) / 10] as [Leak, number]] : [])) }].slice(-3000); syncWeek(); }, 400) as unknown as number;
}
const LEAKS: Record<Leak, { name: Text; tip: Text; drill: DrillType }> = {
  entry: { name: ['Įeini į banką su per silpnomis rankomis', 'You enter pots with hands that are too weak'], tip: ['Kuo daugiau žaidėjų dar veiks po tavęs, tuo stipresnės rankos reikia.', 'The more players act after you, the stronger your hand must be.'], drill: 'vieta' },
  limp: { name: ['Tik atsakai, kai ranką verta kelti', 'You only call when the hand is worth a raise'], tip: ['Keldamas gali laimėti iškart, atsakydamas – tik parodęs geriausią ranką.', 'A raise can win at once; a call wins only if your cards are best at the end.'], drill: 'vieta' },
  open: { name: ['Meti rankas, kurias iš tos vietos verta kelti', 'You fold hands worth raising from that seat'], tip: ['Arčiau mygtuko verta žaisti daugiau rankų.', 'Closer to the button, more hands are worth playing.'], drill: 'vieta' },
  call: { name: ['Moki, kai laimėti per maža tikimybė', 'You pay when the chance to win is too small'], tip: ['Prieš atsakydamas padalyk kainą iš banko po atsakymo: tiek procentų ir reikia.', 'Before calling, divide the price by the pot after your call: that is the percentage you need.'], drill: 'sansai' },
  catch: { name: ['Per dažnai atsakai į paskutinį statymą', 'You call the last bet too often'], tip: ['Riveryje dideli statymai dažniausiai reiškia stiprią ranką, ypač iš atsargių varžovų.', 'On the river, large bets usually mean a strong hand, especially from careful players.'], drill: 'blefas' },
  fold: { name: ['Meti per anksti, nors kaina gera', 'You fold too early even though the price is good'], tip: ['Jei reikia 20 %, o turi 30 %, atsakyti verta, net jei dažniau pralaimėsi.', 'If you need 20% and have 30%, calling is right even though you lose more often than not.'], drill: 'sansai' },
  bluff: { name: ['Blefuoji per brangiai', 'Your bluffs are too expensive'], tip: ['Mažesnis blefas turi pavykti rečiau, kad atsipirktų.', 'A smaller bluff needs to work less often.'], drill: 'tesinys' },
  value: { name: ['Nestatai su stipria ranka', 'You check strong hands'], tip: ['Silpnesnės rankos dažnai sumokėtų.', 'Weaker hands would often pay.'], drill: 'tesinys' },
};
export function Week() {
  const list = week.value.filter((x) => x.at > Date.now() - WEEK), all = list.flatMap((x) => x.m), dec = list.reduce((s, x) => s + x.d, 0), by = Object.entries(all.reduce((m, [c, l]) => { (m[c] ??= { n: 0, l: 0 }).n++; m[c].l += l; return m; }, {} as Record<string, { n: number; l: number }>)).sort((a, b) => b[1].n + b[1].l - a[1].n - a[1].l).slice(0, 3);
  const weak = DRILLS.map((d) => ({ d, s: scoreOf(d.id) })).filter((x) => x.s.n >= 3).sort((a, b) => a.s.ok / a.s.n - b.s.ok / b.s.n), name = (t: DrillType) => T(DRILLS.find((x) => x.id === t)!.name);
  return (
    <div class="stack weak">
      <p class="prose">{list.length ? L(`Per 7 dienas: ${num(list.length)} ${plural(list.length, 'ranka', 'rankos', 'rankų')}, ${num(dec)} ${plural(dec, 'sprendimas', 'sprendimai', 'sprendimų')}, ${num(all.length)} ${plural(all.length, 'pastaba', 'pastabos', 'pastabų')}.`, `Last 7 days: hands ${num(list.length)}, decisions ${num(dec)}, notes ${num(all.length)}.`) : L('Sužaisk kelias rankas prie stalo arba išspręsk bent tris vienos rūšies situacijas treniruoklyje, ir čia atsiras tavo silpniausios vietos.', 'Play a few hands or solve at least three situations of one kind in the trainer, and your weakest spots will appear here.')}</p>
      {by.length > 0 && <ol class="leaks">{by.map(([c, x]) => { const k = LEAKS[c as Leak]; return <li key={c}><h3>{T(k.name)}</h3><p>{x.n} {L(plural(x.n, 'kartą', 'kartus', 'kartų'), x.n === 1 ? 'time' : 'times')}{x.l >= 0.1 && L(`, kainavo apie ${num(x.l, 1)} didžiojo blindo`, `, cost about ${num(x.l, 1)} big blinds`)}. {T(k.tip)}</p><button type="button" class="btn slim" onClick={() => openTrainer(k.drill)}>{L('Treniruotis: ', 'Practise: ')}{name(k.drill).toLowerCase()}</button></li>; })}</ol>}
      {list.length > 0 && !by.length && <p>{L('Didelių klaidų šią savaitę nerasta.', 'No large mistakes found this week.')}</p>}
      {weak.length > 0 && <><h3>{L('Treniruoklyje', 'In the trainer')}</h3><ul class="weakbars">{weak.map(({ d, s }) => <li key={d.id}><button type="button" onClick={() => openTrainer(d.id)}><span>{T(d.name)}</span><i style={`--w:${((100 * s.ok) / s.n).toFixed(0)}%`} /><b>{s.ok}/{s.n}</b></button></li>)}</ul></>}
      {list.length > 0 && list.length < 30 && <p class="soft small">{L('Rankų dar nedaug, todėl sąrašas gali greitai keistis.', 'There are few hands so far, so this list can change quickly.')}</p>}
    </div>
  );
}
