import { MATHS } from '../app/shell';
import { useState } from 'preact/hooks';
import { L, T, cr, lang, mul, num, pct, signed } from '../app/i18n';
import { history, profile, session, settings, stats } from '../app/bank';
import { wipeAll } from '../app/store';
import { NAMES } from '../app/names';
import { Canvas, type Frame } from '../ui/canvas';
import { RecTable, Seg, Switch } from '../ui/bits';

export default function Profile() {
  const st = Object.entries(stats.value).sort((a, b) => b[1].n - a[1].n);
  const W = st.reduce((s, [, g]) => s + g.wagered, 0), R = st.reduce((s, [, g]) => s + g.returned, 0), N = st.reduce((s, [, g]) => s + g.n, 0);
  const [sure, setSure] = useState(false);
  const curve = session.value.curve;
  const draw = ({ c, w, h }: Frame) => {
    const css = getComputedStyle(document.documentElement), lo = Math.min(0, ...curve), hi = Math.max(0, ...curve, 1), Y = (v: number) => h - 8 - ((v - lo) / (hi - lo)) * (h - 16), X = (i: number) => (i / Math.max(1, curve.length - 1)) * (w - 4) + 2;
    c.strokeStyle = css.getPropertyValue('--line'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(w, Y(0)); c.stroke();
    c.strokeStyle = css.getPropertyValue('--ink'); c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); curve.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.stroke();
  };
  return (
    <div class="stack">
      <header class="pav-head"><h1>{profile.value.name}</h1><p>{L('Viskas saugoma tik šioje naršyklėje. Niekur nesiunčiama.', 'Everything is kept in this browser only. Nothing is sent anywhere.')}</p></header>
      <div class="cards">
        <section class="panel stack">
          <h2>{L('Suvestinė', 'Summary')}</h2>
          <dl class="kv"><dt>{L('Raundų', 'Rounds')}</dt><dd>{num(N)}</dd><dt>{L('Pastatyta', 'Staked')}</dt><dd>{cr(W)}</dd><dt>{L('Rezultatas', 'Net')}</dt><dd>{signed(R - W)}</dd><dt>{L('Faktinė grąža', 'Actual return')}</dt><dd>{W ? pct(R / W, 1) : '–'}</dd></dl>
          <a class="btn" href={MATHS}>{L('Kiek čia sėkmės, o kiek matematikos?', 'How much is luck, how much is maths?')}</a>
          <span class="lab">{L('Šios sesijos rezultato kreivė', 'This session’s net result')}</span>
          <div style="height:120px"><Canvas draw={draw} label={L('Sesijos rezultato kreivė', 'Session result curve')} /></div>
        </section>
        <section class="panel stack">
          <h2>{L('Nustatymai', 'Settings')}</h2>
          <label class="field"><span>{L('Vardas prie stalų', 'Name at the tables')}</span><div class="inp"><input value={profile.value.name} maxLength={18} onInput={(e) => (profile.value = { ...profile.value, name: e.currentTarget.value })} /></div></label>
          <div class="field"><span class="lab">{L('Kalba', 'Language')}</span><Seg value={lang.value} onChange={(v) => (lang.value = v)} options={[['lt', 'Lietuvių'], ['en', 'English']]} /></div>
          <div class="field"><span class="lab">{L('Tema', 'Theme')}</span><Seg value={settings.value.theme} onChange={(v) => (settings.value = { ...settings.value, theme: v })} options={[['day', L('Diena', 'Day')], ['night', L('Naktis', 'Night')]]} /></div>
          <Switch on={settings.value.sound} set={(v) => (settings.value = { ...settings.value, sound: v })}>{L('Garsai', 'Sounds')}</Switch>
          {!!navigator.vibrate && <Switch on={settings.value.vibro} set={(v) => (settings.value = { ...settings.value, vibro: v })}>{L('Vibracija telefone', 'Vibration on phones')}</Switch>}
          {settings.value.sound && <label class="field"><span>{L('Garsumas', 'Volume')}</span><input type="range" min={0} max={1} step={0.05} value={settings.value.volume} onInput={(e) => (settings.value = { ...settings.value, volume: +e.currentTarget.value })} /></label>}
          <Switch on={settings.value.fast} set={(v) => (settings.value = { ...settings.value, fast: v })}>{L('Be animacijų', 'Skip animations')}</Switch>
        </section>
      </div>
      {st.length > 0 && <section class="panel stack"><h2>{L('Pagal žaidimą', 'By game')}</h2><div class="scroll"><table><thead><tr><th>{L('Žaidimas', 'Game')}</th><th class="r">{L('Raundų', 'Rounds')}</th><th class="r">{L('Pastatyta', 'Staked')}</th><th class="r">{L('Rezultatas', 'Net')}</th><th class="r">{L('Grąža', 'Return')}</th><th class="r">{L('Didžiausias', 'Best')}</th></tr></thead>
        <tbody>{st.map(([id, g]) => <tr key={id}><td>{NAMES[id] ? T(NAMES[id]) : id}</td><td class="r">{num(g.n)}</td><td class="r">{cr(g.wagered)}</td><td class="r">{signed(g.returned - g.wagered)}</td><td class="r">{g.wagered ? pct(g.returned / g.wagered, 1) : '–'}</td><td class="r">{mul(g.best)}</td></tr>)}</tbody></table></div></section>}
      <section class="panel stack"><h2>{L('Raundų istorija', 'Round history')}</h2><RecTable list={history.value.slice(0, 100)} names={(id) => (NAMES[id] ? T(NAMES[id]) : id)} /></section>
      <section class="panel stack"><h2>{L('Ištrinti viską', 'Erase everything')}</h2><p>{L('Bus ištrinti kreditai, statistika ir sėklos. Limitai ir pertrauka lieka. Atkurti negalima.', 'Credits, statistics and seeds will be erased. Limits and breaks stay. This cannot be undone.')}</p>
        <div class="row">{sure ? <><button class="btn dark" onClick={() => { wipeAll(); location.hash = ''; location.reload(); }}>{L('Taip, ištrinti', 'Yes, erase')}</button><button class="btn" onClick={() => setSure(false)}>{L('Palikti', 'Keep')}</button></> : <button class="btn" onClick={() => setSure(true)}>{L('Ištrinti duomenis', 'Erase data')}</button>}</div></section>
    </div>
  );
}
