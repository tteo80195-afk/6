import { persisted } from './store';
import { offline } from './offline';
import '@fontsource-variable/big-shoulders/wght.css';
import '@fontsource-variable/big-shoulders-stencil/wght.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import '../ui/style.css';
import { signal, effect } from '@preact/signals';
import { Component, render, type ComponentChildren, type ComponentType } from 'preact';
import { storageFull } from './store';
import { useState } from 'preact/hooks';
import { L, T, clock, cr, lang, num, signed } from './i18n';
import { REFILL_BELOW, balance, limits, now, onBreak, profile, refill, session, sessionNet, settings, toast, toasts, midRound, reminding, takeBreak } from './bank';
import { Dialog, Icon } from '../ui/bits';
import { YARDS, home, url, yard } from './yards';

export const route = signal<string[]>([]);
const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
const read = () => { route.value = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decode); };
read();
addEventListener('hashchange', () => { read(); scrollTo(0, 0); });

export const GAP_TEXT = () => L('18+ · žaidimo kreditai be piniginės vertės', '18+ · play credits with no monetary value');
export const TRUTH = () => L('Šių žaidimų sėkmė nereiškia sėkmės lošiant iš pinigų.', 'Doing well here does not mean you would do well gambling for money.');
export const HELP = () => <>{L('Jei lošimas ar mintys apie jį kelia sunkumų, gali paskambinti „Vilties linijai“ 116 123 – nemokamai, visą parą.', 'If gambling or thoughts about it cause you trouble, you can call the Lithuanian support line “Vilties linija” on 116 123, free, day and night.')} <a href="https://viltieslinija.lt" target="_blank" rel="noreferrer noopener">viltieslinija.lt</a></>;

const showWallet = signal(false);
export const openWallet = () => (showWallet.value = true);

function WalletDialog() {
  const s = session.value, low = balance.value < REFILL_BELOW, close = () => (showWallet.value = false);
  return (
    <Dialog title={L('Žaidimo kreditai', 'Play credits')} close={close}>
      <p>{L('Kreditai neturi piniginės vertės. Jų negalima nusipirkti, parduoti, išsiimti ar perduoti kitam.', 'Credits have no monetary value. They cannot be bought, sold, withdrawn or passed on.')}</p>
      <dl class="kv">
        <dt>{L('Balansas', 'Balance')}</dt><dd>{cr(balance.value)}</dd>
        <dt>{L('Šios sesijos rezultatas', 'Net this session')}</dt><dd>{signed(sessionNet.value)}</dd>
        <dt>{L('Sesijoje pastatyta', 'Staked this session')}</dt><dd>{cr(s.wagered)}</dd>
        <dt>{L('Raundų', 'Rounds')}</dt><dd>{num(s.n)}</dd>
      </dl>
      <button class="btn dark" disabled={!low} onClick={() => { refill(); toast(L('Balansas vėl 10 000.', 'Your balance is 10,000 again.')); close(); }}>{L('Nemokamai papildyti iki 10 000', 'Free top-up to 10,000')}</button>
      {!low && <p class="soft small">{L('Papildyti galima, kai lieka mažiau nei 1 000 kreditų. Laukti nereikia.', 'Top-up opens when you have less than 1,000 credits. There is no waiting.')}</p>}
      <div class="row"><a class="btn" href={MATHS} onClick={close}>{L('Tavo matematika', 'Your maths')}</a><a class="btn" href={home('kaina')} onClick={close}>{L('Kiek tai kainuotų?', 'What would it cost?')}</a><button class="btn" onClick={close}>{L('Uždaryti', 'Close')}</button></div>
    </Dialog>
  );
}

function Top({ id }: { id: string }) {
  const y = yard(id);
  const theme = !y || !y.dark;
  return (
    <header>
      <div class="top"><div class="top-in">
        <a class="brand" href={home()}><b>7</b><span>{y ? <><strong>{T(y.name)}</strong><small>Septyni kiemai</small></> : <strong>Septyni kiemai</strong>}<i class="sr">{L(', į pradžią', ', home')}</i></span></a>
        <nav class="pier" aria-label={L('Kiemai', 'Yards')}>
          {YARDS.map((p) => <a key={p.n} href={url(p.id)} data-c={p.n} aria-current={id === p.id ? 'page' : undefined} title={T(p.name)}><i>{p.n}</i><span class={p.short && 'hide-m'}>{T(p.name)}</span>{p.short && <span class="only-m">{T(p.short)}</span>}</a>)}
        </nav>
        <div class="wallet">
          {theme && <button class="iconbtn hide-m" aria-label={settings.value.theme === 'day' ? L('Naktinė tema', 'Night theme') : L('Dieninė tema', 'Day theme')} onClick={() => (settings.value = { ...settings.value, theme: settings.value.theme === 'day' ? 'night' : 'day' })}>{settings.value.theme === 'day' ? <Icon.moon /> : <Icon.sun />}</button>}
          <button class="iconbtn" aria-label={settings.value.sound ? L('Išjungti garsą', 'Mute') : L('Įjungti garsą', 'Unmute')} onClick={() => (settings.value = { ...settings.value, sound: !settings.value.sound })}>{settings.value.sound ? <Icon.sound /> : <Icon.mute />}</button>
          <button class="bal" onClick={openWallet}><i class="sr">{L('Balansas: ', 'Balance: ')}</i><strong>{cr(balance.value)}</strong><span>{L('žaidimo kreditai', 'play credits')}</span></button>
          <a class="iconbtn hide-m" href={home('profilis')} aria-label={L('Profilis', 'Profile')}><Icon.user /></a>
        </div>
      </div></div>
      <p class="tagbar only-m">{GAP_TEXT()}</p>
      <div class="strip"><div class="strip-in">
        <span class="tag">{GAP_TEXT()}</span>
        <span class="sp" />
        <span>{L('Sesija', 'Session')} <b>{clock(now.value - session.value.start)}</b></span>
        <span>{L('Rezultatas', 'Net')} <b>{signed(sessionNet.value)}</b></span>
        <a class="hide-m" href={home('tikrinti')}>{L('Tikrinti', 'Verify')}</a>
        <a class="hide-m" href={home('kaina')}>{L('Kiek tai kainuotų?', 'What would it cost?')}</a>
        <a href={home('limitai')}>{L('Limitai ir pertrauka', 'Limits and breaks')}</a>
      </div></div>
    </header>
  );
}

function AgeGate() {
  const [no, setNo] = useState(false);
  return (
    <div class="veil gate"><div class="dialog" role="dialog" aria-modal="true" aria-label="18+">
      <div class="brand"><b>7</b><span><strong>Septyni kiemai</strong></span></div>
      {no ? <>
        <h2>{L('Tuomet čia dar ne laikas', 'Then this is not for you yet')}</h2>
        <p>{L('Šis puslapis skirtas tik pilnamečiams, nors ir žaidžiama be pinigų.', 'This site is for adults only, even though no money is involved.')}</p>
        <button class="btn" onClick={() => setNo(false)}>{L('Suklydau, grįžti', 'That was a mistake, go back')}</button>
      </> : <>
        <h2>{L('Ar tau jau yra 18 metų?', 'Are you 18 or older?')}</h2>
        <p>{L('Čia yra kazino principo žaidimai. Žaidžiama tik nemokamais žaidimo kreditais: jie neturi piniginės vertės, jų negalima nei nusipirkti, nei išsiimti.', 'This site has casino-style games. You play only with free play credits: they have no monetary value and cannot be bought or withdrawn.')}</p>
        <p>{TRUTH()}</p>
        <div class="row">
          <button class="btn dark" onClick={() => (profile.value = { ...profile.value, adult: true })}>{L('Taip, man yra 18', 'Yes, I am 18+')}</button>
          <button class="btn" onClick={() => setNo(true)}>{L('Ne', 'No')}</button>
        </div>
      </>}
      <LangLink />
    </div></div>
  );
}
const LangLink = () => <button class="linkbtn" onClick={() => (lang.value = lang.value === 'lt' ? 'en' : 'lt')}>{lang.value === 'lt' ? 'English' : 'Lietuviškai'}</button>;

/** Priminimas kas N minučių: kiek žaista ir koks rezultatas. Nieko nesiūlo ir neskatina. */
/** „Tavo matematika“ gyvena prie laboratorijos: pradžios puslapis lieka lengvas. */
export const MATHS = './laboratorija.html#/matematika';
/** Kelintas priminimas jau matytas: išlieka pereinant tarp puslapių, nauja sesija pradeda iš naujo. */
const seen = persisted('priminta', { s: 0, k: 0 }), nth = () => Math.floor((Date.now() - session.value.start) / Math.max(1, limits.value.now.remind * 60_000));
effect(() => {
  const every = limits.value.now.remind * 60_000;
  if (every > 0 && !onBreak.value && !midRound.value && Math.floor((now.value - session.value.start) / every) > (seen.value.s === session.value.start ? seen.value.k : 0)) reminding.value = true;
});
function Reminder() {
  const ok = () => { seen.value = { s: session.value.start, k: nth() }; reminding.value = false; }, s = session.value, exp = Object.entries(s.by).reduce((a, [k, t]) => a + (k === 'stalas' ? 0 : t.exp), 0);
  return (
    <Dialog title={L('Sustok minutei', 'Pause for a minute')}>
      <p>{L('Gal metas atsistoti, atsigerti vandens, pažiūrėti pro langą?', 'Perhaps time to stand up, drink some water or look out of the window?')}</p>
      <dl class="kv"><dt>{L('Sesija trunka', 'Session length')}</dt><dd>{clock(now.value - s.start)}</dd><dt>{L('Raundų', 'Rounds')}</dt><dd>{num(s.n)}</dd><dt>{L('Rezultatas', 'Net result')}</dt><dd>{signed(sessionNet.value)}</dd><dt>{L('Vidutiniškai būtum', 'On average you would be at')}</dt><dd>{signed(-exp)}</dd></dl>
      <div class="row">
        <button class="btn dark" onClick={() => { ok(); takeBreak(15 * 60_000); }}>{L('Pailsėti 15 min.', 'Rest for 15 min')}</button>
        <button class="btn" onClick={() => { ok(); location.href = MATHS; }}>{L('Baigti', 'Stop here')}</button>
        <button class="btn" onClick={ok}>{L('Tęsti', 'Continue')}</button>
      </div>
      <p class="soft small">{L('Poilsio metu statymai išjungti, sutrumpinti jo negalima.', 'Betting is off during a rest, and it cannot be shortened.')}</p>
    </Dialog>
  );
}

function Foot() {
  return (
    <footer class="foot">
      <nav aria-label={L('Apie', 'About')}>
        <a href={home('tikrinti')}>{L('Tikrinti raundus', 'Verify rounds')}</a><a href={home('kaina')}>{L('Kiek tai kainuotų tikrais pinigais', 'What this would cost in real money')}</a>
        <a href={MATHS}>{L('Tavo matematika', 'Your maths')}</a><a href="./laboratorija.html">{L('Strategijų laboratorija', 'Strategy lab')}</a><a href="./mokykla.html">{L('Pokerio mokykla', 'Poker school')}</a><a href={home('limitai')}>{L('Limitai ir pertrauka', 'Limits and breaks')}</a><a href={home('profilis')}>{L('Profilis ir istorija', 'Profile and history')}</a>
        <a href="./licencijos.txt">{L('Licencijos', 'Licences')}</a><LangLink />
      </nav>
      <p>{GAP_TEXT()}. {TRUTH()} {HELP()}</p>
    </footer>
  );
}

type Page = ComponentType<{ sub: string[] }>;
/** Jei puslapio dalis sugenda (dažniausiai dėl sugadintų duomenų), lieka viršus ir aiškus kelias atgal, o ne baltas ekranas. */
class Safe extends Component<{ children: ComponentChildren }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.warn('Puslapio klaida:', e); }
  render() {
    return this.state.bad ? <section class="panel broken" role="alert" ref={(e) => { if (e) (window as any).gelbek(e); }} /> : this.props.children;
  }
}
/** Kiekvienas iš 8 HTML puslapių paleidžiamas čia: vartai, juosta, piniginė ir limitai visur vienodi. */
export function mount(id: string, View: Page) {
  const y = yard(id); offline();
  effect(() => {
    const d = document.documentElement;
    d.dataset.yard = id;
    d.dataset.theme = y?.dark ? 'own' : settings.value.theme;
    d.lang = lang.value;
    document.title = y ? `${T(y.name)} – Septyni kiemai` : 'Septyni kiemai';
  });
  const App = () => !profile.value.adult ? <AgeGate /> : (
    <>
      <Top id={id} />
      <main>
        {onBreak.value && y && <div class="panel onbreak"><b>{L('Pertrauka.', 'On a break.')}</b> {L('Statymai grįš po', 'Betting returns in')} {clock(limits.value.breakUntil - now.value)}.</div>}
        {storageFull.value && <div class="panel onbreak" role="status">{L('Naršyklės saugykla pilna arba uždrausta: žaisti galima, bet uždarius puslapį naujausi pokyčiai dings.', 'Browser storage is full or blocked: you can play, but the latest changes will be lost when you close the page.')}</div>}
        <Safe><View sub={route.value} /></Safe>
      </main>
      <Foot />
      {showWallet.value && <WalletDialog />}
      {reminding.value && <Reminder />}
      <div class="toasts" role="status">{toasts.value.map((t) => <div key={t.id} class={'toast ' + t.kind}>{t.text}</div>)}</div>
    </>
  );
  const el = document.getElementById('app')!; el.textContent = ''; el.removeAttribute('data-laukia'); render(<App />, el);
}
