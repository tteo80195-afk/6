import '@fontsource-variable/archivo/wdth.css';
import { L, T } from '../app/i18n';
import { mount } from '../app/shell';
import { useScrollActive } from '../ui/bits';
import type { DuelId } from '../core/games/dvikovos';
import { DUEL_NAMES } from '../core/games/dvikovos';
import { DuelView } from '../dvikova/DuelView';
import { PotView } from '../dvikova/PotView';
import { RaceView } from '../dvikova/RaceView';
import { CupView } from '../dvikova/CupView';
import { RoomScreen } from '../dvikova/RoomScreen';
import { BoardView } from '../dvikova/BoardView';
import '../dvikova/dvikova.css';
import '../ui/gulscias.css';

const DUELS = Object.keys(DUEL_NAMES) as DuelId[];
function Dvikova({ sub }: { sub: string[] }) {
  const tabs: [string, string][] = [...DUELS.map((d) => [d, T(DUEL_NAMES[d])] as [string, string]), ['katilas', L('Bendras katilas', 'Shared pot')], ['lenktynes', L('Laivelių lenktynės', 'Boat race')], ['turnyras', L('Turnyras', 'Cup')], ['kambarys', L('Kambarys', 'Room')], ['lentele', L('Lentelė', 'Leaderboard')]];
  const id = tabs.some((t) => t[0] === sub[0]) ? sub[0] : 'moneta'; useScrollActive(id);
  return (
    <>
      <nav class="games" aria-label={L('Dvikovos', 'Duels')}>{tabs.map(([k, n]) => <a key={k} href={'#/' + k} aria-current={k === id ? 'page' : undefined}>{n}</a>)}</nav>
      {id === 'katilas' ? <PotView /> : id === 'lenktynes' ? <RaceView /> : id === 'turnyras' ? <CupView /> : id === 'kambarys' ? <RoomScreen /> : id === 'lentele' ? <BoardView /> : <DuelView key={id} g={id as DuelId} />}
    </>
  );
}
mount('dvikova', Dvikova);
