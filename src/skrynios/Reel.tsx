import { settle } from '../app/moments';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { sfx } from '../app/audio';
import { settings } from '../app/bank';
import { drawItem, type Chest } from '../core/games/chests';
import { reduced } from '../ui/canvas';
import { T, crs, signed } from '../app/i18n';
import { Art } from './art';

/** Juostos kaimynai – vien piešinys. Jie traukiami pagal tas pačias tikras tikimybes, todėl „beveik“ nepasitaiko dažniau, nei turėtų. */
const filler = (c: Chest, n: number) => Array.from({ length: n }, () => drawItem(c, Math.random()));
export interface Spin { id: number; item: number; ms: number; /** Kol pakyla dangtis. */ wait?: number }

/** Juosta sustoja tiksliai ties radinio viduriu. `up` – vertikali (dvikovose), `plate` – radinio vardas ir vertė šalia jo.
 * Spinduliai užsidega tik sustojus ir tik tada, kai radinys vertas daugiau nei skrynia. */
export function Reel({ c, spin, done, up, lit, quiet, plate }: { plate?: boolean; c: Chest; spin: Spin | null; done?: () => void; up?: boolean; lit?: boolean; quiet?: boolean }) {
  const box = useRef<HTMLDivElement>(null), belt = useRef<HTMLDivElement>(null), cb = useRef(done); cb.current = done;
  const fast = settings.value.fast || reduced();
  const found = lit && spin ? c.items[spin.item] : null, gain = !!found && found.value > c.price;
  const target = !spin ? 5 : fast ? 9 : Math.max(12, Math.round(spin.ms / 95));
  const tiles = useMemo(() => { const t = filler(c, target + 9); if (spin) t[target] = spin.item; return t; }, [spin?.id, c.id]);
  useEffect(() => {
    const el = belt.current!, tile = () => { const f = el.firstElementChild as HTMLElement; return up ? f.offsetHeight : f.offsetWidth; };
    const at = (k: number) => { if (!box.current) return; const s = tile(), w = up ? box.current!.clientHeight : box.current!.clientWidth, x = w / 2 - s * (k + 0.5); el.style.transform = up ? `translate3d(0,${x}px,0)` : `translate3d(${x}px,0,0)`; };
    if (!spin) { at(target); const f = () => at(target); addEventListener('resize', f); return () => removeEventListener('resize', f); }
    const from = up ? 1.5 : 4, ms = fast ? 220 : spin.ms, t0 = performance.now() + (fast ? 0 : spin.wait ?? 0); let raf = 0, last = from, over = false;
    const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); at(target); if (!fast) settle(); cb.current?.(); };
    if (reduced()) { at(target); const t = setTimeout(end, 60); return () => { over = true; clearTimeout(t); }; }
    const run = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / ms)), k = from + (target - from) * (1 - (1 - p) ** 3.4);
      at(k); if (!quiet && !fast && Math.round(k) !== Math.round(last)) sfx.tick(Math.round(k)); last = k;
      if (p < 1) raf = requestAnimationFrame(run); else end();
    };
    run(t0); raf = requestAnimationFrame(run); const guard = setTimeout(end, ms + 400 + (spin.wait ?? 0)); // fone kadrai nepiešiami
    const f = () => over && at(target); addEventListener('resize', f);
    return () => { over = true; cancelAnimationFrame(raf); clearTimeout(guard); removeEventListener('resize', f); };
  }, [spin?.id, c.id]);
  return (
    <div class={'reel' + (up ? ' up' : '') + (lit ? ' lit' : '') + (gain ? ' gain t' + found.tier : '')} ref={box} aria-hidden="true">
      <div class="belt" ref={belt}>{tiles.map((i, k) => <div key={k} class={'tile t' + c.items[i].tier + (lit && spin && k === target ? ' hit' : '')}><Art g={c.items[i].g} p={c.items[i].p} /></div>)}</div>
      <i class="mark" />
      {found && plate && <div class={'plate t' + found.tier}><b>{T(found.name)}</b><span>{crs(found.value)} <em class={gain ? 'good' : ''}>{signed(found.value - c.price)}</em></span></div>}
      {found && up && <b class="plus">+{crs(found.value)}</b>}
    </div>
  );
}
