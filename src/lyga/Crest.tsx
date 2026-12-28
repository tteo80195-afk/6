import { Glyph } from '../bugnai/art';
import type { Team } from './teams';
/** Klubo ženklas: skydas su spalva ir mūsų simboliu. */
export const Crest = ({ t, size }: { t: Team; size?: number }) => <span class="crest" style={`--c:${t.col}${size ? ';width:' + size + 'px' : ''}`}><Glyph slot={t.sign[0]} s={t.sign[1]} /></span>;
