import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Crowd, PEOPLE } from '../src/core/tukstantis';
import { gameById } from '../src/core/registry';

const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(d + '/' + e.name) : /\.(tsx?|mjs)$/.test(e.name) ? [d + '/' + e.name] : []));
describe('kreditai lieka žmogui', () => {
  it('kambariai dviem neturi jokio kelio į kreditų piniginę', () => {
    for (const f of ['src/dvikova/RoomScreen.tsx', 'src/dvikova/net.ts', 'src/core/kambarys.ts', 'serveris/kambariai.mjs']) {
      const s = readFileSync(f, 'utf8'), bank = [...s.matchAll(/import \{([^}]*)\} from '[^']*(?:bank|dvikova\/state|\.\/state)'/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().replace(/^type /, '').split(' ')[0]));
      expect(bank.filter((x) => !['now', 'onBreak', 'profile', 'settings'].includes(x)), f).toEqual([]); expect(/localStorage|sk:balance|toTable|fromTable|closeRound/.test(s), f).toBe(false);
    }
  });
  it('prie serverio jungiasi tik kambario ryšys, jis kreditų nesiunčia', () => {
    const net = files('src').filter((f) => /new WebSocket|fetch\(|sendBeacon|XMLHttpRequest/.test(readFileSync(f, 'utf8'))); expect(net).toEqual(['src/dvikova/net.ts']);
    expect(/balans|kredit|credit/i.test(readFileSync('src/dvikova/net.ts', 'utf8'))).toBe(false);
  });
  it('1000 žaidėjų: vidurkis atitinka teorinį RTP', () => {
    for (const [id, k] of [['dice', 0], ['rulete', 2], ['automatas', 0]] as const) { const d = gameById(id)!, p = d.configs[k].p, c = new Crowd(d, p, 200, 'testas' + id, 20000); for (let i = 0; i < 30; i++) c.next(); const v = c.days[30], m = v.reduce((a, b) => a + b, 0) / PEOPLE, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / PEOPLE); expect(Math.abs(m + (1 - d.rtp(p)) * 6000) / (sd / Math.sqrt(PEOPLE)), id).toBeLessThan(4); }
  });
});
