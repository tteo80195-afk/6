import '@fontsource-variable/bodoni-moda/wght.css';
import type { ComponentType } from 'preact';
import { L, T } from '../app/i18n';
import type { Text } from '../core/game';
import { useScrollActive } from '../ui/bits';
import { mount } from '../app/shell';
import { Blackjack } from '../aksomas/BlackjackView';
import { Roulette } from '../aksomas/RouletteView';
import { Baccarat } from '../aksomas/BaccaratView';
import { BjTrainer } from '../aksomas/BjTrainer';
import '../aksomas/aksomas.css';
import '../ui/gulscias.css';

const LIST: { id: string; name: Text; C: ComponentType }[] = [
  { id: 'blackjack', name: ['Blackjack', 'Blackjack'], C: Blackjack },
  { id: 'rulete', name: ['Ruletė', 'Roulette'], C: Roulette },
  { id: 'bakara', name: ['Bakara', 'Baccarat'], C: Baccarat },
  { id: 'treniruoklis', name: ['Treniruoklis', 'Trainer'], C: BjTrainer },
];
function Aksomas({ sub }: { sub: string[] }) {
  const g = LIST.find((x) => x.id === sub[0]) ?? LIST[0];
  useScrollActive(g.id);
  return (
    <>
      <nav class="games velvetnav" aria-label={L('Stalo žaidimai', 'Table games')}>
        {LIST.map((x) => <a key={x.id} href={`#/${x.id}`} aria-current={x.id === g.id ? 'page' : undefined}>{T(x.name)}</a>)}
      </nav>
      <g.C key={g.id} />
    </>
  );
}
mount('aksomas', Aksomas);
