import { useEffect, useRef } from 'preact/hooks';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Frame { c: CanvasRenderingContext2D; w: number; h: number; t: number; dt: number }
/**
 * Drobė su automatiniu dydžiu ir DPR. `draw` grąžina true, kol reikia piešti toliau;
 * ramybėje ciklas sustoja ir procesoriaus nenaudoja. Pažadinama per `wake`.
 */
export function Canvas(props: { draw: (f: Frame) => boolean | void; wake?: { current: (() => void) | null }; class?: string; label?: string; onPointer?: (x: number, y: number, kind: 'down' | 'move' | 'up', w: number, h: number) => void; deps?: unknown }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const draw = useRef(props.draw);
  draw.current = props.draw;
  const kick = useRef<() => void>(() => {});
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!;
    let raf = 0, last = 0, w = 0, h = 0, dead = false;
    const run = (t: number) => {
      raf = 0;
      if (dead || !w) return;
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
      last = t;
      const dpr = el.width / w;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const more = draw.current({ c, w, h, t: t / 1000, dt });
      if (more) raf = requestAnimationFrame(run); else last = 0;
    };
    const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(run); };
    kick.current = wake;
    if (props.wake) props.wake.current = wake;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect; // be transformacijų: priartinta drobė lieka ryški
      w = r.width; h = r.height;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      run(performance.now());
    });
    ro.observe(el);
    void document.fonts?.ready.then(wake);
    return () => { dead = true; ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => kick.current());
  const ptr = (kind: 'down' | 'move' | 'up') => props.onPointer && ((e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    props.onPointer!(e.clientX - r.left, e.clientY - r.top, kind, r.width, r.height);
  });
  return <canvas ref={ref} class={props.class} role="img" aria-label={props.label} onPointerDown={ptr('down')} onPointerMove={ptr('move')} onPointerUp={ptr('up')} />;
}

export const DISPLAY = '"Big Shoulders Variable", "Arial Narrow", sans-serif';
export const BODY = '"Hanken Grotesk Variable", system-ui, sans-serif';
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
