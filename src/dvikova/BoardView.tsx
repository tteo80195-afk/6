import { L, num, pct, signed } from '../app/i18n';
import { BotTag, Sign, nameOf } from './parts';
import { board } from './state';
import { profile } from '../app/bank';

export function BoardView() {
  const list = Object.entries(board.value).map(([k, r]) => ({ who: +k, ...r })).sort((a, b) => b.net - a.net || b.w - a.w);
  return (
    <section class="panel stack">
      <h2>{L('Lentelė', 'Leaderboard')}</h2>
      <p class="soft prose">{L('Čia tik šiame įrenginyje sužaistos dvikovos: tavo ir botų. Rikiuojama pagal rezultatą. Visi žaidimai yra sėkmė, todėl vieta lentelėje nieko nesako apie gebėjimus.', 'Only duels played on this device: yours and the bots’. Sorted by result. Every game is pure luck, so your place in the table says nothing about skill.')}</p>
      {list.length ? <div class="scroll"><table class="board"><thead><tr><th>{L('Vieta', 'Rank')}</th><th>{L('Dalyvis', 'Player')}</th><th class="r">{L('Dvikovos', 'Duels')}</th><th class="r">{L('Laimėta', 'Won')}</th><th class="r">{L('Turnyrai', 'Cups')}</th><th class="r">{L('Rezultatas', 'Result')}</th></tr></thead>
        <tbody>{list.map((r, i) => <tr key={r.who} class={r.who < 0 ? 'me' : ''}><td><b>{i + 1}</b></td><td><span class="nm"><Sign i={r.who} small /> {r.who < 0 ? profile.value.name : nameOf(r.who)} <BotTag i={r.who} /></span></td><td class="r">{num(r.n)}</td><td class="r">{r.n ? pct(r.w / r.n, 0) : '–'}</td><td class="r">{num(r.cups)}</td><td class="r">{signed(r.net)}</td></tr>)}</tbody></table></div>
        : <p>{L('Dar nieko nesužaista. Pradėk nuo monetos.', 'Nothing played yet. Start with the coin.')} <a href="#/moneta">{L('Žaisti', 'Play')}</a></p>}
    </section>
  );
}
