import { signal, effect, computed } from '@preact/signals';
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { L, T, clock, cr, lang, num, signed } from './core/i18n';
import { REFILL_BELOW, balance, limits, now, onBreak, profile, refill, session, sessionNet, settings, takeBreak, toast, toasts } from './core/bank';
import { Dialog, Icon } from './ui/bits';
import { PAVILIONS } from './pavilions';

export const route = signal<string[]>([]);
const read = () => { route.value = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); };
read();
addEventListener('hashchange', () => { read(); scrollTo(0, 0); });

effect(() => { document.documentElement.dataset.theme = settings.value.theme; document.documentElement.lang = lang.value; });

type Page = ComponentType<{ sub: string[] }>;
const PAGES: Record<string, () => Promise<{ default: Page }>> = {
  '': () => import('./pages/home'),
  quick: () => import('./pages/quick'),
  fair: () => import('./pages/fair'),
  limits: () => import('./pages/limits'),
  cost: () => import('./pages/cost'),
  profile: () => import('./pages/profile'),
};
const loaded: Record<string, Page> = {};

function View() {
  const [name = '', ...sub] = route.value;
  const key = PAGES[name] ? name : '';
  const [, force] = useState(0);
  const [err, setErr] = useState(false);
  useEffect(() => {
    setErr(false);
    if (!loaded[key]) PAGES[key]().then((m) => { loaded[key] = m.default; force((x) => x + 1); }).catch(() => setErr(true));
  }, [key]);
  const C = loaded[key];
  if (err) return <div class="panel stack"><h2>{L('Puslapis neužsikrovė', 'The page did not load')}</h2><p>{L('Patikrink ryšį ir bandyk dar kartą.', 'Check your connection and try again.')}</p><button class="btn dark" onClick={() => location.reload()}>{L('Įkelti iš naujo', 'Reload')}</button></div>;
  return C ? <C sub={sub} /> : <div style="min-height:60vh" aria-busy="true" />;
}

const showWallet = signal(false);

function WalletDialog() {
  const s = session.value, low = balance.value < REFILL_BELOW;
  return (
    <Dialog title={L('Žaidimo kreditai', 'Play credits')} close={() => (showWallet.value = false)}>
      <p>{L('Kreditai neturi jokios piniginės vertės. Jų negalima nusipirkti, parduoti, išsiimti ar perduoti.', 'Credits have no monetary value. They cannot be bought, sold, withdrawn or transferred.')}</p>
      <dl class="kv">
        <dt>{L('Balansas', 'Balance')}</dt><dd>{cr(balance.value)}</dd>
        <dt>{L('Šios sesijos rezultatas', 'This session')}</dt><dd>{signed(sessionNet.value)}</dd>
        <dt>{L('Sesijoje pastatyta', 'Wagered this session')}</dt><dd>{cr(s.wagered)}</dd>
        <dt>{L('Raundų', 'Rounds')}</dt><dd>{num(s.n)}</dd>
      </dl>
      <button class="btn dark" disabled={!low} onClick={() => { refill(); toast(L('Balansas vėl 10 000,00.', 'Your balance is 10,000.00 again.')); showWallet.value = false; }}>{L('Nemokamai papildyti iki 10 000', 'Free top-up to 10,000')}</button>
      {!low && <p class="soft small">{L('Papildyti galima, kai lieka mažiau nei 1 000 kreditų.', 'Top-up opens when you have less than 1,000 credits.')}</p>}
      <div class="row">
        <a class="btn" href="#/cost" onClick={() => (showWallet.value = false)}>{L('Kiek tai kainuotų?', 'What would it cost?')}</a>
        <button class="btn" onClick={() => (showWallet.value = false)}>{L('Uždaryti', 'Close')}</button>
      </div>
    </Dialog>
  );
}

function Top() {
  const at = route.value[0] ?? '';
  return (
    <header>
      <div class="top"><div class="top-in">
        <a class="brand" href="#/" aria-label={L('Molas 7 – pradžia', 'Molas 7 – home')}>Molas <b>7</b></a>
        <nav class="pier" aria-label={L('Paviljonai', 'Pavilions')}>
          {PAVILIONS.map((p) => <a key={p.n} href={`#/${p.path}`} data-pav={p.n} aria-current={at === p.path ? 'page' : undefined} title={T(p.name)}><i>{p.n}</i><span>{T(p.short)}</span></a>)}
        </nav>
        <div class="wallet">
          <button class="iconbtn hide-m" aria-label={settings.value.theme === 'day' ? L('Naktinė tema', 'Night theme') : L('Dieninė tema', 'Day theme')} onClick={() => (settings.value = { ...settings.value, theme: settings.value.theme === 'day' ? 'night' : 'day' })}>{settings.value.theme === 'day' ? <Icon.moon /> : <Icon.sun />}</button>
          <button class="iconbtn" aria-label={settings.value.sound ? L('Išjungti garsą', 'Mute') : L('Įjungti garsą', 'Unmute')} onClick={() => (settings.value = { ...settings.value, sound: !settings.value.sound })}>{settings.value.sound ? <Icon.sound /> : <Icon.mute />}</button>
          <button class="bal" onClick={() => (showWallet.value = true)} aria-label={L('Balansas', 'Balance') + ' ' + cr(balance.value) + ' ' + L('žaidimo kreditų', 'play credits')}><strong>{cr(balance.value)}</strong><span>{L('žaidimo kreditai', 'play credits')}</span></button>
          <a class="iconbtn hide-m" href="#/profile" aria-label={L('Profilis', 'Profile')}><Icon.user /></a>
        </div>
      </div></div>
      <div class="strip"><div class="strip-in">
        <span class="tag">{L('Tik žaidimo kreditai, piniginės vertės nėra', 'Play credits only, no monetary value')}</span>
        <span class="sp" />
        <span>{L('Sesija', 'Session')} <b>{clock(now.value - session.value.start)}</b></span>
        <span>{L('Rezultatas', 'Net')} <b>{signed(sessionNet.value)}</b></span>
        <a class="hide-m" href="#/cost">{L('Kiek tai kainuotų?', 'What would it cost?')}</a>
        <a href="#/limits">{L('Limitai ir pertrauka', 'Limits and breaks')}</a>
      </div></div>
    </header>
  );
}

function AgeGate() {
  const [no, setNo] = useState(false);
  return (
    <div class="veil gate"><div class="dialog" role="dialog" aria-modal="true" aria-label="18+">
      <div class="brand">Molas <b>7</b></div>
      {no ? <>
        <h2>{L('Tuomet čia dar ne laikas', 'Then this is not for you yet')}</h2>
        <p>{L('Šis puslapis skirtas tik pilnamečiams, nors ir žaidžiama be pinigų.', 'This site is for adults only, even though no money is involved.')}</p>
        <button class="btn" onClick={() => setNo(false)}>{L('Suklydau, grįžti', 'That was a mistake, go back')}</button>
      </> : <>
        <h2>{L('Ar tau jau yra 18 metų?', 'Are you 18 or older?')}</h2>
        <p>{L('Čia yra kazino principo žaidimai. Žaidžiama tik nemokamais žaidimo kreditais: jų negalima nei nusipirkti, nei išsiimti, nei iškeisti į prizus.', 'This site has casino-style games. You play only with free play credits: they cannot be bought, withdrawn or exchanged for prizes.')}</p>
        <div class="row">
          <button class="btn dark" onClick={() => (profile.value = { ...profile.value, adult: true })}>{L('Taip, man yra 18', 'Yes, I am 18+')}</button>
          <button class="btn" onClick={() => setNo(true)}>{L('Ne', 'No')}</button>
        </div>
      </>}
      <button class="soft small" style="justify-self:start;text-decoration:underline;min-height:32px" onClick={() => (lang.value = lang.value === 'lt' ? 'en' : 'lt')}>{lang.value === 'lt' ? 'English' : 'Lietuviškai'}</button>
    </div></div>
  );
}

/** Priminimas kas N minučių: kiek žaista ir koks rezultatas. Nieko nesiūlo ir neskatina. */
const reminded = signal(0);
const due = computed(() => {
  const every = limits.value.now.remind * 60_000;
  return every > 0 && !onBreak.value && Math.floor((now.value - session.value.start) / every) > reminded.value;
});
function Reminder() {
  const ok = () => (reminded.value = Math.floor((Date.now() - session.value.start) / (limits.value.now.remind * 60_000)));
  return (
    <Dialog title={L('Sustok minutei', 'Pause for a minute')} close={ok}>
      <p>{L('Žaidi jau', 'You have been playing for')} <b>{clock(now.value - session.value.start)}</b>. {L('Rezultatas', 'Net result')}: <b>{signed(sessionNet.value)}</b>, {L('raundų', 'rounds')}: <b>{num(session.value.n)}</b>.</p>
      <div class="row">
        <button class="btn dark" onClick={() => { ok(); takeBreak(15 * 60_000); }}>{L('Pertrauka 15 min.', 'Take a 15 min break')}</button>
        <button class="btn" onClick={ok}>{L('Tęsti', 'Continue')}</button>
      </div>
    </Dialog>
  );
}

function Foot() {
  return (
    <footer class="foot">
      <nav aria-label={L('Apie', 'About')}>
        <a href="#/fair">{L('Sąžiningumo patikra', 'Fairness check')}</a><a href="#/cost">{L('Kiek tai kainuotų tikrais pinigais', 'What this would cost in real money')}</a>
        <a href="#/limits">{L('Limitai ir pagalba', 'Limits and help')}</a><a href="#/profile">{L('Profilis ir istorija', 'Profile and history')}</a>
        <button style="text-decoration:underline;min-height:32px" onClick={() => (lang.value = lang.value === 'lt' ? 'en' : 'lt')}>{lang.value === 'lt' ? 'English' : 'Lietuviškai'}</button>
        <button class="only-m" style="text-decoration:underline;min-height:32px" onClick={() => (settings.value = { ...settings.value, theme: settings.value.theme === 'day' ? 'night' : 'day' })}>{settings.value.theme === 'day' ? L('Naktinė tema', 'Night theme') : L('Dieninė tema', 'Day theme')}</button>
      </nav>
      <p>{L('18+. Jei lošimas už pinigus kelia rūpesčių tau ar artimam žmogui:', '18+. If gambling for money worries you or someone close to you:')} <a href="#/limits/help">{L('kur kreiptis pagalbos', 'where to get help')}</a>.</p>
    </footer>
  );
}

export function App() {
  const adult = profile.value.adult;
  if (!adult) return <AgeGate />;
  return (
    <>
      <Top />
      <main>
        {onBreak.value && <div class="panel" style="margin-bottom:14px"><b>{L('Pertrauka', 'On a break')}</b> – {L('statymai grįš po', 'betting returns in')} {clock(limits.value.breakUntil - now.value)}.</div>}
        <View />
      </main>
      <Foot />
      {showWallet.value && <WalletDialog />}
      {due.value && <Reminder />}
      <div class="toasts" role="status">{toasts.value.map((t) => <div key={t.id} class={'toast ' + t.kind}>{t.text}</div>)}</div>
    </>
  );
}
