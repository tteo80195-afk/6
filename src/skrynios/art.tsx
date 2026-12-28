/** Savos iliustracijos: kiekvienas radinys – kelios plokščios formos 48×48 lauke. Spalvos: 0 pagrindinė, 1 tamsi, 2 šviesi, 3 akcentas. */
const o = (x: number, y: number, r: number, s = r) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0z`;
type G = [string, number][];
export const GLYPH: Record<string, G> = {
  gintaras: [['M24 4C35 14 40 21 40 29a16 15 0 0 1-32 0C8 21 13 14 24 4z', 0], ['M24 10c7 7 10 12 10 18a10 10 0 0 1-10 11z', 2], ['M21 27l6-3 3 3-3 3zM22 24l-4-4M22 30l-4 4M27 23l1-5M27 31l2 4', 1], [o(16, 30, 2.5), 2]],
  kriaukle: [['M24 8C12 8 5 18 5 27l13 13h12l13-13C43 18 36 8 24 8z', 0], ['M24 8l-3 32h-3L9 14zM24 8l3 32h3l9-26z', 2], ['M17 40h14v4H17z', 1]],
  raktas: [[o(24, 13, 10), 0], [o(24, 13, 5), 1], ['M21 22h6v22h-6z', 0], ['M27 33h8v4h-3v3h-5zM27 26h5v4h-5z', 0], ['M21 22h2v22h-2z', 2], [o(24, 13, 2), 3]],
  laikrodis: [['M20 3h8v5h-8z', 1], [o(24, 27, 18), 0], [o(24, 27, 13.5), 2], ['M23 17h2.500v10l7 5-1.500 2-8-6z', 1], [o(24, 27, 2), 3], ['M23 14.500h2v2.500h-2zM23 37h2v2.500h-2zM11.500 26H14v2h-2.500zM34 26h2.500v2H34z', 1]],
  paukstis: [['M6 26c0-9 8-15 17-15 4-5 13-5 15 2l6 3-6 3c0 12-9 19-19 19-5 0-9-1-13-4l7-2c-5-1-7-3-7-6z', 0], ['M14 24c6-4 14-3 17 2-4 6-12 8-17 5z', 2], [o(33, 14.5, 2), 1], ['M20 38h3v7h-3zM27 37h3v8h-3z', 1], ['M38 14l7 2-7 3z', 3], [o(22, 27, 2.2), 1]],
  kompasas: [[o(24, 24, 20), 0], [o(24, 24, 15.5), 2], ['M24 11l4.500 13h-9z', 3], ['M24 37l-4.500-13h9z', 1], [o(24, 24, 2.2), 0]],
  zibintas: [['M17 9h14l3 6H14z', 0], ['M20 3h8v3h3v3H17V6h3z', 1], ['M15 15h18v20H15z', 2], ['M24 18c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10z', 3], ['M14 35h20l2 8H12zM15 15h2v20h-2zM31 15h2v20h-2z', 0]],
  ziuronas: [['M4 30l27-15 7 12L11 42z', 0], ['M30 13l10-6 6 13-10 6z', 1], ['M4 30l4-2 7 12-4 2-7-6z', 1], ['M13 27l14-8 1.500 3-14 8z', 2], ['M40 7l3-1 5 12-2 2z', 3]],
  dezute: [['M5 20h38v22H5z', 0], ['M5 20 12 8h31l0 12z', 1], ['M14 11h25v7H11z', 2], [o(24, 31, 6), 3], [o(24, 31, 2), 1], ['M5 38h38v4H5z', 1]],
  sage: [[o(24, 24, 18, 14), 0], [o(24, 24, 12, 9), 3], ['M17 21c3-4 8-5 11-3-5 1-8 3-9 7z', 2], [o(24, 7.5, 3), 1], [o(24, 40.5, 3), 1], [o(5, 24, 3), 1], [o(43, 24, 3), 1]],
  ziedas: [['M24 16a15 15 0 1 0 .1 0zm0 6a9.500 9.500 0 1 1-.1 0z', 0], ['M15 5h18l5 7-14 11L10 12z', 3], ['M15 5h18l5 7H10z', 2], ['M19 12h10l-5 11z', 2]],
  karuna: [['M5 13l10 9 9-15 9 15 10-9-4 25H9z', 0], ['M9 34h30v7H9z', 1], [o(24, 28, 3.5), 3], [o(14, 29, 2.3), 2], [o(34, 29, 2.3), 2], [o(24, 6, 3), 3], [o(5, 12, 2.6), 3], [o(43, 12, 2.6), 3]],
  arkliukas: [['M10 36c-3-9 0-15 7-17l3-10 5-4 1 4 9 5-2 5-6 0-1 3c7 2 9 7 8 14h-6l-2-6H18l-2 6z', 0], ['M4 37c12 8 28 8 40 0l-2 5c-11 6-25 6-36 0z', 1], ['M18 19h9v5h-9z', 3], [o(28, 12, 1.4), 1]],
  saga: [[o(24, 24, 18), 0], [o(24, 24, 13), 2], [o(24, 24, 11), 0], [o(20, 20, 2.4), 1], [o(28, 20, 2.4), 1], [o(20, 28, 2.4), 1], [o(28, 28, 2.4), 1]],
  rite: [['M10 5h28v6H10zM10 37h28v6H10z', 1], ['M14 11h20v26H14z', 0], ['M14 15h20v2H14zM14 21h20v2H14zM14 27h20v2H14zM14 33h20v2H14z', 2], ['M34 30c7 1 9 5 7 11l-2-1c1-5 0-7-5-8z', 3]],
  varpas: [['M21 4h6v5h-6z', 1], ['M24 8c9 0 12 7 12 15 0 6 2 9 6 12v2H6v-2c4-3 6-6 6-12 0-8 3-15 12-15z', 0], [o(24, 40, 4), 1], ['M17 14c-2 4-1 11-3 17h-3c4-6 1-12 6-17z', 2], ['M12 29h24v3H11z', 3]],
  kauke: [['M4 13c12-5 28-5 40 0 1 14-7 22-14 22-3 0-4-3-6-3s-3 3-6 3C11 35 3 27 4 13z', 0], [o(15, 22, 5, 3.6), 1], [o(33, 22, 5, 3.6), 1], ['M22 13l2-9 2 9-2 5z', 3], ['M7 16c4-2 8-3 12-3l-1 2c-4 0-7 1-10 3zM41 16c-4-2-8-3-12-3l1 2c4 0 7 1 10 3z', 2]],
  plunksna: [['M42 5C24 6 10 17 10 34l4 0C31 34 42 23 42 5z', 0], ['M42 5C31 15 20 26 6 44l3 1c9-13 20-26 33-40z', 1], ['M38 8c-7 2-15 7-20 14l0-1c5-7 12-11 20-13zM39 16c-5 4-10 9-18 12l1-2c7-3 12-6 17-10z', 2], [o(35, 12, 3), 3]],
  gile: [['M12 20h24c0 12-5 20-12 25-7-5-12-13-12-25z', 0], ['M9 20c0-8 7-12 15-12s15 4 15 12z', 1], ['M22 3h4v6h-4z', 1], ['M17 23h4c0 6 1 11 3 16-4-4-7-9-7-16z', 2], ['M13 15h22v1.500H13z', 3]],
  grybas: [['M5 24C5 12 13 5 24 5s19 7 19 19z', 0], ['M18 24h12c0 7 1 12 4 18H14c3-6 4-11 4-18z', 2], [o(16, 16, 3.4), 2], [o(28, 12, 3), 2], [o(35, 19, 2.6), 2], ['M5 24h38l-3 3H8z', 1], ['M20 33h8v2h-8z', 3]],
  zemelapis: [['M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5z', 0], ['M17 5l14 5v33l-14-5z', 2], ['M9 30c5-9 9 2 14-8 3-5 8 2 13-7l2 1c-5 11-10 4-13 9-5 10-10-1-14 6z', 1], ['M33 11l2 2 2-2 1.500 1.500-2 2 2 2L37 18l-2-2-2 2-1.500-1.500 2-2-2-2z', 3]],
  smelis: [['M9 4h30v5H9zM9 39h30v5H9z', 1], ['M13 9h22c0 8-7 11-7 15s7 7 7 15H13c0-8 7-11 7-15s-7-7-7-15z', 2], ['M17 16h14c-2 3-5 5-6 8v7c3 2 6 4 7 8H16c1-4 4-6 7-8v-7c-1-3-4-5-6-8z', 0], ['M23.500 24h1v9h-1z', 3]],
  zirgas: [['M14 42c0-9 9-11 9-18l-8 3-5-4 9-15 4-4 1 5c9 2 13 10 12 20 0 6 0 9 2 13z', 0], ['M10 40h30v5H10z', 1], [o(21, 14, 1.8), 1], ['M27 10c6 4 8 12 7 24h-3c1-11-1-18-6-23z', 2]],
  medalionas: [['M24 2C12 3 8 9 9 16l3 0c0-6 4-10 12-11 8 1 12 5 12 11l3 0c1-7-3-13-15-14z', 1], ['M24 44C12 35 8 30 8 24a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 6-4 11-16 20z', 0], ['M14 21c2-3 5-3 7-1-4 0-6 2-6 6z', 2], [o(24, 30, 3.6), 3]],
  zvake: [['M19 16h10v22H19z', 2], ['M19 16h4v22h-4z', 0], ['M24 2c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1-4 5-9z', 3], ['M8 38h32c-1 5-6 7-16 7S9 43 8 38z', 1], ['M36 38c7-1 8-9 1-9v3c3 0 3 3 0 3z', 1]],
  svyturys: [['M18 14h12l4 28H14z', 0], ['M17.500 20h13l.8 6H16.700zM15.700 32h16.600l.8 6H14.900z', 2], ['M17 6h14v8H17z', 3], ['M15 6 24 1l9 5zM15 13h18v2.500H15zM10 42h28v4H10z', 1]],
  butelis: [['M4 17h29l5 4h6v7h-6l-5 4H4c-3-4-3-11 0-15z', 2], ['M9 27h19l-3 4H12z', 1], ['M17 18l7 8h-7zM16 17v10l-6-1z', 0], ['M43 20h4v9h-4z', 3], ['M5 19h25v1.500H5z', 0]],
  puodelis: [['M7 13h28v18c0 6-5 10-14 10S7 37 7 31z', 0], ['M35 17h3c8 0 8 14 0 14h-3v-4h2c4 0 4-6 0-6h-2z', 0], ['M7 20h28v3H7zM7 27h28v2H7z', 2], [o(21, 13, 14, 3), 1], ['M12 8c0-3 3-3 3-6h2c0 4-3 4-3 6zM21 8c0-3 3-3 3-6h2c0 4-3 4-3 6z', 3]],
  drugys: [['M23 23C17 8 5 6 4 13c0 7 6 11 13 12-8 2-10 8-7 13 5 5 12-1 13-11zM25 23C31 8 43 6 44 13c0 7-6 11-13 12 8 2 10 8 7 13-5 5-12-1-13-11z', 0], [o(12, 16, 3), 3], [o(36, 16, 3), 3], [o(14, 33, 2.2), 2], [o(34, 33, 2.2), 2], ['M22.500 14h3v24h-3zM23 14 17 5l1-1 7 9zM25 14l6-9-1-1-7 9z', 1]],
  kristalas: [['M24 3l11 12-4 28H17L13 15z', 0], ['M24 3l4 12-4 28h-4L18 15z', 2], ['M13 15h22l-4 28h-2l3-26H13z', 1], ['M8 29l5 4 3 10H9zM40 27l-5 5-3 11h7z', 3]],
  kiausinis: [['M24 3c9 0 15 14 15 24a15 16 0 0 1-30 0C9 17 15 3 24 3z', 0], ['M9.500 22h29l.5 6H9z', 1], ['M14 33l4-4 6 5 6-5 5 4-1 4-4-4-6 5-6-5-3 4z', 2], [o(24, 25, 3), 3], [o(15, 25, 1.7), 3], [o(33, 25, 1.7), 3], ['M19 8c-4 4-5 8-6 11h3c1-4 2-7 3-11z', 2]],
  gaublys: [['M22 36h4v5h8v4H14v-4h8z', 1], [o(24, 20, 16), 0], ['M14 12c5-4 9 0 9 4s-6 3-5 8-6 0-6-4zM28 9c6 1 10 6 9 12-4 4-9 1-7-3s-4-5-2-9z', 2], ['M24 1v3a16 16 0 0 1 0 32v3a19 19 0 0 0 0-38z', 3]],
  kaukas: [[o(24, 25, 15), 0], ['M12 14 15 3l7 7zM36 14 33 3l-7 7z', 1], [o(18, 24, 4), 2], [o(30, 24, 4), 2], [o(18, 24, 1.8), 1], [o(30, 24, 1.8), 1], ['M22 29h4l-2 4z', 3], ['M10 40c9 6 19 6 28 0v4H10z', 1]],
  batukas: [['M15 4h14v17c8 2 15 4 15 13v5H8V22c4-4 7-9 7-18z', 0], ['M8 39h36v5H8z', 1], ['M15 4h14v5H15z', 2], ['M20 25l6-2 1 2-6 2zM22 30l7-2 1 2-7 2z', 3]],
  vinis: [['M10 6h28v7H10z', 1], ['M20 13h8l-3 31h-2z', 0], ['M20 13h3l0 31z', 2]],
};
export const PAL: Record<string, [string, string, string, string]> = {
  auksas: ['#e8a92c', '#8a5410', '#ffe29a', '#d8442f'], sidabras: ['#b9c6d8', '#4c5a78', '#f1f6ff', '#3f7be0'], varis: ['#c9713a', '#6b2e14', '#f3b98c', '#3aa08c'], gintaro: ['#ef9a1e', '#7a3a08', '#ffd684', '#8f2a12'],
  jura: ['#2f8fb3', '#123f5c', '#bfe8f2', '#f2b23c'], miskas: ['#4c9a56', '#1d4a2c', '#cde8b4', '#e0b13a'], medis: ['#a5713f', '#4d2c14', '#e3bd8d', '#cf4632'], rozine: ['#d95d7f', '#6e1e3c', '#ffd0da', '#f6c445'],
  violetine: ['#8c5fd0', '#3b2170', '#ddc9ff', '#f6c445'], raudona: ['#cf3f35', '#5f120f', '#ffc7b0', '#f6d060'], kaulas: ['#e9dfc8', '#7b6a4a', '#fffaf0', '#3f8f86'], anglis: ['#56627c', '#1d2436', '#a9b6d2', '#ef9a1e'], ledas: ['#76c6e8', '#22608a', '#effbff', '#d970c8'],
};
/** Tūris: ant pagrindinių formų krenta ta pati šviesa iš viršaus kairės. Perėjimas apibrėžtas vieną kartą puslapyje, žr. Turis. */
const SHAPE: Record<string, string[]> = Object.fromEntries(Object.entries(GLYPH).map(([g, x]) => [g, x.filter(([d, i]) => i === 0 && /z/i.test(d)).map(([d]) => d)]));
export const Turis = () => <svg class="turis" width="0" height="0" aria-hidden="true"><defs><linearGradient id="turis" gradientUnits="userSpaceOnUse" x1="10" y1="2" x2="38" y2="46"><stop offset="0" stop-color="#fff" stop-opacity="0.42" /><stop offset="0.42" stop-color="#fff" stop-opacity="0" /><stop offset="0.58" stop-color="#0a0626" stop-opacity="0" /><stop offset="1" stop-color="#0a0626" stop-opacity="0.42" /></linearGradient></defs></svg>;
export function Art({ g, p, size }: { g: string; p: string; size?: number }) {
  const c = PAL[p];
  return <svg class="art" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{GLYPH[g].map(([d, i], k) => (d.includes('z') || d.includes('Z') ? <path key={k} d={d} fill={c[i]} /> : <path key={k} d={d} stroke={c[i]} stroke-width="1.6" fill="none" />))}{SHAPE[g].map((d, k) => <path key={'s' + k} d={d} fill="url(#turis)" />)}</svg>;
}
/** Skrynios piešinys: savo spalvos lentos, apkaustai ir ženklas ant dangčio. */
export function ChestArt({ g, p, body, open }: { g: string; p: string; body: [string, string, string]; open?: boolean }) {
  const [a, b, m] = body, c = PAL[p];
  return (
    <svg class={'chestart' + (open ? ' open' : '')} viewBox="0 0 160 128" aria-hidden="true">
      <ellipse cx="80" cy="119" rx="70" ry="7" fill="#000" opacity="0.28" />
      <g class="inner"><path d="M22 58h116v14H22z" fill="#1a0f0a" /><path d="M30 60h100l-8 10H38z" fill={m} opacity="0.55" /></g>
      <path d="M16 62h128v52a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill={a} /><path d="M16 79h128v3H16zM16 98h128v3H16z" fill={b} /><path d="M16 62h128v6H16z" fill={b} opacity="0.6" />
      <path d="M30 62h12v56H30zM118 62h12v56h-12z" fill={m} /><path d="M33 72a3 3 0 1 0 6 0 3 3 0 1 0-6 0zM33 108a3 3 0 1 0 6 0 3 3 0 1 0-6 0zM121 72a3 3 0 1 0 6 0 3 3 0 1 0-6 0zM121 108a3 3 0 1 0 6 0 3 3 0 1 0-6 0z" fill={b} />
      <path class="glow" d="M32 62 4 4h152l-28 58z" fill="url(#sviesa)" /><defs><linearGradient id="sviesa" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.85" /><stop offset="1" stop-color="#ffe9a8" stop-opacity="0" /></linearGradient></defs>
      <g class="lid"><path d="M14 62V46C14 24 32 12 52 12h56c20 0 38 12 38 34v16z" fill={a} /><path d="M14 47h132v3H14z" fill={b} /><path d="M20 30h120l-3-4H23z" fill={b} /><path d="M30 62V19q6-4 12-6v49zM118 62V13q6 2 12 6v43z" fill={m} /><path d="M14 56h132v6H14z" fill={m} /><path d="M52 15h56v3H52z" fill="#fff" opacity="0.25" /></g>
      <path class="lock" d="M66 54h28v24q0 10-14 14-14-4-14-14z" fill={m} /><g class="lock" transform="translate(68.500 56) scale(0.48)">{GLYPH[g].map(([d, i], k) => (d.includes('z') ? <path key={k} d={d} fill={c[i]} /> : <path key={k} d={d} stroke={c[i]} stroke-width="1.6" fill="none" />))}</g>
    </svg>
  );
}
