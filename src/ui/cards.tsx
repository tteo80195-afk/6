/** Korta c: rangas = c % 13 (0 – tūzas … 12 – karalius), rūšis = c / 13 (♠♥♦♣). */
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT = [
  'M12 2C8 7 3 10 3 14.500a4.500 4.500 0 0 0 7.800 3C10.600 19.500 9.800 21 8.500 22h7c-1.300-1-2.100-2.500-2.300-4.500a4.500 4.500 0 0 0 7.800-3C21 10 16 7 12 2z',
  'M12 21.500C6 16.500 2.500 13 2.500 8.500A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.500C21.500 13 18 16.500 12 21.500z',
  'M12 1.500 20 12l-8 10.500L4 12z',
  'M12 2a4.700 4.700 0 0 0-4 7.200A4.700 4.700 0 1 0 10.900 17c-.2 2-1 3.900-2.400 5h7c-1.400-1.100-2.200-3-2.400-5A4.700 4.700 0 1 0 16 9.200 4.700 4.700 0 0 0 12 2z',
];
const SNAME = [['pikų', 'spades'], ['širdžių', 'hearts'], ['būgnų', 'diamonds'], ['kryžių', 'clubs']];
export const cardName = (c: number, lt: boolean) => RANKS[c % 13] + ' ' + SNAME[Math.floor(c / 13)][lt ? 0 : 1];

export function Card({ c, w = 74, dim, up, style }: { c: number | null; w?: number; dim?: boolean; up?: boolean; style?: string }) {
  if (c === null) return <div class="card back" style={`--cw:${w}px;${style ?? ''}`} aria-label="?" role="img" />;
  const s = Math.floor(c / 13);
  return (
    <div class={`card s${s}${dim ? ' dim' : ''}${up ? ' up' : ''}`} style={`--cw:${w}px;${style ?? ''}`} role="img" aria-label={cardName(c, document.documentElement.lang === 'lt')}>
      <b>{RANKS[c % 13]}</b>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SUIT[s]} fill="currentColor" /></svg>
    </div>
  );
}
