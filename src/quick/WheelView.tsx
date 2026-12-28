import { useRef, useState } from 'preact/hooks';
import { L, T, cr, mul, num, signed } from '../app/i18n';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { Canvas, clamp, reduced, sleep, type Frame } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, RtpStrip, Seg, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { RISKS, riskText, type Risk } from '../core/games/plinko';
import { SECTORS, wheel, wheelSectors } from '../core/games/quick';

const TAU = Math.PI * 2;
const PAL = ['#f7d9a0', '#f0b64a', '#e8a11d', '#ffffff'];
export function Wheel() {
  const [auto, setAuto] = useState(false);
  const [n, setN] = useState(30);
  const [risk, setRisk] = useState<Risk>('medium');
  const [res, setRes] = useState<{ i: number; mult: number; net: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const rot = useRef({ from: 0, to: 0, t0: -1, tick: 0 });
  const wake = useRef<(() => void) | null>(null);
  const sec = wheelSectors(n, risk), kinds = [...new Set(sec)].sort((a, b) => a - b), top = kinds.filter((k) => k > 0);
  const color = (m: number) => (m === 0 ? '#3a626b' : PAL[Math.max(0, PAL.length - top.length + top.indexOf(m))]);

  const DUR = 2100;
  const go = async (): Promise<number | null> => {
    if (busy) return null;
    const r = play(wheel, { n, risk }, bet.value); if (!r) return null;
    setBusy(true); setRes(null); sfx.bet();
    // Ratas visada sustoja ties sektoriaus viduriu – jokių „vos vos“ prie ribos.
    const cur = rot.current.to % TAU, goal = TAU - ((r.o.i + 0.5) / n) * TAU, quick = settings.value.fast || reduced();
    rot.current = { from: cur, to: cur + ((goal - cur) % TAU + TAU) % TAU + (quick ? 0 : TAU * 4), t0: quick ? -1 : performance.now(), tick: 0 };
    wake.current?.();
    if (!quick) await sleep(DUR);
    r.finish(); setRes({ i: r.o.i, mult: r.mult, net: r.net }); setBusy(false);
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
    return r.net;
  };
  const a = useAuto(async () => { const x = await go(); await sleep(settings.value.fast ? 80 : 500); return x; });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : void go()) });

  const draw = ({ c, w, h }: Frame) => {
    const q = rot.current, k = q.t0 < 0 ? 1 : clamp((performance.now() - q.t0) / DUR), ang = q.from + (q.to - q.from) * (1 - (1 - k) ** 4);
    // Telefone po ratu telpa spalvų paaiškinimas, todėl ratas pakeliamas
    const small = innerWidth <= 860, foot = small ? 58 : 10, head = small ? 44 : 52, step = TAU / n;
    const R = Math.max(30, Math.min(w / 2 - 24, (h - foot - head - 33) / 2)), cx = w / 2, cy = head + 24 + R + Math.max(0, (h - foot - head - 33 - 2 * R) / 2);
    const at = Math.floor(ang / step); if (at !== q.tick) { q.tick = at; if (k < 1) sfx.tick(at); }
    c.save(); c.translate(cx, cy); c.rotate(ang - Math.PI / 2);
    c.fillStyle = '#0f2a30'; c.beginPath(); c.arc(0, 0, R + 9, 0, 7); c.fill();
    sec.forEach((m, i) => { c.fillStyle = color(m); c.beginPath(); c.arc(0, 0, R, i * step + 0.006, (i + 1) * step - 0.006); c.arc(0, 0, R * 0.74, (i + 1) * step - 0.006, i * step + 0.006, true); c.fill();
      if (n <= 10) { c.save(); c.rotate((i + 0.5) * step); c.translate(R * 0.87, 0); c.rotate(Math.PI / 2); c.fillStyle = m === 0 ? '#fff' : '#0f2a30'; c.font = `700 ${n <= 10 ? 24 : 18}px "Big Shoulders Variable"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num(m, 2, 0), 0, 0); c.restore(); } });
    c.restore();
    // Vėjų rožė
    c.save(); c.translate(cx, cy); c.rotate(ang);
    for (let i = 0; i < 16; i++) { const L1 = i % 2 ? R * 0.52 : i % 4 ? R * 0.6 : R * 0.7; c.save(); c.rotate((i * TAU) / 16); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -L1); c.lineTo(R * 0.07, -R * 0.4); c.lineTo(0, -R * 0.4); c.fill(); c.fillStyle = '#e8a11d'; c.beginPath(); c.moveTo(0, -L1); c.lineTo(-R * 0.07, -R * 0.4); c.lineTo(0, -R * 0.4); c.fill(); c.restore(); }
    c.restore();
    c.fillStyle = '#0f2a30'; c.beginPath(); c.arc(cx, cy, R * 0.46, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx, cy - R + 14); c.lineTo(cx - 15, cy - R - 24); c.lineTo(cx + 15, cy - R - 24); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${R * 0.27}px "Big Shoulders Variable"`; c.fillText(res ? mul(res.mult) : busy ? '' : num(n), cx, cy - (busy ? 0 : R * 0.05));
    c.font = `600 ${Math.max(14, R * 0.08)}px "Hanken Grotesk Variable"`; if (!busy) c.fillText(res ? signed(res.net) : L('sektorių', 'sectors'), cx, cy + R * 0.16);
    return k < 1;
  };
  const lock = busy || a.on;
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={a.on} />
          <div class="first">{auto
            ? <MainBtn onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
            : <MainBtn disabled={busy} onClick={() => void go()}>{L('Sukti', 'Spin')}</MainBtn>}</div>
          <BetInput disabled={a.on} />
          <div class="field"><span class="lab">{L('Rizika', 'Risk')}</span><Seg value={risk} disabled={lock} onChange={(v) => { setRisk(v); setRes(null); }} options={RISKS.map((r) => [r, T(riskText[r])] as const)} /></div>
          <div class="field"><span class="lab">{L('Sektorių', 'Sectors')}</span><Seg value={n} disabled={lock} onChange={(v) => { setN(v); setRes(null); }} options={SECTORS.map((x) => [x, x] as const)} /></div>
          <dl class="kv small">{kinds.map((k) => <><dt><i style={`display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:7px;background:${color(k)};box-shadow:0 0 0 1px var(--line)`} />{mul(k)} – {num((sec.filter((x) => x === k).length / n) * 100, 1)} %</dt><dd>{cr(bet.value * k)}</dd></>)}</dl>
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage"><Canvas draw={draw} wake={wake} label={L('Besisukantis vėjarodis', 'A spinning weathervane')} /><LastResults game="wheel" />
          <div class="pays odds" aria-hidden="true">{kinds.map((k) => <div key={k} class={res?.mult === k ? (k > 1 ? 'on' : 'at') : ''}><i style={`background:${color(k)}`} />{'×' + num(k, 2, 0)}<small>{num((sec.filter((x) => x === k).length / n) * 100, 1, 0)} %</small></div>)}</div>
          <p class="sr" aria-live="polite">{res && mul(res.mult) + ' ' + signed(res.net)}</p></div>
      </div>
      <RtpStrip def={wheel} p={{ n, risk }} cfg={`${n}_${risk}`} />
      <GameInfo def={wheel} how={<p>{L('Atgauni daugiau, nei statei, kai ratas sustoja ties didesniu nei ×1 daugikliu. Visi sektoriai vienodo dydžio ir vienodai tikėtini. Ratas sustoja ties sektoriaus viduriu, todėl niekada neatrodo, kad „vos nepataikei“.', 'You win more than you bet when the wheel stops on a sector above ×1. All sectors are the same size and equally likely. The wheel stops at the middle of a sector, so it never looks as if you “nearly” won.')}</p>} />
    </>
  );
}
