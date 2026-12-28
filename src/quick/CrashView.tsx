import { useRound } from '../app/useround';
import { string, twang, type Drone } from '../app/moments';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../app/i18n';
import { active, begin, closeRound, drawStream, setActive, settings, streamOf, type SeedRef } from '../app/bank';
import { sfx } from '../app/audio';
import { Canvas, clamp, reduced, sleep, type Frame } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, NumIn, RtpStrip, bet, useAuto, useKeys } from '../ui/bits';
import { payout as pay } from '../core/units';
import { crash, crashFrom } from '../core/games/quick';

/** Skrydis: daugiklis e^(0,00006·ms), nukirstas iki dviejų skaitmenų. */
const K = 0.06;
interface Flight { ref: SeedRef; bet: number; auto: number; t0: number; half: number }

export function Crash() {
  const [auto, setAuto] = useState(false);
  const [target, setTarget] = useState(2);
  const [useTarget, setUseTarget] = useState(true);
  const [fl, setFl] = useState<Flight | null>(() => active.value.crash ?? null);
  const [end, setEnd] = useState<{ point: number; out: number; net: number } | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const big = useRef<HTMLDivElement>(null), sum = useRef<HTMLSpanElement>(null);
  const done = useRef<((net: number) => void) | null>(null);
  const live = useRef(fl); live.current = fl;
  const point = useRef(0);
  const snapAt = useRef(0);
  const trail = useRef(1), hum = useRef<Drone | null>(null);
  useEffect(() => () => hum.current?.stop(), []);
  const fresh = useRound<Flight>('crash', live, (x) => { const s = x && streamOf(x.ref); point.current = s ? crashFrom(s.next()) : 0; setFl(x); setEnd(null); if (!x) { done.current?.(0); done.current = null; } });

  if (fl && !point.current) { const s = streamOf(fl.ref); point.current = s ? crashFrom(s.next()) : 1; }
  /** Kiek kreditų grįžtų sustojus ties m (įskaitant jau sustabdytą pusę) – tas pats skaičiavimas kaip atsiskaitant. */
  const worth = (f: Flight, m: number) => { const h = f.half ? Math.floor(f.bet / 2) : 0; return (h ? pay(h, f.half) : 0) + (m ? pay(f.bet - h, m) : 0); };
  const mNow = (f: Flight) => Math.floor(100 * Math.exp((K * (Date.now() - f.t0)) / 1000)) / 100;

  const finish = (f: Flight, out: number) => {
    if (live.current !== f) return;
    live.current = null;
    const p = point.current, payout = worth(f, out);
    trail.current = out || p;
    snapAt.current = performance.now();
    const seen = p.toFixed(2);
    const mine = closeRound('crash', { bet: f.bet, payout, seed: f.ref, p: { target: out || f.auto || 1.01, out, ...(f.half ? { half: f.half } : {}) }, text: out
      ? [`sustota ×${out.toFixed(2)}${f.half ? `, pusė ×${f.half.toFixed(2)}` : ''}; siūlas trūko ×${seen}`, `stopped ×${out.toFixed(2)}${f.half ? `, half ×${f.half.toFixed(2)}` : ''}; snapped at ×${seen}`]
      : [`siūlas trūko ×${seen}${f.half ? `, pusė sustabdyta ×${f.half.toFixed(2)}` : ''}`, `snapped at ×${seen}${f.half ? `, half stopped ×${f.half.toFixed(2)}` : ''}`] });
    const net = payout - f.bet;
    if (!mine) { setFl(null); done.current?.(0); done.current = null; return; }
    if (net > 0) sfx.win(payout / f.bet); else twang();
    setFl(null); setEnd({ point: p, out, net });
    done.current?.(net); done.current = null;
  };

  const step = () => {
    if (document.hidden) return; // baigtis jau nulemta: užbaigiama grįžus, kad du skirtukai nekeistų piniginės vienu metu
    const f = live.current; if (!f) return;
    const m = mNow(f), p = point.current;
    if (f.auto && f.auto <= p && m >= f.auto) finish(f, f.auto);
    else if (m >= p) finish(f, 0);
  };
  useEffect(() => { const id = setInterval(step, 40); wake.current?.(); return () => clearInterval(id); }, []);

  const launch = (withAuto: boolean): Flight | null => {
    fresh(); if (live.current || !begin(bet.value)) return null;
    const { ref, stream } = drawStream();
    point.current = crashFrom(stream.next());
    const f: Flight = { ref, bet: bet.value, auto: withAuto ? target : 0, t0: Date.now(), half: 0 };
    setActive('crash', f); live.current = f; setEnd(null); setFl(f); sfx.bet(); wake.current?.();
    return f;
  };
  const cash = () => { fresh(); const f = live.current; if (!f) return; const m = mNow(f); if (m >= point.current) finish(f, 0); else finish(f, Math.max(1, m)); };
  const half = () => {
    fresh(); const f = live.current; if (!f || f.half) return;
    const m = mNow(f); if (m >= point.current) return finish(f, 0);
    const n = { ...f, half: m }; live.current = n; setActive('crash', n); setFl(n); sfx.bell(3);
  };

  const a = useAuto(async () => {
    if (live.current) return null;
    const f = launch(true); if (!f) return null;
    if (settings.value.fast) { const p = point.current; finish(f, target <= p ? target : 0); await sleep(120); return (target <= p ? pay(f.bet, target) : 0) - f.bet; }
    const net = await new Promise<number>((r) => (done.current = r));
    await sleep(900);
    return net;
  });
  useKeys({ space: () => (live.current ? cash() : auto ? (a.on ? a.stop() : void a.start()) : launch(useTarget)), h: half });

  const clouds = useRef([...Array(7)].map((_, i) => ({ x: Math.random(), y: 0.08 + 0.13 * i, s: 0.6 + Math.random() * 0.9, v: 0.02 + Math.random() * 0.03 })));
  const drawFrame = ({ c, w, h, t, dt }: Frame) => {
    const f = live.current, calm = reduced();
    const m = f ? Math.min(Math.exp((K * (Date.now() - f.t0)) / 1000), Math.max(point.current, 1)) : trail.current;
    const speed = f ? 1 + Math.log(m) : 0.25;
    // Debesys
    c.fillStyle = 'rgba(255,255,255,0.13)';
    for (const q of clouds.current) {
      if (!calm) { q.x -= q.v * speed * dt; if (q.x < -0.25) q.x = 1.1; }
      const x = q.x * w, y = q.y * h, s = 34 * q.s;
      c.beginPath(); c.roundRect(x, y, s * 4.2, s * 0.62, s); c.roundRect(x + s * 0.8, y - s * 0.4, s * 2.2, s * 0.8, s); c.fill();
    }
    const small = w < 520;
    const x0 = small ? 34 : 64, y0 = h - 62, x1 = w - (small ? 62 : 120), y1 = small ? 104 : 96;
    const T = Math.max(4, Math.log(Math.max(m, 1.0001)) / K), top = Math.max(1.8, m);
    const X = (s: number) => x0 + ((x1 - x0) * s) / T;
    const Y = (q: number) => y0 - ((y0 - y1) * (q - 1)) / (top - 1);
    // Aukščio padalos
    c.font = '600 14px "Hanken Grotesk Variable"'; c.textAlign = 'right'; c.textBaseline = 'middle';
    const range = top - 1, raw = range / 4, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw)!;
    for (let q = 1 + st; q < top + st * 0.3; q += st) {
      const y = Y(q); if (y < y1 - 10) break;
      c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(w - 58, y); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillText('×' + num(q, st < 1 ? (st < 0.1 ? 2 : 1) : 0), w - 14, y);
    }
    // Tvora
    c.fillStyle = '#0f2a30'; c.fillRect(0, y0 + 14, w, h);
    c.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < w; i += 46) c.fillRect(i, y0 + 14, 2, 60);
    c.fillStyle = '#0f2a30'; c.fillRect(x0 - 5, y0 - 16, 10, 34);
    // Siūlas. Skrendant dreba tuo tankiau ir smulkiau, kuo labiau įtemptas; tai priklauso tik nuo aukščio, ne nuo būsimo trūkimo.
    const Tm = Math.log(Math.max(m, 1.0001)) / K, n = 60, gone = !f && end && !end.out ? (performance.now() - snapAt.current) / 1000 : 0;
    if (f && !hum.current) hum.current = string(); if (f) hum.current?.set(m); else if (hum.current) { hum.current.stop(); hum.current = null; }
    const fall = calm && gone ? 9 : gone, cut = fall ? 0.82 : 1, tense = calm || !f ? 0 : 2.6 / (1 + Math.log(m)), Hz = 34 + 26 * Math.log(m), whip = Math.exp(-fall * 3.6);
    c.strokeStyle = '#fff'; c.lineWidth = small ? 3 : 4; c.lineJoin = 'round'; c.lineCap = 'round';
    let kx = x0, ky = y0 - 14;
    if (Tm > 0.05) {
      c.globalAlpha = clamp(1.25 - fall / 0.8);
      c.beginPath();
      for (let i = 0; i <= n * cut; i++) {
        const q = i / n, s = Tm * q, arc = Math.sin(q * Math.PI);
        const x = X(s) - fall * 120 * q * q + (fall ? Math.sin(i * 0.5 + fall * 30) * 15 * q * whip : 0), y = Math.min(y0 + 10, Y(Math.exp(K * s)) - 14 * (1 - q) + arc * tense * Math.sin(t * Hz + q * 9) + fall * fall * 900 * q + (fall ? Math.cos(i * 0.5 + fall * 30) * 11 * q * whip : 0));
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke(); c.globalAlpha = 1;
      kx = X(Tm); ky = Y(Math.exp(K * Tm));
    }
    // Aitvaras: trūkus trūkteli aukštyn, o tada ramiai nusklendžia lyg lapas
    const wob = calm ? 0 : Math.sin(t * 5) * 0.07, up = Math.min(1, fall / 0.42);
    kx += fall * (small ? 38 : 120) + Math.sin(fall * 4.6) * 14; ky += -46 * (1 - (1 - up) ** 2) + 46 * Math.max(0, fall - 0.42) ** 1.5;
    c.save(); c.translate(kx, ky); c.rotate(0.6 + wob - 0.5 * Math.exp(-fall * 7) * Math.sin(fall * 26) + Math.sin(fall * 4.6) * 0.42 * Math.min(1, fall * 2));
    const z = small ? 0.8 : 1.15; c.scale(z, z); c.globalAlpha = clamp((1.75 - fall) / 0.6);
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 34);
    for (let i = 1; i <= 14; i++) c.lineTo(Math.sin(i * 0.8 - t * (calm ? 0 : 7)) * (3 + i * 0.7), 34 + i * 5);
    c.stroke();
    const tri = (col: string, p: number[]) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.fill(); };
    tri('#0f2a30', [0, -34, 24, -6, 0, -6]); tri('#fff', [0, -34, -24, -6, 0, -6]); tri('#fff', [24, -6, 0, 34, 0, -6]); tri('#e8a11d', [-24, -6, 0, 34, 0, -6]);
    c.restore();
    if (f) { const q = Math.floor(m * 100) / 100; if (big.current?.firstChild) big.current.firstChild.nodeValue = mul(q); if (sum.current?.firstChild) sum.current.firstChild.nodeValue = cr(worth(f, q)); }
    return !!f || (!!gone && gone < 1.8) || !calm;
  };

  const cashNow = fl ? fl.bet * (fl.half ? 0.5 : 1) : 0;
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={!!fl || a.on} />
          <div class="first">
            {fl && !a.on ? (
              <div class="stack" style="gap:8px">
                <button class="btn cash wide" onClick={cash}>{L('Sustoti', 'Stop')} <span class="sum" aria-hidden="true" ref={sum}>{cr(worth(fl, mNow(fl)))}</span></button>
                <button class="btn wide" onClick={half} disabled={!!fl.half}>{fl.half ? L(`Pusė sustabdyta ties ${mul(fl.half)}`, `Half stopped at ${mul(fl.half)}`) : L(`Sustabdyti pusę (${cr(fl.bet / 2)} statymo)`, `Stop half (${cr(fl.bet / 2)} of the bet)`)}</button>
              </div>
            ) : auto
              ? <MainBtn onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
              : <MainBtn onClick={() => launch(useTarget)}>{L('Paleisti aitvarą', 'Launch the kite')}</MainBtn>}
          </div>
          <BetInput disabled={!!fl || a.on} />
          {!auto && <label class="switch"><input type="checkbox" checked={useTarget} disabled={!!fl} onChange={(e) => setUseTarget(e.currentTarget.checked)} />{L('Sustoti automatiškai', 'Stop automatically')}</label>}
          {(auto || useTarget) && <NumIn label={L('Sustoti ties ×', 'Stop at ×')} hint={L('tikimybė', 'chance') + ' ' + num(99 / target, 2) + ' %'} value={target} set={setTarget} min={1.01} max={1e6} disabled={!!fl || a.on} />}
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage">
          <Canvas draw={drawFrame} wake={wake} label={L('Aitvaras kyla virš molo', 'A kite rising above the pier')} />
          <LastResults game="crash" fmt={(r) => mul(+(/trūko ×([\d.]+)/.exec(r.text[0])?.[1] ?? 1))} />
          <div class="readout" aria-live="polite">
            <div class="huge" ref={big} key={fl ? 'skrenda' : 'baigta' + (end ? end.point + '/' + end.out : '')}>{fl ? mul(1) : end ? mul(end.out || end.point) : mul(1)}</div>
            <p>{fl ? <span>{L('Statymas', 'Bet')} {cr(cashNow)}{fl.auto ? L(`, sustos ties ${mul(fl.auto)}`, `, stops at ${mul(fl.auto)}`) : ''}</span>
              : end ? (end.out ? L(`Sustota. Siūlas trūko ties ${mul(end.point)}.`, `Stopped. The string snapped at ${mul(end.point)}.`) : L('Siūlas trūko.', 'The string snapped.')) + ' ' + signed(end.net)
              : L('Paleisk aitvarą ir sustok, kol siūlas nenutrūko.', 'Launch the kite and stop before the string snaps.')}</p>
          </div>
        </div>
      </div>
      <RtpStrip def={crash} p={{ target }} cfg={'' + target} />
      <GameInfo def={crash} how={<>
        <p>{L('Sustok, kol siūlas nenutrūko, ir gausi statymą, padaugintą iš tuo metu rodomo daugiklio. Siūlui trūkus statymas prarandamas. Gali sustabdyti ir pusę statymo, o kita pusė skris toliau.', 'Stop before the string snaps and you get your bet times the multiplier shown. If it snaps first, the bet is lost. You can also stop half the bet and let the other half fly on.')}</p>
        <p>{L('Tikimybė pasiekti ×2 yra 49,5 %, ×10 – 9,9 %: visada 0,99 padalyta iš daugiklio, todėl vidutiniškai grįžta tiek pat, kad ir kada sustotum. Trūkimo vieta nulemta prieš skrydį ir nuo tavo veiksmų nepriklauso.', 'The chance of reaching ×2 is 49.5% and ×10 is 9.9%: always 0.99 divided by the multiplier, so the average return is the same wherever you stop. The snap point is fixed before launch and does not depend on what you do.')}</p>
        <p class="soft small">{L('Klavišai: tarpas – paleisti arba sustoti, H – sustabdyti pusę.', 'Keys: Space launches or stops, H stops half.')}</p>
      </>} />
    </>
  );
}

export function FastSwitch() {
  return <label class="switch"><input type="checkbox" checked={settings.value.fast} onChange={(e) => (settings.value = { ...settings.value, fast: e.currentTarget.checked })} />{L('Be animacijų', 'Skip animations')}</label>;
}
