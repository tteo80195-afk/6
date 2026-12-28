import '@fontsource/shrikhand/400.css';
import { L, T } from '../app/i18n';
import { mount } from '../app/shell';
import { useScrollActive } from '../ui/bits';
import { SLOTS } from '../core/games/slots';
import { Glyph } from '../bugnai/art';
import { SlotView } from '../bugnai/SlotView';
import { SKINS } from '../bugnai/scenes';
import '../bugnai/bugnai.css';
import '../ui/gulscias.css';

/** Kuris simbolis atstovauja automatui juostoje. */
const SIGN: Record<string, number> = { gintaras: 6, svente: 6, kalve: 3, turgus: 6, koriai: 7, observatorija: 8 };
function Bugnai({ sub }: { sub: string[] }) {
  const s = SLOTS.find((x) => x.id === sub[0]) ?? SLOTS[0]; useScrollActive(s.id);
  return (
    <>
      <nav class="games reelnav" aria-label={L('Automatai', 'Slot machines')}>{SLOTS.map((x) => <a key={x.id} href={`#/${x.id}`} aria-current={x.id === s.id ? 'page' : undefined} style={`--sframe:${SKINS[x.id].frame};--ssky:${SKINS[x.id].sky};--sink:${SKINS[x.id].ink}`}><Glyph slot={x.id} s={SIGN[x.id]} size={34} /><span>{T(x.name)}</span></a>)}</nav>
      <SlotView key={s.id} slot={s} />
    </>
  );
}
mount('bugnai', Bugnai);
