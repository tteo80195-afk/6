import { useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../app/i18n';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { Canvas, clamp, easeOut, reduced, sleep, type Frame } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, NumIn, RtpStrip, Seg, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { payout as pay } from '../core/units';
import { dice, diceHit, diceMult, diceWins, type DiceMode, type DiceP } from '../core/games/quick';

export function Dice() {
  const [auto, setAuto] = useState(false);
  const [p, setP] = useState<DiceP>({ mode: 'over', a: 5000, b: 7499 });
  const [res, setRes] = useState<{ x: number; net: number; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const wake = useRef<(() => void) | null>(null);
  const anim = useRef({ from: 0, to: 0, t0: -1 });
  const dots = useRef<{ x: number; ok: boolean }[]>([]);
  const drag = useRef<'a' | 'b' | null>(null);
  const range = p.mode === 'inside' || p.mode === 'outside';

  const set = (n: Partial<DiceP>) => {
    const q = { ...p, ...n };
    if (q.mode === 'under') q.a = clamp(q.a, 1, 9800); else if (q.mode === 'over') q.a = clamp(q.a, 200, 9999);
    else {
      q.a = clamp(q.a, 0, 9998); q.b = clamp(q.b, q.a, 9999);
      const w = diceWins(q);
      if (w < 1) q.b = q.mode === 'outside' ? q.b - 1 : q.b;
      if (w > 9800) { if (q.mode === 'inside') q.b = q.a + 9799 > 9999 ? 9999 : q.a + 9799; else q.b = Math.min(9999, q.a + 199); if (diceWins(q) > 9800) q.a = q.mode === 'inside' ? q.b - 9799 : q.b - 199; }
    }
    setP(q); setRes(null); wake.current?.();
  };
  /** Žaidėjas gali rinktis ne tik ribą, bet ir tikimybę ar daugiklį; riba perskaičiuojama (0,01 % tikslumu). */
  const setChance = (pc: number) => {
    const w = clamp(Math.round(pc * 100), 1, 9800);
    if (p.mode === 'under') set({ a: w }); else if (p.mode === 'over') set({ a: 10000 - w });
    else { const inside = p.mode === 'inside' ? w : 10000 - w, a = Math.min(p.a, 10000 - inside); set({ a, b: a + inside - 1 }); }
  };
  const setMode = (mode: DiceMode) => set(mode === 'inside' || mode === 'outside' ? { mode, a: 3000, b: 6999 } : { mode, a: 5000 });

  const roll = async (): Promise<number | null> => {
    if (busy) return null;
    const r = play(dice, p, bet.value); if (!r) return null;
    setBusy(true); sfx.bet();
    const quick = settings.value.fast || reduced();
    anim.current = { from: anim.current.to, to: r.o.x, t0: performance.now() / 1000 };
    if (quick) anim.current.t0 = -1; else { wake.current?.(); await sleep(110); }
    r.finish();
    dots.current = [...dots.current.slice(-79), { x: r.o.x, ok: r.payout > 0 }];
    setRes({ x: r.o.x, net: r.net, ok: r.payout > 0 });
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
    setBusy(false); wake.current?.();
    return r.net;
  };
  const a = useAuto(async () => { const n = await roll(); await sleep(settings.value.fast ? 60 : 260); return n; });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : void roll()) });

  const geo = (w: number, h: number) => ({ x0: w < 520 ? 22 : 60, x1: w - (w < 520 ? 22 : 60), y: h - (w < 520 ? 106 : 130) });
  const draw = ({ c, w, h, t }: Frame) => {
    const { x0, x1, y } = geo(w, h), X = (v: number) => x0 + ((x1 - x0) * v) / 10000, small = w < 520;
    const q = anim.current, k = q.t0 < 0 ? 1 : clamp((performance.now() / 1000 - q.t0) / 0.11), v = q.from + (q.to - q.from) * easeOut(k);
    // Potvynio vanduo iki iškritusios ribos
    c.fillStyle = 'rgba(15,42,48,0.3)'; c.beginPath(); c.moveTo(x0, y + 26);
    const tall = small ? clamp(y - 136, 56, 86) : clamp(y - 300, 90, 150);
    if (res || busy) {
      const xv = X(v); c.lineTo(x0, y - tall);
      for (let x = x0; x <= xv; x += 6) c.lineTo(x, y - tall + Math.sin(x * 0.05 + (reduced() ? 0 : t * 3)) * 4);
      c.lineTo(xv, y + 26); c.fill();
    }
    // Ankstesni metimai – sąžininga sklaida, ne „karštos“ zonos
    dots.current.forEach((d, i) => { c.fillStyle = d.ok ? '#fff' : 'rgba(15,42,48,0.75)'; c.beginPath(); c.arc(X(d.x), y - 26 - ((i * 37) % (tall - 30)), small ? 3 : 4, 0, 7); c.fill(); });
    // Liniuotė
    const seg = (from: number, to: number, win: boolean) => { c.fillStyle = win ? '#fff' : '#0f2a30'; c.fillRect(X(from), y, Math.max(1.5, X(to) - X(from)), 26); };
    if (p.mode === 'under') { seg(0, p.a, true); seg(p.a, 10000, false); }
    else if (p.mode === 'over') { seg(0, p.a, false); seg(p.a, 10000, true); }
    else { const i = p.mode === 'inside'; seg(0, p.a, !i); seg(p.a, p.b + 1, i); seg(p.b + 1, 10000, !i); }
    c.font = '600 14px "Hanken Grotesk Variable"'; c.textAlign = 'center'; c.textBaseline = 'top';
    for (let i = 0; i <= 100; i += 5) {
      const big = i % 25 === 0; c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(X(i * 100) - 0.5, y + 28, 1.5, big ? 12 : 6);
      if (big) c.fillText('' + i, X(i * 100), y + 44);
    }
    const handle = (v: number) => {
      const x = X(v); c.fillStyle = '#e8a11d'; c.beginPath(); c.roundRect(x - 13, y - 10, 26, 46, 6); c.fill();
      c.fillStyle = '#1f1a08'; c.fillRect(x - 4, y + 4, 2, 18); c.fillRect(x + 2, y + 4, 2, 18);
    };
    handle(p.a); if (range) handle(p.b + 1);
    if (res || busy) {
      const x = X(v); c.fillStyle = '#0f2a30'; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - 9, y - 20); c.lineTo(x + 9, y - 20); c.fill(); c.fillRect(x - 1.5, y - tall - 8, 3, tall - 8);
    }
    return k < 1 || (!reduced() && !!(res || busy));
  };
  const pointer = (x: number, _y: number, kind: string, w: number, h: number) => {
    const { x0, x1 } = geo(w, h), v = Math.round((clamp((x - x0) / (x1 - x0)) * 10000) / 100) * 100;
    if (a.on || busy) return;
    if (kind === 'down' && _y > h - 170) drag.current = range && Math.abs(v - p.b) < Math.abs(v - p.a) ? 'b' : 'a';
    if (kind === 'up') drag.current = null;
    if (drag.current) set(drag.current === 'b' ? { b: Math.max(p.a, v - 1) } : { a: range ? Math.min(v, p.b) : v });
  };
  const m = diceMult(p), chance = diceWins(p) / 100;
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={a.on} />
          <div class="first">{auto
            ? <MainBtn onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
            : <MainBtn disabled={busy} onClick={() => void roll()}>{L('Matuoti', 'Roll')}</MainBtn>}</div>
          <BetInput disabled={a.on} />
          <div class="field"><span class="lab">{L('Laimi, kai skaičius', 'Win when the number is')}</span>
            <Seg value={p.mode} onChange={setMode} disabled={a.on} options={[['under', L('mažiau', 'under')], ['over', L('nuo', 'from')], ['inside', L('tarp', 'inside')], ['outside', L('už ribų', 'outside')]]} /></div>
          <div class={range ? 'two' : ''}>
            <NumIn label={range ? L('Nuo', 'From') : L('Riba', 'Threshold')} value={p.a / 100} set={(v) => set({ a: Math.round(v * 100) })} min={0} max={99.99} disabled={a.on} />
            {range && <NumIn label={L('Iki', 'To')} value={p.b / 100} set={(v) => set({ b: Math.round(v * 100) })} min={0} max={99.99} disabled={a.on} />}
          </div>
          <div class="two">
            <NumIn label={L('Tikimybė, %', 'Chance, %')} value={chance} set={setChance} min={0.01} max={98} disabled={a.on} />
            <NumIn label={L('Daugiklis ×', 'Multiplier ×')} value={m} d={4} set={(v) => setChance(99 / v)} min={1.0102} max={9900} disabled={a.on} />
          </div>
          <dl class="kv small"><dt>{L('Laimėjus gausi', 'Win pays')}</dt><dd>{cr(pay(bet.value, m))}</dd></dl>
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage" style="touch-action:pan-y">
          <Canvas draw={draw} wake={wake} onPointer={pointer} label={L('Liniuotė nuo 0 iki 100', 'A ruler from 0 to 100')} />
          <LastResults game="dice" fmt={(r) => num(+(/[\d.]+$/.exec(r.text[1])?.[0] ?? 0), 2)} />
          <div class="facts" aria-hidden="true"><span>{num(chance, 2)} %</span><span>×{num(m, 4)}</span><span>{L('gausi ', 'pays ')}<b>{cr(pay(bet.value, m))}</b></span></div>
          <div class="readout" aria-live="polite">
            <div class="huge">{res ? num(res.x / 100, 2) : mul(m)}</div>
            <p>{res ? (res.ok ? L('Pataikyta.', 'Hit.') : L('Pro šalį.', 'Missed.')) + ' ' + signed(res.net) : L('Temk geltoną rankenėlę ir pasirink savo tikimybę.', 'Drag the yellow handle to choose your chance.')}</p>
          </div>
        </div>
      </div>
      <RtpStrip def={dice} p={p} />
      <GameInfo def={dice} how={<>
        <p>{L('Kiekvienas metimas – vienodai tikėtinas skaičius nuo 0,00 iki 99,99. Pasirink ribą arba ruožą. Kuo mažesnė tikimybė, tuo didesnis daugiklis: 99 padalyta iš tikimybės procentais.', 'Each roll gives a number from 0.00 to 99.99, all equally likely. Choose a threshold or a range. The smaller the chance, the higher the multiplier: 99 divided by the chance in percent.')}</p>
        <p>{L('Taškai virš liniuotės – ankstesni metimai. Jie nieko nepasako apie kitą: kiekvienas metimas nepriklausomas.', 'The dots above the ruler are earlier rolls. They say nothing about the next one: every roll is independent.')}</p>
      </>} />
    </>
  );
}
export { diceHit };
