import { lying, useLayout } from '../ui/kryptis';
import { knock, pocket, roll, type Drone } from '../app/moments';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, cr, crs, num, pct, signed } from '../app/i18n';
import { history, play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { GameInfo, MainBtn, RtpStrip, useKeys } from '../ui/bits';
import { Canvas, clamp, reduced, sleep, type Frame } from '../ui/canvas';
import { SPOTS, WHEEL_ORDER, color, isRed, roulette } from '../core/games/roulette';
import { BetBook, BookBtns, Chip, ChipPicker, sumBets, type Bets } from './chips';
import { cover, rouletteNet, type Settled } from './overview';

const book = new BetBook();
const GAP = 5000, TAU = Math.PI * 2, STEP = TAU / 37;
const COL = { z: '#1f7a4d', r: '#c22f35', j: '#17090c' };

/* ---------- Ratas ---------- */
const spin = { from: 0, to: 0, ball: 0, turns: 0, t0: -1, dur: 4.2, landed: null as number | null, hit: 0, sound: null as Drone | null };
/** Rutuliukas palieka ratlankį ir atsitrenkia šiais ėjimo momentais; tarp smūgių šokteli vis žemiau. */
const DROP = 0.66, HITS = [0.745, 0.83, 0.895, 0.94, 0.972, 1], HOP = [0, 0.085, 0.06, 0.036, 0.018, 0.007];
/** Kampas, kuriame rate stovi skaičius (nuo rato nulio). */
const at = (n: number) => WHEEL_ORDER.indexOf(n) * STEP;
const angleNow = (t: number) => { const k = clamp((t - spin.t0) / (spin.dur + 0.6)), e = 1 - (1 - k) ** 2; return spin.from + (spin.to - spin.from) * e; };
/** Nejudančios rato dalys nupiešiamos kartą; kas kadrą tik pasukamas paveikslėlis (37 užrašai kas kadrą lėtam telefonui per daug). */
let art: { key: string; bowl: HTMLCanvasElement; rotor: HTMLCanvasElement } | null = null;
function layers(R: number, dpr: number) {
  const key = `${R} ${dpr} ${document.fonts.status}`; if (art?.key === key) return art;
  const make = (draw: (c: CanvasRenderingContext2D) => void) => { const e = document.createElement('canvas'), n = Math.ceil((2 * R + 4) * dpr); e.width = e.height = n; const c = e.getContext('2d')!; c.translate(n / 2, n / 2); c.scale(dpr, dpr); draw(c); return e; };
  return (art = { key, bowl: make((c) => bowl(c, R)), rotor: make((c) => rotor(c, R)) });
}
function bowl(c: CanvasRenderingContext2D, R: number) {
  let g = c.createRadialGradient(0, -R * 0.3, R * 0.2, 0, 0, R);
  g.addColorStop(0, '#7a4426'); g.addColorStop(0.78, '#5a2d17'); g.addColorStop(1, '#34170b');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  c.strokeStyle = '#f0d3b0'; c.lineWidth = Math.max(1.5, R * 0.012); c.beginPath(); c.arc(0, 0, R - 2, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * TAU) / 8 + 0.2); c.fillStyle = '#f0d3b0'; c.beginPath(); c.moveTo(0, -R * 0.945); c.lineTo(R * 0.018, -R * 0.9); c.lineTo(0, -R * 0.855); c.lineTo(-R * 0.018, -R * 0.9); c.fill(); c.restore(); }
}
function rotor(c: CanvasRenderingContext2D, R: number) {
  let g: CanvasGradient;
  const r1 = R * 0.8, r2 = R * 0.66, r3 = R * 0.52;
  WHEEL_ORDER.forEach((n, i) => {
    const a = i * STEP - Math.PI / 2;
    c.fillStyle = COL[color(n)]; c.beginPath(); c.arc(0, 0, r1, a - STEP / 2, a + STEP / 2); c.arc(0, 0, r3, a + STEP / 2, a - STEP / 2, true); c.fill();
    c.strokeStyle = 'rgba(240,211,176,0.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.cos(a + STEP / 2) * r3, Math.sin(a + STEP / 2) * r3); c.lineTo(Math.cos(a + STEP / 2) * r1, Math.sin(a + STEP / 2) * r1); c.stroke();
    c.save(); c.rotate(i * STEP); c.fillStyle = '#fff'; c.font = `700 ${Math.max(10, R * 0.078)}px "Hanken Grotesk Variable"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('' + n, 0, -R * 0.735); c.restore();
  });
  c.lineWidth = Math.max(1.5, R * 0.01); c.strokeStyle = '#f0d3b0'; for (const r of [r1, r2, r3]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.arc(0, 0, r2, 0, TAU); c.arc(0, 0, r3, 0, TAU, true); c.fill();
  g = c.createRadialGradient(0, 0, 0, 0, 0, r3); g.addColorStop(0, '#8d5130'); g.addColorStop(1, '#4b2412');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r3, 0, TAU); c.fill();
  c.strokeStyle = '#f0d3b0'; c.lineCap = 'round'; c.lineWidth = R * 0.035;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos((i * TAU) / 4) * R * 0.27, Math.sin((i * TAU) / 4) * R * 0.27); c.stroke(); c.fillStyle = '#f0d3b0'; c.beginPath(); c.arc(Math.cos((i * TAU) / 4) * R * 0.28, Math.sin((i * TAU) / 4) * R * 0.28, R * 0.034, 0, TAU); c.fill(); }
  c.fillStyle = '#fff0dc'; c.beginPath(); c.arc(0, 0, R * 0.085, 0, TAU); c.fill();
}
function drawWheel({ c, w, h, t }: Frame) {
  const R = Math.min(w, h) / 2 - 6, moving = spin.t0 >= 0 && t < spin.t0 + spin.dur + 0.6, rot = spin.t0 < 0 ? spin.to : angleNow(t);
  c.translate(w / 2, h / 2);
  const k0 = Math.hypot(c.getTransform().a, c.getTransform().b) || 1, pic = layers(R, k0), n = pic.bowl.width / k0;
  c.drawImage(pic.bowl, -n / 2, -n / 2, n, n); c.save(); c.rotate(rot); c.drawImage(pic.rotor, -n / 2, -n / 2, n, n); c.restore();
  // Rutuliukas: sukasi priešinga kryptimi, nusileidžia ir lieka savo laukelyje
  if (spin.landed !== null) {
    const k = spin.t0 < 0 ? 1 : clamp((t - spin.t0) / spin.dur), home = rot + at(spin.landed), slow = 1 - (1 - k) ** 2.2;
    const a = home - Math.PI / 2 - spin.turns * TAU * (1 - slow), j = HITS.findIndex((x) => k < x), a0 = j > 0 ? HITS[j - 1] : DROP, hp = j < 0 ? 0 : clamp((k - a0) / (HITS[j] - a0)), hop = j > 0 ? 4 * hp * (1 - hp) * HOP[j] * R : 0;
    const base = k < DROP ? 0.88 : j === 0 ? 0.88 - 0.17 * hp * hp : j < 0 ? 0.59 : 0.71 - 0.12 * clamp((k - HITS[0]) / (HITS[2] - HITS[0])), r = R * base + hop;
    if (spin.t0 >= 0) { // garsas seka tą patį kadrą: ritimasis lėtėja kartu su rutuliuku, smūgis – kai jis paliečia ratą
      if (k < DROP) { spin.sound ??= roll(); spin.sound?.set((1 - k) ** 1.2); } else if (spin.sound) { spin.sound.stop(); spin.sound = null; }
      while (spin.hit < HITS.length && k >= HITS[spin.hit]) { if (spin.hit === HITS.length - 1) pocket(); else knock(1 - spin.hit / 5); spin.hit++; }
    }
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(Math.cos(a) * r + 2, Math.sin(a) * r + 3, R * 0.036, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.036, 0, TAU); c.fill();
  }
  return moving;
}

/* ---------- Stalas ---------- */
/** u – išilgai (0…12, prieš tai nulis), v – skersai (0 ties 1, 3 ties 3). Kraštuose – statymai tarp skaičių. */
function spotAt(u: number, v: number): string | null {
  const E = 0.2;
  if (v < -0.28 || v > 3 || u < -1.2 || u > 12) return null;
  if (u < -E) return 'n0';
  const c = Math.min(11, Math.floor(u)), r = Math.min(2, Math.max(0, Math.floor(v))), du = u - Math.round(u), dv = v - Math.round(v), nu = Math.abs(du) < E ? Math.round(u) : -1, nv = Math.abs(dv) < E || v < 0 ? Math.max(0, Math.round(v)) : -1;
  const n = c * 3 + r + 1;
  if (nu === 0) return nv === 0 ? 'q0' : nv === 1 ? 't012' : nv === 2 ? 't023' : 's0-' + (r + 1);
  const line = nu > 0 && nu < 12;
  if (nv === 0) return line ? 'x' + ((nu - 1) * 3 + 1) : 't' + (c * 3 + 1);
  if (nv === 1 || nv === 2) return line ? 'q' + ((nu - 1) * 3 + nv) : `s${c * 3 + nv}-${c * 3 + nv + 1}`;
  if (line) return `s${(nu - 1) * 3 + r + 1}-${nu * 3 + r + 1}`;
  return 'n' + n;
}
/** Vieta, kur ant stalo guli statymo žetonas. */
function posOf(id: string): [number, number] {
  if (id === 'n0') return [-0.6, 1.5]; if (id === 'q0') return [0, 0]; if (id === 't012') return [0, 1]; if (id === 't023') return [0, 2];
  const nums = SPOTS[id].nums, c = (n: number) => Math.floor((n - 1) / 3) + 0.5, r = (n: number) => ((n - 1) % 3) + 0.5;
  if (id.startsWith('s0-')) return [0, r(nums[1])];
  const u = nums.reduce((s, n) => s + c(n), 0) / nums.length;
  return [u, id[0] === 't' || id[0] === 'x' ? 0 : nums.reduce((s, n) => s + r(n), 0) / nums.length];
}

function Board({ up, disabled, won, paid }: { up: boolean; disabled: boolean; won: number | null; paid: Settled | null }) {
  const [hov, setHov] = useState<string | null>(null), [tapped, setTapped] = useState<string | null>(null), info = hov ?? (paid ? null : tapped);
  const low = up && matchMedia('(max-height: 760px)').matches, S = 56, R = low ? 31 : 46, Z = up ? (low ? 23 : 48) : 58, bets = book.bets.value;
  // Gulsčias: x = u, y = 3 − v. Stačias (telefonui): x = v, y = u.
  const X = (u: number, v: number) => (up ? 64 + v * S : Z + u * S), Y = (u: number, v: number) => (up ? Z + u * R : (3 - v) * S), H = up ? R : S;
  const W = up ? 64 + 3 * S + 2 : Z + 12 * S + 50, HH = up ? Z + 12 * R + R + 2 : 3 * S + 96;
  const inv = (e: { clientX: number; clientY: number; currentTarget: Element }) => { const b = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * (W + 2) - 1, y = ((e.clientY - b.top) / b.height) * (HH + 2) - 1; return up ? spotAt((y - Z) / R, (x - 64) / S) : spotAt((x - Z) / S, 3 - y / S); };
  const lit = hov ? new Set(SPOTS[hov].nums) : null;
  const mouse = (e: PointerEvent) => e.pointerType !== 'touch'; // palietus lauką jis neturi likti nušvitęs
  const put = (id: string | null) => { if (id && !disabled) { book.put(id); setTapped(id); } };
  const cell = (id: string, x: number, y: number, w: number, h: number, label: string, fill: string, extra = '') => {
    // Žetonas gula laukelio gale, o užrašas pasislenka, kad liktų perskaitomas
    const long = w > 90, tall = !long && h > w * 1.5, k = tall && h < 70 ? 22 : long || tall ? 28 : 22, on = bets[id] ? k : 0, cx = x + (long ? w - on : w) / 2, cy = y + (tall ? h - on : h) / 2;
    return (
    <g key={id} class={'spot ' + extra} onPointerEnter={(e) => mouse(e) && setHov(id)} onPointerLeave={() => setHov(null)} onClick={() => put(id)}><rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} fill={fill} rx="2" /><text x={cx} y={cy} transform={up && w < 40 ? `rotate(90 ${cx} ${cy})` : undefined} style={on && k < 28 && tall ? 'font-size:13px' : undefined}>{label}</text>{bets[id] ? <foreignObject x={long ? x + w - k - 4 : tall ? x + w / 2 - k / 2 : x + w - k + 2} y={tall ? y + h - k - 3 : long ? y + h / 2 - k / 2 : y + h - k + 2} width={k} height={k}><Chip units={bets[id]} size={k} net={paid?.[id]} /></foreignObject> : null}</g>
    );
  };
  const O = '#4a0d1b', out: preact.ComponentChildren[] = [];
  const doz = [['d1', '1–12'], ['d2', '13–24'], ['d3', '25–36']], six = [['low', '1–18'], ['even', L('lyg.', 'even')], ['red', L('raud.', 'red')], ['black', L('juoda', 'black')], ['odd', L('nelyg.', 'odd')], ['high', '19–36']];
  const fillOf = (id: string) => (id === 'red' ? COL.r : id === 'black' ? COL.j : O);
  if (low) six.unshift(six.splice(2, 1)[0], six.splice(2, 1)[0]); // žemame ekrane raudona ir juoda – pačiame viršuje, kad matytųsi be slinkimo
  if (up) { doz.forEach(([id, l], i) => out.push(cell(id, 32, Z + i * 4 * R, 32, 4 * R, l, O))); six.forEach(([id, l], i) => out.push(cell(id, 0, Z + i * 2 * R, 32, 2 * R, l, fillOf(id)))); [1, 2, 3].forEach((k) => out.push(cell('c' + k, X(0, k - 1), Z + 12 * R, S, R, '2 : 1', O))); }
  else { doz.forEach(([id, l], i) => out.push(cell(id, Z + i * 4 * S, 3 * S + 4, 4 * S, 44, l, O))); six.forEach(([id, l], i) => out.push(cell(id, Z + i * 2 * S, 3 * S + 48, 2 * S, 44, l, fillOf(id)))); [1, 2, 3].forEach((k) => out.push(cell('c' + k, Z + 12 * S, (3 - k) * S, 50, S, '2 : 1', O))); }
  const inside = Object.keys(bets).filter((k) => bets[k] && !/^(d\d|c\d|low|high|even|odd|red|black)$/.test(k));
  return (
    <div class={'rboard' + (up ? ' up' : '')}>
      <svg viewBox={`-1 -1 ${W + 2} ${HH + 2}`} aria-label={L('Ruletės stalas', 'Roulette table')}>
        <g onPointerMove={(e) => mouse(e) && setHov(inv({ clientX: e.clientX, clientY: e.clientY, currentTarget: e.currentTarget.ownerSVGElement! }))} onPointerLeave={() => setHov(null)} onClick={(e) => put(inv({ clientX: e.clientX, clientY: e.clientY, currentTarget: e.currentTarget.ownerSVGElement! }))} class="spot">
          <rect class="hit" x={up ? 50 : 0} y={0} width={up ? 3 * S + 14 : Z + 12 * S} height={up ? Z + 12 * R : 3 * S + 4} />
          <path d={up ? `M${64 + 1.5} ${Z - 1.5}V${Z - 4}Q${64 + 1.5} 1 ${64 + Z - 6} 1H${64 + 3 * S - Z + 6}Q${64 + 3 * S - 1.5} 1 ${64 + 3 * S - 1.5} ${Z - 4}V${Z - 1.5}Z` : `M${Z - 1.5} 1.500V${3 * S - 1.5}H26Q1 ${3 * S - 1.5} 1 ${3 * S - 26}V26Q1 1.500 26 1.500Z`} fill={COL.z} class={(lit?.has(0) ? 'lit' : '') + (won === 0 ? ' won' : '')} />
          <text x={up ? 64 + 1.5 * S : Z / 2} y={up ? Z / 2 : 1.5 * S}>0</text>
          {Array.from({ length: 36 }, (_, i) => { const n = i + 1, c = Math.floor(i / 3), r = i % 3, x = X(c, r), y = up ? Y(c, r) : Y(c, r + 1); return <g key={n}><rect x={x + 1.5} y={y + 1.5} width={S - 3} height={H - 3} rx="2" fill={isRed(n) ? COL.r : COL.j} class={(lit?.has(n) ? 'lit' : '') + (won === n ? ' won' : '')} /><text x={x + S / 2} y={y + H / 2} class={won === n ? 'won' : ''}>{n}</text></g>; })}
        </g>
        {out}
        <g style="pointer-events:none">{inside.map((id) => { const [u, v] = posOf(id); return <foreignObject key={id} x={X(u, v) - 14} y={Y(u, v) - 14} width="28" height="28"><Chip units={bets[id]} size={28} net={paid?.[id]} /></foreignObject>; })}</g>
      </svg>
      {paid && !info ? <PaidList paid={paid} /> : <p class="hov" aria-hidden="true">{info ? <><b>{T(SPOTS[info].name)}</b> {L('moka', 'pays')} {36 / SPOTS[info].nums.length - 1} : 1, {L('tikimybė', 'chance')} {num((SPOTS[info].nums.length / 37) * 100, 1)} %</> : L('Spausk skaičių, liniją tarp skaičių arba kampą.', 'Tap a number, a line between numbers or a corner.')}</p>}
    </div>
  );
}

/** Po sukimo: kiekvienas statymas atskirai, pirma laimėję. */
function PaidList({ paid }: { paid: Settled }) {
  return <ul class="paidlist">{Object.entries(paid).sort((a, b) => b[1] - a[1]).map(([id, v]) => <li key={id} class={v > 0 ? 'win' : ''}>{T(SPOTS[id].name)} <b>{signed(v)}</b></li>)}</ul>;
}
/** Prieš sukimą: ką šie žetonai dengia ir kiek daugiausia laimima bei prarandama. */
function Overview({ bets }: { bets: Bets }) {
  const c = cover(bets); if (!c) return <span>{L('Vienas nulis, 37 laukeliai', 'Single zero, 37 pockets')}</span>;
  return <dl class="cover"><dt>{L('Dengia', 'Covers')}</dt><dd>{c.hit} {L('iš', 'of')} 37</dd><dt>{L('Geriausiai', 'Best')}</dt><dd>{signed(c.best)}</dd><dt>{L('Blogiausiai', 'Worst')}</dt><dd>{signed(c.worst)}</dd>{c.gain < c.hit && <dd class="note">{c.gain ? L(`Pliusas tik po ${c.gain} iš 37`, `A profit on only ${c.gain} of 37`) : L('Pliuso neduoda nė vienas skaičius', 'No number gives a profit')}</dd>}</dl>;
}

export function Roulette() {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ n: number; net: number; bets: Bets; paid: Settled } | null>(null);
  const [pick, setPick] = useState('n17');
  const wake = useRef<(() => void) | null>(null);
  useEffect(() => () => { spin.sound?.stop(); spin.sound = null; }, []);
  const bets = book.bets.value, total = sumBets(bets), up = useLayout(() => innerWidth < 600 && !lying()), fresh = res && res.bets === bets; // pakeitus žetonus vėl rodoma apžvalga
  const go = async () => {
    const b = Object.fromEntries(Object.entries(book.bets.value).filter((x) => x[1] > 0)), all = sumBets(b);
    if (busy || !all) return;
    const r = play(roulette, { bets: b }, all, GAP); if (!r) return;
    if (up) document.querySelector('.rl')?.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    setBusy(true); setRes(null); book.last.value = b; sfx.bet();
    const quick = settings.value.fast || reduced(), t = performance.now() / 1000;
    Object.assign(spin, { landed: r.o.number, from: spin.to % TAU, to: (spin.to % TAU) + TAU * (quick ? 0.4 : 1.1), turns: quick ? 2 : 7, dur: quick ? 1 : 4, hit: 0, t0: reduced() ? -1 : t });
    wake.current?.();
    if (!reduced()) { await sleep(spin.dur * 1000 + 160); }
    r.finish(); setRes({ n: r.o.number, net: r.net, bets: book.bets.value, paid: rouletteNet(b, r.o.number) }); setBusy(false);
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
  };
  useKeys({ space: () => void go(), z: () => { if (!busy) book.undo(); } });
  const nums = history.value.filter((r) => r.game === 'rulete').slice(0, up ? 7 : 12).map((r) => +(/\d+$/.exec(r.text[1])?.[0] ?? 0));
  const name = (n: number) => (n === 0 ? L('nulis', 'zero') : isRed(n) ? L('raudona', 'red') : L('juoda', 'black'));
  return (
    <>
      <div class={'stage velvet rl' + (busy ? ' busy' : '')}>
        <div class="rl-wheel">
          <Canvas draw={drawWheel} wake={wake} label={L('Ruletės ratas', 'Roulette wheel')} />
        </div>
        <div class="rl-res" aria-live="polite">
          {res && fresh ? <><b class={'big ' + color(res.n)}>{res.n}</b><span>{name(res.n)}<strong>{res.net === 0 ? L('statymai grąžinti', 'bets returned') : signed(res.net)}</strong></span></> : busy ? <span>{L('Ratas sukasi', 'The wheel is spinning')}</span> : <Overview bets={bets} />}
          <div class="nums">{nums.map((n, i) => <i key={i} class={color(n)}>{n}</i>)}</div>
        </div>
        <Board up={up} disabled={busy} won={fresh ? res.n : null} paid={fresh ? res.paid : null} />
      </div>
      <div class="panel dock">
        <ChipPicker disabled={busy} />
        <BookBtns book={book} disabled={busy} />
        <div class="total"><span class="soft small">{L('Ant stalo', 'On the table')}</span><b>{cr(total)}</b></div>
        <MainBtn disabled={busy || !total} onClick={() => void go()}>{L('Sukti', 'Spin')}{total > 0 && <span class="only-m">&nbsp;{crs(total)}</span>}</MainBtn>
      </div>
      <RtpStrip def={roulette} p={{ bets }} />
      <GameInfo def={roulette} extra={[{ label: L('Visi statymai', 'All bets'), body: () => (
        <div class="stack"><div class="scroll"><table><thead><tr><th>{L('Statymas', 'Bet')}</th><th class="r">{L('Moka', 'Pays')}</th><th class="r">{L('Tikimybė', 'Chance')}</th><th class="r">RTP</th></tr></thead><tbody>
          {([[1, L('vienas skaičius', 'one number')], [2, L('du gretimi skaičiai', 'two neighbours')], [3, L('trys iš eilės, 0-1-2, 0-2-3', 'three in a row, 0-1-2, 0-2-3')], [4, L('keturi aplink kampą, 0–3', 'four around a corner, 0–3')], [6, L('šeši (dvi eilės)', 'six (two rows)')], [12, L('tuzinas arba stulpelis', 'dozen or column')], [18, L('raudona, juoda, lyginis, nelyginis, 1–18, 19–36', 'red, black, even, odd, 1–18, 19–36')]] as [number, string][]).map(([k, l]) => <tr key={k}><td>{l}</td><td class="r">{36 / k - 1} : 1</td><td class="r">{pct(k / 37, 2)}</td><td class="r">{pct(36 / 37, 3)}</td></tr>)}
        </tbody></table></div>
        <div class="row"><select aria-label={L('Statymo vieta', 'Where to bet')} value={pick} onChange={(e) => setPick(e.currentTarget.value)}>{Object.values(SPOTS).map((s) => <option key={s.id} value={s.id}>{T(s.name)}</option>)}</select><button class="btn" disabled={busy} onClick={() => book.put(pick)}>{L('Padėti žetoną', 'Place chip')}</button></div>
        <p class="soft small">{L('Sąrašas patogus klaviatūrai ir ekrano skaitytuvui.', 'The list is handy for keyboards and screen readers.')}</p></div>) }]} how={<>
        <p>{L('Pasirink žetono vertę, dėk žetonus ant stalo ir suk. Žetonas ant linijos dengia abu gretimus skaičius, ant kampo – keturis, ant išorinio krašto – visą eilę arba dvi.', 'Pick a chip value, place chips on the table and spin. A chip on a line covers both neighbours, on a corner four numbers, on the outer edge a whole row or two.')}</p>
        <p>{L('Visi statymai vidutiniškai grąžina tiek pat: 36 iš 37 pastatytų. Statymų sistemos ir ankstesni skaičiai to nepakeičia – kiekvienas sukimas nepriklausomas.', 'Every bet returns the same on average: 36 of every 37 staked. Betting systems and earlier numbers do not change that, because every spin is independent.')}</p>
        <p class="soft small">{L('Klavišai: tarpas sukti, Z atšaukti. Tarp sukimų bent 5 sekundės.', 'Keys: Space spins, Z undoes. At least 5 seconds between spins.')}</p></>} />
    </>
  );
}
