import { useRef, useState } from 'preact/hooks';
import { L, cr, num, signed } from '../app/i18n';
import { begin, resolve, settings } from '../app/bank';
import { payout as pay } from '../core/units';
import { sfx } from '../app/audio';
import { Canvas, clamp, reduced, type Frame } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, RtpStrip, Seg, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { RISKS, ROWS, binom, plinko, plinkoTable, riskText, type Risk } from '../core/games/plinko';
import { T } from '../app/i18n';

interface Ball { path: number[]; rows: number; t: number; hit: number; end: () => void; done: boolean }
const show = (m: number) => (m >= 1000 ? num(m / 1000, 1) + 'k' : num(m, m >= 100 ? 0 : m >= 10 ? 1 : 2, 0));

export function Plinko() {
  const [auto, setAuto] = useState(false);
  const [rows, setRows] = useState(12);
  const [many, setMany] = useState(1);
  const [risk, setRisk] = useState<Risk>('medium');
  const [flying, setFlying] = useState(0);
  const [last, setLast] = useState<{ m: number; net: number } | null>(null);
  const balls = useRef<Ball[]>([]);
  const glow = useRef<number[]>([]);
  const wake = useRef<(() => void) | null>(null);
  const tab = plinkoTable(rows, risk), prob = binom(rows);

  /** Vienas paspaudimas – iki 50 lašų; kiekvienas lašas turi savo numerį ir savo statymą. */
  const drop = (): Promise<number> | null => {
    if (balls.current.length + many > 50 || !begin(bet.value * many)) return null;
    sfx.drop();
    const one = bet.value, drops = Array.from({ length: many }, () => resolve(plinko, { rows, risk }, one, 12000));
    return Promise.all(drops.map((r, i) => fall(r, i))).then((x) => x.reduce((a, b) => a + b, 0));
  };
  const fall = (r: ReturnType<typeof resolve<{ rows: number; risk: Risk }, { path: number[]; bin: number }>>, i: number) => {
    return new Promise<number>((res) => {
      const end = () => {
        r.finish(); setLast({ m: r.mult, net: r.net }); glow.current[r.o.bin] = 1;
        if (r.net > 0) sfx.win(r.mult); else sfx.drop(0.6);
        setFlying(balls.current.filter((b) => !b.done).length); res(r.net);
      };
      if (settings.value.fast || reduced()) { end(); wake.current?.(); return; }
      balls.current.push({ path: r.o.path, rows, t: -i * 0.9, hit: -1, end, done: false });
      setFlying((x) => x + 1); wake.current?.();
    });
  };
  const a = useAuto(async () => { const p = drop(); if (!p) return null; return await p; });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : void drop()) });

  const draw = ({ c, w, h, dt }: Frame) => {
    const top = 62, bottom = h - 66, W = Math.min(w - 20, (bottom - top) * 1.35), dx = W / (rows + 1), dy = (bottom - top) / (rows + 0.6), cx = w / 2;
    const px = (r: number, i: number) => cx + (i - r / 2) * dx, py = (r: number) => top + r * dy;
    // Kaiščiai: i-toje eilėje i + 1
    c.fillStyle = '#fff';
    const pr = Math.max(2, Math.min(5, dx * 0.09));
    for (let r = 0; r < rows; r++) for (let i = 0; i <= r; i++) { c.beginPath(); c.arc(px(r, i), py(r) + dy * 0.6, pr, 0, 7); c.fill(); }
    // Indai
    const m = tab, mx = Math.log(Math.max(...m)), mn = Math.log(Math.min(...m));
    for (let i = 0; i <= rows; i++) {
      const g = (glow.current[i] = Math.max(0, (glow.current[i] ?? 0) - dt * 2)), k = (Math.log(m[i]) - mn) / (mx - mn || 1);
      const x = px(rows, i) - dx / 2 + 1.5, y = bottom + 10 + g * 7;
      c.fillStyle = g > 0 ? '#fff' : m[i] < 1 ? '#0f2a30' : k > 0.75 ? '#e8a11d' : k > 0.45 ? '#f0b64a' : '#f7d9a0';
      c.beginPath(); c.roundRect(x, y, dx - 3, 34, 5); c.fill();
      c.fillStyle = g > 0 || m[i] >= 1 ? '#0f2a30' : '#fff';
      const fs = Math.min(17, dx * 0.42); c.font = `700 ${fs}px "Big Shoulders Variable"`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(show(m[i]), x + dx / 2 - 1.5, y + 18);
    }
    // Lašai: šuolis tarp eilių – parabolė, kryptis – iš sėklos gautas bitas
    let any = false;
    for (const b of balls.current) {
      if (b.done) continue;
      b.t += dt * (9 + b.rows * 0.25);
      if (b.t < 0) { any = true; continue; }
      const r = Math.floor(b.t), f = b.t - r;
      if (r >= b.rows + 1) { b.done = true; b.end(); continue; }
      any = true;
      let col = 0; for (let k = 0; k < Math.min(r, b.rows); k++) col += b.path[k];
      if (r !== b.hit) { b.hit = r; if (r > 0) sfx.tick(col); }
      let x: number, y: number;
      if (r === 0) { x = cx; y = py(0) - 30 + (dy * 0.6 + 30 - pr * 2) * f * f; }
      else {
        const from = px(r - 1, col - b.path[r - 1]), to = px(r, col), y0 = py(r - 1) + dy * 0.6 - pr * 2, y1 = r === b.rows ? bottom + 8 : py(r) + dy * 0.6 - pr * 2;
        x = from + (to - from) * f; y = y0 + (y1 - y0) * f * f - Math.sin(f * Math.PI) * dy * 0.22;
      }
      const s = clamp(dx * 0.2, 5, 11);
      c.fillStyle = '#0f2a30'; c.beginPath(); c.arc(x, y, s, 0, Math.PI); c.quadraticCurveTo(x - s, y - s * 0.7, x, y - s * 1.9); c.quadraticCurveTo(x + s, y - s * 0.7, x + s, y); c.fill();
    }
    balls.current = balls.current.filter((b) => !b.done);
    return any || glow.current.some((g) => g > 0);
  };
  const lock = flying > 0 || a.on;
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={a.on} />
          <div class="first">{auto
            ? <MainBtn onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
            : <MainBtn onClick={() => void drop()}>{L('Lašinti', 'Drop')}</MainBtn>}</div>
          <BetInput label={L('Vieno lašo statymas', 'Bet per drop')} disabled={a.on} />
          <div class="field"><span class="lab">{L('Rizika', 'Risk')}</span><Seg value={risk} disabled={lock} onChange={setRisk} options={RISKS.map((r) => [r, T(riskText[r])] as const)} /></div>
          <div class="field"><span class="lab">{L('Eilių', 'Rows')}</span><Seg value={rows} disabled={lock} onChange={setRows} options={ROWS.map((r) => [r, r] as const)} /></div>
          <div class="field"><span class="lab">{L('Lašų iš karto', 'Drops at once')} <em>{L('iš viso ', 'total ')}{cr(bet.value * many)}</em></span><Seg value={many} disabled={a.on} onChange={setMany} options={[1, 5, 10, 30, 50].map((r) => [r, r] as const)} /></div>
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage">
          <Canvas draw={draw} wake={wake} label={L('Lašai krenta tarp kaiščių į indus', 'Drops fall between pegs into cups')} />
          <LastResults game="plinko" />
          <p class="sr" aria-live="polite">{last && `×${last.m} ${signed(last.net)}`}</p>
        </div>
      </div>
      <RtpStrip def={plinko} p={{ rows, risk }} cfg={`${rows}_${risk}`} />
      <GameInfo def={plinko} extra={[{ label: L('Tikimybės', 'Odds'), body: () => (
        <div class="scroll"><table><thead><tr><th>{L('Indas', 'Cup')}</th><th class="r">{L('Daugiklis', 'Multiplier')}</th><th class="r">{L('Tikimybė', 'Chance')}</th><th class="r">{L('Išmoka', 'Pays')}</th></tr></thead>
          <tbody>{tab.slice(0, Math.ceil((rows + 1) / 2)).map((m, i) => { const two = i !== rows / 2; return <tr><td>{two ? `${i + 1}, ${rows + 1 - i}` : i + 1}</td><td class="r">×{m}</td><td class="r">{(prob[i] * (two ? 200 : 100)).toPrecision(4)} %</td><td class="r">{cr(pay(bet.value, m))}</td></tr>; })}</tbody></table></div>) }]}
        how={<><p>{L('Kiekvienoje eilėje lašas su lygia 50 % tikimybe krypsta į kairę arba dešinę. Į kraštinius indus lašas patenka rečiausiai, todėl jie moka daugiausia.', 'At every row the drop goes left or right, 50% each. It reaches the outermost cups least often, so they pay the most.')}</p>
          <p>{L('Kelias nulemtas prieš lašui krintant, animacija jį tik parodo. Vienu metu gali kristi iki 50 lašų, kiekvienas su savo numeriu.', 'The path is fixed before the drop falls; the animation only shows it. Up to 50 drops can fall at once, each with its own number.')}</p></>} />
    </>
  );
}
