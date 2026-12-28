import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { L, T } from '../core/i18n';
import type { Text } from '../core/game';
import { PavHead, useScrollActive } from '../ui/bits';
import { Crash } from '../quick/CrashView';
import '../quick/quick.css';

const LIST: { id: string; name: Text; kind: Text; load: () => Promise<ComponentType> }[] = [
  { id: 'crash', name: ['Aitvaras', 'Kite'], kind: ['crash', 'crash'], load: async () => Crash },
  { id: 'dice', name: ['Matuoklė', 'Tidemark'], kind: ['dice', 'dice'], load: async () => (await import('../quick/DiceView')).Dice },
  { id: 'mines', name: ['Farvateris', 'Fairway'], kind: ['minos', 'mines'], load: async () => (await import('../quick/MinesView')).Mines },
  { id: 'plinko', name: ['Kritulys', 'Raindrop'], kind: ['plinko', 'plinko'], load: async () => (await import('../quick/PlinkoView')).Plinko },
  { id: 'limbo', name: ['Gelmė', 'Fathom'], kind: ['limbo', 'limbo'], load: async () => (await import('../quick/LimboView')).Limbo },
  { id: 'hilo', name: ['Potvynis', 'Ebb and Flow'], kind: ['hi-lo', 'hi-lo'], load: async () => (await import('../quick/HiLoView')).HiLo },
  { id: 'keno', name: ['Keno', 'Keno'], kind: ['10 iš 40', '10 of 40'], load: async () => (await import('../quick/KenoView')).Keno },
  { id: 'wheel', name: ['Šturvalas', 'Helm'], kind: ['ratas', 'wheel'], load: async () => (await import('../quick/WheelView')).Wheel },
];

export default function Quick({ sub }: { sub: string[] }) {
  const g = LIST.find((x) => x.id === sub[0]) ?? LIST[0];
  const [view, setView] = useState<{ id: string; C: ComponentType }>({ id: 'crash', C: Crash });
  useEffect(() => { let on = true; void g.load().then((C) => on && setView({ id: g.id, C })); return () => { on = false; }; }, [g.id]);
  useScrollActive(g.id);
  return (
    <div data-pav="1">
      <PavHead title={['Greitieji žaidimai', 'Quick games']}>{L('Aštuoni trumpi žaidimai, visų grąža apie 99,5 %.', 'Eight short games, all returning about 99.5%.')}</PavHead>
      <nav class="games" aria-label={L('Greitieji žaidimai', 'Quick games')}>
        {LIST.map((x) => <a key={x.id} href={`#/quick/${x.id}`} aria-current={x.id === g.id ? 'page' : undefined}>{T(x.name)}<small>{T(x.kind)}</small></a>)}
      </nav>
      {view.id === g.id ? <view.C key={g.id} /> : <div style="min-height:560px" aria-busy="true" />}
    </div>
  );
}
