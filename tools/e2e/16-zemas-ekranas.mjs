import { ROUTES } from './12-prieinamumas.mjs';
/** Pagrindinis mygtukas matomas iškart, be slinkimo, ir niekas jo nedengia; žaidimo laukas nelenda po statymo juosta. */
const look = () => { const out = [], R = (e) => e.getBoundingClientRect(), e = [...document.querySelectorAll('main .btn.main')].find((x) => R(x).width); if (!e) return ['nėra pagrindinio mygtuko']; const r = R(e);
  for (const y of [r.top + 3, r.bottom - 3]) for (const x of [r.left + 8, r.right - 8]) if (!e.contains(document.elementFromPoint(x, y))) { out.push(`mygtukas uždengtas (${Math.round(r.top)}–${Math.round(r.bottom)})`); break; }
  if (e.scrollWidth > e.clientWidth + 1) out.push('mygtuko tekstas netelpa'); for (const i of document.querySelectorAll('.dock .inp input')) if (R(i).width && (i.scrollWidth > i.clientWidth + 1 || R(i).width < 52)) out.push(`statymo suma netelpa (${Math.round(R(i).width)} px)`); const dock = e.closest('.dock'), f = document.querySelector('.reelbox, .ring, .race, .cup-start'); if (dock && f && R(f).bottom > R(dock).top + 1 && !f.classList.contains('g-minos')) out.push(`laukas po juosta: ${Math.round(R(f).bottom)} > ${Math.round(R(dock).top)}`);
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('horizontalus perteklius'); return out; };
const slant = () => { const t = document.querySelector('.cup-text'), h = t?.querySelector('h2'); if (!h) return 'nėra antraštės'; const r = document.createRange(), b = t.getBoundingClientRect(); r.selectNodeContents(t); const cut = Math.min(110, Math.max(44, innerWidth * 0.08)); for (const q of r.getClientRects()) { const y = (q.bottom - b.top) / b.height; if (q.right > b.right - cut * y + 1) return `tekstas už įstrižainės: ${Math.round(q.right)} > ${Math.round(b.right - cut * y)}`; } return h.scrollWidth > h.clientWidth + 1 ? 'antraštė netelpa' : ''; };
const LIST = Object.entries(ROUTES).filter(([y]) => !['index', 'lyga', 'laboratorija'].includes(y)).flatMap(([y, s]) => s.filter((x) => !(y === 'dvikova' && x === 'lentele') && !(y === 'mokykla' && x)).map((x) => [y, x]));
export default (it) => {
  for (const [w, h] of [[390, 664], [360, 640]]) for (const half of [0, 1]) it(`žemas ekranas ${w}×${h} (${half + 1}/2): mygtukas matomas visuose žaidimuose`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: w, height: h }); const bad = []; for (const [y, s] of LIST.filter((_, i) => i % 2 === half)) { await go(`${y}${s ? '/' + s : ''}`); await p.waitForTimeout(300); for (const x of await p.evaluate(look)) bad.push(`${y}/${s}: ${x}`); } ok(!bad.length, bad.join('; '));
  });
  it('turnyro antraštė neišlenda už įstrižainės 320–1440 px, LT ir EN', async ({ p, go, ok }) => {
    const bad = []; for (const en of [0, 1]) { await go('dvikova/turnyras'); await p.evaluate((en) => { localStorage['sk:lang'] = en ? '"en"' : '"lt"'; }, en); await p.reload(); for (const w of [320, 360, 390, 430, 700, 900, 1440]) for (const h of [664, 860]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(120); const x = await p.evaluate(slant); if (x) bad.push(`${en ? 'EN' : 'LT'} ${w}×${h}: ${x}`); } } ok(!bad.length, bad.join('; '));
  });
};
