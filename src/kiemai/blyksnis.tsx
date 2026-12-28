import type { ComponentType } from 'preact';
import { L, T } from '../app/i18n';
import type { Text } from '../core/game';
import { useScrollActive } from '../ui/bits';
import { mount } from '../app/shell';
import { Crash } from '../quick/CrashView';
import { Dice } from '../quick/DiceView';
import { Mines } from '../quick/MinesView';
import { Plinko } from '../quick/PlinkoView';
import { Limbo } from '../quick/LimboView';
import { HiLo } from '../quick/HiLoView';
import { Keno } from '../quick/KenoView';
import { Wheel } from '../quick/WheelView';
import '../quick/quick.css';
import '../ui/gulscias.css';

const LIST: { id: string; name: Text; kind: Text; C: ComponentType }[] = [
  { id: 'crash', name: ['Aitvaras', 'Kite'], kind: ['crash', 'crash'], C: Crash },
  { id: 'dice', name: ['Matuoklė', 'Gauge'], kind: ['dice', 'dice'], C: Dice },
  { id: 'mines', name: ['Kiemo minos', 'Yard Mines'], kind: ['mines', 'mines'], C: Mines },
  { id: 'plinko', name: ['Kritulys', 'Raindrop'], kind: ['plinko', 'plinko'], C: Plinko },
  { id: 'limbo', name: ['Šulinys', 'Well'], kind: ['limbo', 'limbo'], C: Limbo },
  { id: 'hilo', name: ['Aukštyn žemyn', 'Up and Down'], kind: ['hi-lo', 'hi-lo'], C: HiLo },
  { id: 'keno', name: ['Keno', 'Keno'], kind: ['10 iš 40', '10 of 40'], C: Keno },
  { id: 'wheel', name: ['Vėjarodis', 'Weathervane'], kind: ['ratas', 'wheel'], C: Wheel },
];

function Blyksnis({ sub }: { sub: string[] }) {
  const g = LIST.find((x) => x.id === sub[0]) ?? LIST[0];
  useScrollActive(g.id);
  return (
    <>
      <nav class="games" aria-label={L('Greitieji žaidimai', 'Quick games')}>
        {LIST.map((x) => <a key={x.id} href={`#/${x.id}`} aria-current={x.id === g.id ? 'page' : undefined}>{T(x.name)}<small>{T(x.kind)}</small></a>)}
      </nav>
      <g.C key={g.id} />
    </>
  );
}
mount('blyksnis', Blyksnis);
