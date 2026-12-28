import { useRound } from '../app/useround';
import { useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../app/i18n';
import { active, drawStream, closeRound, setActive, settings, streamOf, begin, type SeedRef } from '../app/bank';
import { sfx } from '../app/audio';
import { sleep } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, NumIn, RtpStrip, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { payout as pay } from '../core/units';
import { TILES, mines, minesField, minesMult } from '../core/games/quick';

const Flower = () => <svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#dc4327">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse cx="24" cy="12" rx="6.5" ry="9.5" transform={`rotate(${a} 24 24)`} />)}</g><circle cx="24" cy="24" r="7" fill="#e8a11d" /></svg>;
const Mine = () => <svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#0f2a30" stroke-width="4" stroke-linecap="round"><path d="M24 5v38M5 24h38M10.500 10.500l27 27M37.500 10.500l-27 27" /></g><circle cx="24" cy="24" r="13" fill="#0f2a30" /><circle cx="19.500" cy="19.500" r="3.500" fill="#fff" opacity=".75" /></svg>;

interface St { ref: SeedRef; bet: number; mines: number; open: number[] }
export function Mines() {
  const [auto, setAuto] = useState(false);
  const [count, setCount] = useState<number>(active.value.mines?.mines ?? 3);
  const [st, setSt] = useState<St | null>(() => active.value.mines ?? null);
  const [end, setEnd] = useState<{ field: number[]; open: number[]; hit: number; net: number; mult: number } | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const live = useRef(st); live.current = st;
  const field = useRef<number[]>([]);
  const fresh = useRound<St>('mines', live, (x) => { const s = x && streamOf(x.ref); field.current = s ? minesField(s, x!.mines) : []; if (x) setCount(x.mines); setSt(x); setEnd(null); });
  if (st && !field.current.length) { const s = streamOf(st.ref); field.current = s ? minesField(s, st.mines) : []; }

  const start = (): St | null => {
    fresh(); if (live.current || !begin(bet.value)) return null;
    const { ref, stream } = drawStream();
    field.current = minesField(stream, count);
    const s = { ref, bet: bet.value, mines: count, open: [] };
    live.current = s; setActive('mines', s); setSt(s); setEnd(null); sfx.bet();
    return s;
  };
  const finish = (s: St, hit: number, quiet = false) => {
    const mult = hit >= 0 ? 0 : minesMult(s.mines, s.open.length), payout = pay(s.bet, mult), f = field.current, net = payout - s.bet;
    live.current = null; field.current = []; setSt(null);
    const pos = [...f].sort((a, b) => a - b).map((x) => x + 1).join(', ');
    const mine = closeRound('mines', { bet: s.bet, payout, seed: s.ref, p: { mines: s.mines, open: s.open.length, tiles: s.open, hit }, text: hit >= 0
      ? [`mina ${hit + 1} langelyje, atidaryta ${s.open.length}; minos: ${pos}`, `mine at tile ${hit + 1}, ${s.open.length} opened; mines: ${pos}`]
      : [`atidaryta ${s.open.length}, ×${mult.toFixed(2)}; minos: ${pos}`, `${s.open.length} opened, ×${mult.toFixed(2)}; mines: ${pos}`] });
    if (!mine) return 0;
    setEnd({ field: f, open: s.open, hit, net, mult });
    if (!quiet) { if (hit >= 0) sfx.boom(); else if (net > 0) sfx.win(mult); }
    return net;
  };
  const open = (i: number) => {
    fresh(); const s = live.current; if (!s || s.open.includes(i)) return;
    if (field.current.includes(i)) return void finish(s, i);
    const n = { ...s, open: [...s.open, i] };
    live.current = n; setActive('mines', n); setSt(n); sfx.step(n.open.length - 1);
    if (n.open.length === TILES - n.mines) finish(n, -1);
  };
  const cash = () => { fresh(); const s = live.current; if (s?.open.length) finish(s, -1); };
  const random = () => { const s = live.current; if (!s) return; const left = [...Array(TILES).keys()].filter((i) => !s.open.includes(i)); open(left[Math.floor(Math.random() * left.length)]); };

  const a = useAuto(async () => {
    if (!picks.length || picks.length > TILES - count) return null;
    const s = start(); if (!s) return null;
    const hit = picks.find((i) => field.current.includes(i));
    if (!settings.value.fast) await sleep(180);
    const opened = hit === undefined ? picks : picks.slice(0, picks.indexOf(hit));
    const net = finish({ ...s, open: opened }, hit ?? -1);
    await sleep(settings.value.fast ? 90 : 700);
    return net;
  });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : live.current ? cash() : start()), r: random });

  const n = st?.open.length ?? 0, m = st?.mines ?? count, cur = minesMult(m, n), next = n < TILES - m ? minesMult(m, n + 1) : 0;
  const safe = (TILES - m - n) / (TILES - n);
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={(v) => { setAuto(v); setEnd(null); }} disabled={!!st || a.on} />
          <div class="first">{auto
            ? <MainBtn disabled={!a.on && !picks.length} onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : picks.length ? L('Pradėti automatinį', 'Start auto') : L('Pažymėk langelius', 'Mark some tiles')}</MainBtn>
            : st ? <div class="stack" style="gap:8px"><button class="btn cash wide" disabled={!n} onClick={cash}>{n ? L('Atsiimti ', 'Cash out ') + cr(pay(st.bet, cur)) : L('Atidaryk pirmą langelį', 'Open your first tile')}</button><button class="btn wide" onClick={random}>{L('Atidaryti atsitiktinį', 'Open a random tile')}</button></div>
            : <MainBtn onClick={start}>{L('Pradėti', 'Start')}</MainBtn>}</div>
          <BetInput disabled={!!st || a.on} />
          <NumIn label={L('Minų skaičius', 'Mines')} hint="1–24" value={count} set={(v) => { setCount(v); setEnd(null); setPicks((x) => x.slice(0, TILES - v)); }} min={1} max={24} d={0} disabled={!!st || a.on} />
          <input type="range" min={1} max={24} value={count} disabled={!!st || a.on} aria-label={L('Minų skaičius', 'Mines')} onInput={(e) => { setCount(+e.currentTarget.value); setEnd(null); }} />
          <dl class="kv small"><dt>{L('Kitas langelis saugus', 'Next tile is safe')}</dt><dd>{num(safe * 100, 2)} %</dd><dt>{L('Kitas daugiklis', 'Next multiplier')}</dt><dd>{n < TILES - m ? '×' + num(next, 4) : '–'}</dd></dl>
          {auto && <><p class="small soft">{L('Pažymėk langelius, kurie bus atidaromi kas raundą.', 'Mark the tiles to open every round.')}</p><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage" style="grid-template-rows:1fr auto">
          <LastResults game="mines" />
          <div class="sea">
            {[...Array(TILES).keys()].map((i) => {
              const ok = st?.open.includes(i) || end?.open.includes(i), bomb = end?.field.includes(i), hit = end?.hit === i;
              const picking = auto && !a.on;
              return <button key={i} aria-label={L('Langelis ', 'Tile ') + (i + 1) + (ok ? L(', saugu', ', safe') : bomb ? L(', mina', ', mine') : '')}
                class={(ok ? 'ok' : hit ? 'hit' : bomb ? 'seen' : '') + (auto && picks.includes(i) ? ' pick' : '')} disabled={picking ? false : !st || ok}
                onClick={() => picking ? (setEnd(null), setPicks(picks.includes(i) ? picks.filter((x) => x !== i) : picks.length < TILES - count ? [...picks, i] : picks), sfx.tap()) : open(i)}>
                {ok ? <Flower /> : bomb ? (hit ? <Mine /> : <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="11" fill="none" stroke="#fff" stroke-width="4" /><path d="M24 5v8M24 35v8M5 24h8M35 24h8" stroke="#fff" stroke-width="4" stroke-linecap="round" /></svg>) : null}
              </button>;
            })}
          </div>
          <div class="side" aria-live="polite">
            {end ? <><div><b>{signed(end.net)}</b>{end.hit >= 0 ? L('Pataikei ant minos', 'You hit a mine') : L('Atsiimta ', 'Cashed out ') + mul(end.mult)}</div></>
              : <><div><b>{n ? mul(cur) : '–'}</b>{L('dabar', 'now')}</div><div><b>{n < TILES - m ? mul(next) : '–'}</b>{L('po kito saugaus', 'after the next')}</div></>}
          </div>
        </div>
      </div>
      <RtpStrip def={mines} p={{ mines: m, open: 1 }} />
      <GameInfo def={mines} how={<>
        <p>{L('Po bet kurio saugaus langelio gali sustoti ir atsiimti statymą, padaugintą iš rodomo daugiklio. Pataikius ant minos statymas prarandamas.', 'After any safe tile you can stop and take your bet times the multiplier shown. If you hit a mine, the bet is lost.')}</p>
        <p>{L('Daugiklis – 0,99 padalyta iš tikimybės nueiti iki šios vietos, todėl vidutiniškai grįžta tiek pat, kad ir kada sustotum. Minos padėtos prieš pirmą paspaudimą ir nejuda.', 'The multiplier is 0.99 divided by the chance of getting this far, so the average return is the same wherever you stop. Mines are placed before your first tap and never move.')}</p>
        <p class="soft small">{L('Klavišai: tarpas – pradėti arba atsiimti, R – atsitiktinis langelis.', 'Keys: Space starts or cashes out, R opens a random tile.')}</p>
      </>} />
    </>
  );
}
