import { alive, apply, deal, options, settle, type Action } from '../src/core/poker/engine';
import { evalCards } from '../src/core/poker/eval';
import { FairStream, pick } from '../src/core/sg1';

/** Ilgos sesijos su atsitiktiniais ėjimais: laimėti žetonai pereina į kitą ranką, tad menkiausias nuotėkis kauptųsi. */
export function run(seed: number, hands: number) {
  const r = new FairStream('tverme' + seed, 'stalas', 0), c = { rankos: 0, sesijos: 0, suSoniniais: 0, skirtingosDalys: 0, atidengtos: 0 }, sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < hands) {
    r.reset('stalas', c.sesijos++); const n = 2 + Math.floor(r.next() * 8); let stacks = Array.from({ length: n }, () => 1 + Math.floor(r.next() * 5000)), button = 0; const all = sum(stacks);
    for (let q = 0; q < 60 && k < hands && stacks.filter((x) => x > 0).length > 1; q++, k++) {
      do button = (button + 1) % n; while (!stacks[button]);
      const h = deal({ stacks, button, sb: 25, bb: 50, ante: q % 3 ? 0 : 7 }); let moves = 0;
      while (!h.over) {
        if (++moves > 500) throw new Error('ranka nesibaigia'); const o = options(h), x = r.next();
        apply(h, (o.minRaiseTo !== null && x < 0.3 ? { seat: o.seat, kind: 'raiseTo', to: x < 0.06 ? o.maxRaiseTo! : Math.min(o.maxRaiseTo!, o.minRaiseTo + Math.floor(r.next() * 300)) } : { seat: o.seat, kind: o.toCall ? (x < 0.5 ? 'fold' : 'call') : 'check' }) as Action);
        if (sum(h.put) + sum(h.stacks) !== all) throw new Error(`žetonai dingo: sėkla ${seed}, ranka ${k}`);
      }
      const d = pick(r, 52, 2 * n + 5), e = settle(h, stacks.map((_, i) => evalCards([d[2 * i], d[2 * i + 1], ...d.slice(2 * n)])));
      if (sum(e.stacks) !== all || e.stacks.some((x) => x < 0 || !Number.isInteger(x))) throw new Error(`suma pakito: sėkla ${seed}, ranka ${k}`);
      const live = alive(h); if (live.length > 1) c.atidengtos++; if (new Set(live.map((i) => h.put[i] - e.refund[i])).size > 1) c.suSoniniais++; if (new Set(e.win.filter((x) => x > 0)).size > 1) c.skirtingosDalys++;
      stacks = e.stacks; c.rankos++;
    }
  }
  return c;
}
