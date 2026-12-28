import { useState } from 'preact/hooks';
import { L, T, cr, mul, num, signed } from '../app/i18n';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { reduced, sleep } from '../ui/canvas';
import { AutoFields, BetInput, MainBtn, GameInfo, LastResults, ManualAuto, RtpStrip, Seg, bet, useAuto, useKeys } from '../ui/bits';
import { FastSwitch } from './CrashView';
import { KENO_N, keno, kenoP, kenoTable } from '../core/games/keno';
import { RISKS, riskText, type Risk } from '../core/games/plinko';

export function Keno() {
  const [auto, setAuto] = useState(false);
  const [picks, setPicks] = useState<number[]>([7, 12, 19, 24, 33]);
  const [risk, setRisk] = useState<Risk>('medium');
  const [drawn, setDrawn] = useState<number[]>([]);
  const [res, setRes] = useState<{ hits: number; net: number; mult: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const tab = picks.length ? kenoTable(picks.length, risk) : null;

  const go = async (): Promise<number | null> => {
    if (busy || !picks.length) return null;
    const r = play(keno, { picks, risk }, bet.value); if (!r) return null;
    setBusy(true); setRes(null); setDrawn([]); sfx.bet();
    if (!settings.value.fast && !reduced()) for (let i = 1; i <= r.o.draw.length; i++) {
      await sleep(75); setDrawn(r.o.draw.slice(0, i));
      if (picks.includes(r.o.draw[i - 1])) sfx.step(i % 6); else sfx.tick(i);
    }
    setDrawn(r.o.draw); r.finish(); setRes({ hits: r.o.hits, net: r.net, mult: r.mult }); setBusy(false);
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
    return r.net;
  };
  const a = useAuto(async () => { const n = await go(); await sleep(settings.value.fast ? 80 : 600); return n; });
  useKeys({ space: () => (auto ? (a.on ? a.stop() : void a.start()) : void go()) });
  const lock = busy || a.on;
  const toggle = (i: number) => { setDrawn([]); setRes(null); sfx.tap(); setPicks(picks.includes(i) ? picks.filter((x) => x !== i) : picks.length < 10 ? [...picks, i] : picks); };
  const random = () => { const s = new Set<number>(); const n = picks.length || 10; while (s.size < n) s.add(1 + Math.floor(Math.random() * KENO_N)); setPicks([...s]); setDrawn([]); setRes(null); };
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <ManualAuto auto={auto} set={setAuto} disabled={a.on} />
          <div class="first">{auto
            ? <MainBtn disabled={!picks.length} onClick={() => (a.on ? a.stop() : void a.start())}>{a.on ? L('Sustabdyti', 'Stop') : L('Pradėti automatinį', 'Start auto')}</MainBtn>
            : <MainBtn disabled={busy || !picks.length} onClick={() => void go()}>{picks.length ? L('Traukti 10 skaičių', 'Draw 10 numbers') : L('Pažymėk skaičių', 'Pick a number')}</MainBtn>}</div>
          <BetInput disabled={a.on} />
          <div class="field"><span class="lab">{L('Rizika', 'Risk')}</span><Seg value={risk} disabled={lock} onChange={(v) => { setRisk(v); setRes(null); }} options={RISKS.map((r) => [r, T(riskText[r])] as const)} /></div>
          <div class="two"><button class="btn" disabled={lock} onClick={random}>{L('Atsitiktiniai', 'Random')}</button><button class="btn" disabled={lock || !picks.length} onClick={() => { setPicks([]); setDrawn([]); setRes(null); }}>{L('Išvalyti', 'Clear')}</button></div>
          {auto && <><AutoFields a={a} /><FastSwitch /></>}
        </div>
        <div class="stage" style="grid-template-rows:1fr auto auto">
          <LastResults game="keno" />
          <div class="board">{Array.from({ length: KENO_N }, (_, k) => k + 1).map((i) => <button key={i} aria-pressed={picks.includes(i)} disabled={lock} class={(picks.includes(i) ? 'pick ' : '') + (drawn.includes(i) ? 'drawn' : '')} onClick={() => toggle(i)}>{i}</button>)}</div>
          <p style="text-align:center;font-weight:600;padding:0 16px 12px;min-height:36px" aria-live="polite">{res ? L(`Pataikyta ${res.hits}, ${mul(res.mult)}, ${signed(res.net)}`, `${res.hits} hits, ${mul(res.mult)}, ${signed(res.net)}`) : L(`Pažymėta ${picks.length} iš 10`, `${picks.length} of 10 picked`)}</p>
          <div class="pays">{tab?.map((m, i) => <div class={res?.hits === i ? 'on' : ''}>{m >= 1000 ? '×' + num(m / 1000, 1, 0) + 'k' : '×' + num(m, 2, 0)}<small>{i}</small></div>)}</div>
        </div>
      </div>
      <RtpStrip def={keno} p={{ picks: picks.length ? picks : [1], risk }} cfg={`${picks.length}_${risk}`} />
      <GameInfo def={keno} extra={[{ label: L('Tikimybės', 'Odds'), body: () => <div class="scroll"><table><thead><tr><th>{L('Pataikyta', 'Hits')}</th><th class="r">{L('Daugiklis', 'Multiplier')}</th><th class="r">{L('Tikimybė', 'Chance')}</th><th class="r">{L('Išmoka', 'Pays')}</th></tr></thead><tbody>{tab?.map((m, i) => <tr><td>{i}</td><td class="r">×{m}</td><td class="r">{(kenoP(picks.length, i) * 100).toPrecision(4)} %</td><td class="r">{cr(m * bet.value)}</td></tr>)}</tbody></table></div> }]}
        how={<p>{L('Pažymėk nuo 1 iki 10 skaičių. Iš 40 skaičių ištraukiama 10. Kuo daugiau sutampa, tuo didesnis daugiklis.', 'Pick 1 to 10 numbers. Ten of the 40 are drawn. The more of yours come up, the higher the multiplier.')}</p>} />
    </>
  );
}
