import { lid } from '../app/moments';
import { reduced } from '../ui/canvas';
import { Intro } from '../ui/first';
import { useState } from 'preact/hooks';
import { L, T, cr, crs, num, pct, plural, signed } from '../app/i18n';
import { begin, history, resolve, settings, type Played } from '../app/bank';
import { sfx } from '../app/audio';
import { MainBtn, RecTable, RtpStrip, Seg, SimTable, Tabs, useKeys } from '../ui/bits';
import { TOTAL, skrynia, type Chest } from '../core/games/chests';
import { Art, ChestArt, Turis } from './art';
import { Reel, type Spin } from './Reel';

export const chance = (w: number) => { const x = (100 * w) / TOTAL; return pct(x / 100, x < 0.01 ? 4 : x < 1 ? 2 : 1); };
const kiek = (n: number) => { const r = Math.round(n); return n < 10 && r !== n ? num(n, 1) + ' atidarymo' : num(r) + ' ' + plural(r, 'atidarymą', 'atidarymus', 'atidarymų'); };
/** Lentelė, matoma prieš atidarant: šansas iš milijono, vertė ir indėlis į vidurkį. */
export function Odds({ c }: { c: Chest }) {
  const [sel, setSel] = useState(-1), over = c.items.filter((i) => i.value > c.price).reduce((s, i) => s + i.weight, 0);
  // Pačios naršyklės istorija: kiek kartų šis radinys pasitaikė ir kiek priklausė pagal šansus
  const mine = history.value.filter((r) => r.game === 'skrynia' && (r.p as { chest?: string } | undefined)?.chest === c.id);
  return (
    <div class="odds">
      <h2>{L('Kas viduje', 'What is inside')}</h2>
      <div class="ribbon" aria-hidden="true">{[...c.items].reverse().map((i) => <i key={i.name[0]} class={'t' + i.tier + (i.value > c.price ? ' up' : '')} style={{ flexGrow: i.weight }} />)}</div>
      <p class="split"><span><b>{pct(over / TOTAL, 1)}</b> {L('verta daugiau nei', 'worth more than')} {crs(c.price)}</span><span><b>{pct(1 - over / TOTAL, 1)}</b> {L('tiek pat arba mažiau', 'the same or less')}</span></p>
      <ul>{c.items.map((i, k) => ({ i, k })).reverse().flatMap(({ i, k }) => [
        <li key={i.name[0]} class={'t' + i.tier + (sel === k ? ' sel' : '')}><Art g={i.g} p={i.p} /><button class="nm" aria-expanded={sel === k} onClick={() => setSel(sel === k ? -1 : k)}>{T(i.name)}</button><b>{crs(i.value)}</b>
          <span class="ch">{chance(i.weight)}<small>{num(i.weight)} {L('iš', 'in')} {num(TOTAL)}</small></span></li>,
        sel === k && <li key="more" class={'more t' + i.tier}><Art g={i.g} p={i.p} /><div>
          <p><b>{L(`Vidutiniškai kartą per ${kiek(TOTAL / i.weight)}.`, `Once in about ${num(TOTAL / i.weight, TOTAL / i.weight < 10 ? 1 : 0)} openings on average.`)}</b> {L('Retas radinys gali nepasirodyti ir gerokai ilgiau: ankstesni atidarymai šanso nekeičia.', 'It can take far longer: earlier openings do not change the chance.')}</p>
          {TOTAL / i.weight >= 10 && <p>{L(`Tiek atidarymų kainuotų ${crs(Math.round(TOTAL / i.weight) * c.price)}, o visi jų radiniai kartu vidutiniškai grąžintų ${crs(Math.round(0.96 * Math.round(TOTAL / i.weight) * c.price))}.`, `That many openings would cost ${crs(Math.round(TOTAL / i.weight) * c.price)} and return ${crs(Math.round(0.96 * Math.round(TOTAL / i.weight) * c.price))} on average, all finds together.`)}</p>}
          <p>{mine.length ? L(`Tavo istorijoje: ${num(mine.filter((r) => r.payout === i.value).length)} iš ${num(mine.length)} ${plural(mine.length, 'atidarymo', 'atidarymų', 'atidarymų')}, pagal šansus priklausė ${num((mine.length * i.weight) / TOTAL, 1)}.`, `Your history: ${num(mine.filter((r) => r.payout === i.value).length)} in ${num(mine.length)} ${mine.length === 1 ? 'opening' : 'openings'}; the odds predict ${num((mine.length * i.weight) / TOTAL, 1)}.`) : L('Šios skrynios dar neatidarei.', 'You have not opened this chest yet.')}</p></div></li>])}</ul>
      <p>{L(`Atidaręs šią skrynią vidutiniškai atgauni ${cr(0.96 * c.price)} iš ${crs(c.price)}. Daugiau, nei sumokėjai, grąžina ${pct(over / TOTAL, 1)} atidarymų.`, `On average this chest returns ${cr(0.96 * c.price)} of ${crs(c.price)}. ${pct(over / TOTAL, 1)} of openings return more than you paid.`)}</p>
    </div>
  );
}
let ids = 1;
export function Open({ c }: { c: Chest }) {
  const [many, setMany] = useState(1), [spins, setSpins] = useState<Spin[]>([]), [got, setGot] = useState<Played<{ item: number }>[] | null>(null), [busy, setBusy] = useState(false), [stopped, setStopped] = useState<number[]>([]);
  const total = c.price * many;
  const go = () => {
    if (busy || !begin(total, 2500)) return;
    const rs = Array.from({ length: many }, () => resolve(skrynia, { chest: c.id }, c.price, 9000)); let left = many;
    setBusy(true); setGot(null); setStopped([]); if (settings.value.fast || reduced()) sfx.snap(); else lid(); setSpins(rs.map((r, k) => ({ id: ids++, item: r.o.item, ms: 3600 + k * 450, wait: 340 })));
    ends.current = (k) => { setStopped((s) => [...s, k]); if (--left) return; rs.forEach((r) => r.finish()); const net = rs.reduce((s, r) => s + r.net, 0); setGot(rs); setBusy(false); if (net > 0) sfx.win(1 + net / total); else sfx.lose(); };
  };
  const [ends] = useState<{ current: (k: number) => void }>({ current: () => {} });
  useKeys({ space: go });
  const back = got ? got.reduce((s, r) => s + r.payout, 0) : 0, net = back - total, list = history.value.filter((r) => r.game === 'skrynia');
  return (
    <>
      <Turis />
      <div class="opening">
        <div class="o-left">
          <a class="linkbtn" href="#/">{L('Visos skrynios', 'All chests')}</a>
          <h1>{T(c.name)}</h1>
          <p class="soft">{T(c.kind)}</p>
          <ChestArt g={c.g} p={c.p} body={c.body} open={busy || !!got} />
        </div>
        <div class={'o-reels n' + many}>
          {Array.from({ length: many }, (_, k) => <Reel key={k} c={c} spin={spins[k] ?? null} quiet={k > 0} plate={many > 1} lit={!!spins[k] && stopped.includes(k)} done={() => ends.current(k)} />)}
          <div class="o-say" aria-live="polite">{got ? <><strong class={got.length > 1 ? 'sr' : ''}>{got.map((r) => T(c.items[r.o.item].name)).join(', ')}</strong><span>{got.length > 1 ? L('Iš viso verta', 'Worth in total') : L('Verta', 'Worth')} {cr(back)} <em class={net > 0 ? 'good' : ''}>{signed(net)}</em></span>{got.length === 1 && <small>{L('Šansas buvo ', 'The chance was ')}{chance(c.items[got[0].o.item].weight)}</small>}</> : <span class="soft">{busy ? '\u00a0' : L('Radinys iškart virsta žaidimo kreditais.', 'Whatever you find turns into play credits at once.')}</span>}</div>
        </div>
      </div>
      <div class="panel dock">
        <div class="field"><span class="lab">{L('Kiek iš karto', 'How many at once')}</span><Seg value={many} disabled={busy} onChange={(v) => { setMany(v); setSpins([]); setGot(null); setStopped([]); }} options={[[1, '1'], [2, '2'], [3, '3']]} /></div>
        <MainBtn disabled={busy} onClick={go}>{L('Atidaryti už', 'Open for')} {crs(total)}</MainBtn>
      </div>
      <Odds c={c} />
      <RtpStrip def={skrynia} p={{ chest: c.id }} cfg={c.id} />
      <Tabs tabs={[
        { label: L('Kaip veikia', 'How it works'), body: () => <div class="prose"><Intro />
          <p>{L('Radinį nulemia vienas skaičius iš tavo sėklos: jis padauginamas iš 1 000 000 ir pagal svorius parenkamas radinys. Baigtis žinoma prieš pajudant juostai.', 'One number from your seed decides the find: it is multiplied by 1,000,000 and matched to the weights. The result is fixed before the strip moves.')}</p>
          <p>{L('Juostoje aplink radinį matomi daiktai yra piešinys. Jie traukiami pagal tas pačias tikimybes kaip ir tikras radinys, todėl retas daiktas šalia nepasirodo dažniau, nei priklauso.', 'The items around the find are decoration. They are drawn with the same chances as the real find, so a rare item does not show up next to it more often than it should.')}</p>
          <p>{L('Daiktų kaupti, parduoti ar mainyti negalima. Tarp atidarymų yra bent 2,5 sekundės.', 'Items cannot be collected, sold or traded. There are at least 2.5 seconds between openings.')}</p></div> },
        { label: L('RTP ir simuliacija', 'RTP and simulation'), body: () => <SimTable def={skrynia} /> },
        { label: L('Istorija', 'History'), body: () => <RecTable list={list.slice(0, 25)} /> },
      ]} />
    </>
  );
}
