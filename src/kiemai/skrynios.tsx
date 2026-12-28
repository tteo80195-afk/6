import '@fontsource-variable/grenze-gotisch/wght.css';
import { L, T, crs, pct } from '../app/i18n';
import { mount } from '../app/shell';
import { CHESTS, TOTAL, type Chest } from '../core/games/chests';
import { ChestArt } from '../skrynios/art';
import { Open } from '../skrynios/OpenView';
import { Battle } from '../skrynios/BattleView';
import '../skrynios/skrynios.css';
import '../ui/gulscias.css';

const more = (c: Chest) => c.items.filter((i) => i.value > c.price).reduce((s, i) => s + i.weight, 0) / TOTAL;
function Shelf() {
  return (
    <>
      <div class="sh-head"><h1>{L('Dvylika skrynių', 'Twelve chests')}</h1><p>{L('Kiekvienos turinys ir šansai matomi prieš atidarant. Visos vidutiniškai grąžina 96 %, skiriasi tik kaina ir svyravimai.', 'Contents and chances are shown before you open anything. All of them return 96% on average; only price and swings differ.')}</p>
        <a class="btn main" href="#/dvikova">{L('Skrynių dvikova', 'Chest battle')}</a></div>
      <ul class="shelf">{CHESTS.map((c) => <li key={c.id}><a href={'#/' + c.id}><ChestArt g={c.g} p={c.p} body={c.body} /><strong>{T(c.name)}</strong><span class="price">{crs(c.price)}</span><small>{T(c.kind)}</small><small>{L(`${pct(more(c), 1)} grąžina daugiau, nei kainuoja`, `${pct(more(c), 1)} return more than they cost`)}</small></a></li>)}</ul>
    </>
  );
}
function Skrynios({ sub }: { sub: string[] }) {
  if (sub[0] === 'dvikova') return <><nav class="crumb"><a class="linkbtn" href="#/">{L('Visos skrynios', 'All chests')}</a></nav><Battle /></>;
  const c = CHESTS.find((x) => x.id === sub[0]);
  return c ? <Open key={c.id} c={c} /> : <Shelf />;
}
mount('skrynios', Skrynios);
