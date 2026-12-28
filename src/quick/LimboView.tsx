import { useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../app/i18n';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { Canvas, clamp, easeOut, reduced, sleep, type Frame } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, NumIn, RtpStrip, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { payout as pay } from '../core/units';
import { limbo } from '../core/games/quick';

export function Limbo() {
  const [auto, setAuto] = useState(false);
  const [target, setTarget] = useState(2);
  const [res, setRes] = useState<{ x: number; net: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const wake = useRef<(() => void) | null>(null);
  const big = useRef<HTMLDivElement>(null);
  const an = useRef({ to: 1, t0: -1, tg: 2 });
  const bubbles = useRef([...Array(26)].map(() => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 7, v: 0.05 + Math.random() * 0.1 })));

  const go = async (): Promise<number | null> => {
    if (busy) return null;
    const r = play(limbo, { target }, bet.value); if (!r) return null;
    setBusy(true); sfx.bet();
    an.current = { to: r.o.point, t0: performance.now(), tg: target };
    if (settings.value.fast || reduced()) an.current.t0 = -1; else { sfx.whoosh(0.15); wake.current?.(); await sleep(110); }
    r.finish(); setRes({ x: r.o.point, net: r.net }); setBusy(false);
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
    wake.current?.();
    return r.net;
  };
  const a = useAuto(async () => { const n = await go(); await sleep(settings.value.fast ? 60 : 300); return n; });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : void go()) });

  const draw = ({ c, w, h, dt }: Frame) => {
    const q = an.current, k = q.t0 < 0 ? 1 : clamp((performance.now() - q.t0) / 110), m = k < 1 ? Math.exp(Math.log(q.to) * easeOut(k)) : q.to;
    if (big.current?.firstChild && busy) big.current.firstChild.nodeValue = mul(m);
    // Gylis logaritminis: tikslo riba visada ties 60 % aukščio
    const D = (x: number) => 70 + (Math.log(x) / Math.log(Math.max(q.tg, 1.05))) * (h * 0.6 - 70);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(15,42,48,0)'); g.addColorStop(1, 'rgba(15,42,48,0.85)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    for (const b of bubbles.current) { if (!reduced()) { b.y -= b.v * dt * (busy ? 7 : 1); if (b.y < 0) { b.y = 1; b.x = Math.random(); } } c.beginPath(); c.arc(b.x * w, b.y * h, b.r, 0, 7); c.fill(); }
    const bx = w * (w < 520 ? 0.78 : 0.74), ty = D(q.tg), y = clamp(D(m), 70, h - 60);
    c.setLineDash([10, 8]); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.52, ty); c.lineTo(w, ty); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#fff'; c.font = '700 16px "Hanken Grotesk Variable"'; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(mul(q.tg), w - 14, ty - 5);
    // Kibiras
    c.strokeStyle = '#0f2a30'; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx, y - 40); c.stroke();
    c.save(); c.translate(bx, y - 8);
    c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, -10, 24, Math.PI, 0); c.stroke();
    c.fillStyle = '#e8a11d'; c.beginPath(); c.moveTo(-28, -12); c.lineTo(28, -12); c.lineTo(20, 28); c.lineTo(-20, 28); c.fill();
    c.fillStyle = '#0f2a30'; c.fillRect(-29, -14, 58, 6); c.beginPath(); c.moveTo(-25, 6); c.lineTo(25, 6); c.lineTo(24, 12); c.lineTo(-24, 12); c.fill();
    c.restore();
    return k < 1 || !reduced();
  };
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={a.on} />
          <div class="first">{auto
            ? <MainBtn onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
            : <MainBtn disabled={busy} onClick={() => void go()}>{L('Leisti kibirą', 'Drop the bucket')}</MainBtn>}</div>
          <BetInput disabled={a.on} />
          <NumIn label={L('Tikslas ×', 'Target ×')} value={target} set={(v) => { setTarget(v); an.current.tg = v; an.current.to = 1; an.current.t0 = -1; setRes(null); wake.current?.(); }} min={1.01} max={1e6} disabled={a.on || busy} />
          <NumIn label={L('Tikimybė, %', 'Chance, %')} value={99 / target} d={4} set={(v) => { const t = Math.max(1.01, Math.floor(9900 / v) / 100); setTarget(t); an.current = { tg: t, to: 1, t0: -1 }; setRes(null); }} min={0.0001} max={98} disabled={a.on || busy} />
          <dl class="kv small"><dt>{L('Laimėjus gausi', 'Win pays')}</dt><dd>{cr(pay(bet.value, target))}</dd><dt>{L('Tikimybė', 'Chance')}</dt><dd>{num(99 / target, 3)} %</dd></dl>
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage">
          <Canvas draw={draw} wake={wake} label={L('Kibiras leidžiasi į šulinį', 'A bucket descending into a well')} />
          <LastResults game="limbo" fmt={(r) => mul(+(/×([\d.]+)$/.exec(r.text[0])?.[1] ?? 1))} />
          <div class="readout" aria-live="polite">
            <div class="huge" ref={big} key={busy ? 'leidziasi' : 'baigta' + (res?.x ?? target)}>{res ? mul(res.x) : mul(target)}</div>
            <p>{res ? (res.net > 0 ? L('Tikslas pasiektas.', 'Target reached.') : L('Tikslas nepasiektas.', 'Target not reached.')) + ' ' + signed(res.net) : L('Laimi, jei kibiras nusileidžia iki tavo tikslo ar giliau.', 'You win if the bucket reaches your target or deeper.')}</p>
          </div>
        </div>
      </div>
      <RtpStrip def={limbo} p={{ target }} cfg={'' + target} />
      <GameInfo def={limbo} how={<p>{L('Pasirink tikslą iki ×1 000 000. Kibiras nusileidžia iki atsitiktinio gylio. Tikimybė pasiekti ×2 yra 49,5 %, ×10 – 9,9 %: visada 0,99 padalyta iš tikslo.', 'Choose a target up to ×1,000,000. The bucket drops to a random depth. The chance of reaching ×2 is 49.5% and ×10 is 9.9%: always 0.99 divided by the target.')}</p>} />
    </>
  );
}
