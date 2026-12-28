import { L } from './i18n';
import { toast } from './bank';

/** Veikimas be interneto: failus saugo sw.js. Pranešimų neprašoma ir nesiunčiama. Iš disko (file://) nieko daryti nereikia. */
export function offline() {
  if (import.meta.env.DEV || !/^https?:$/.test(location.protocol)) return;
  const m = document.createElement('link'); m.rel = 'manifest'; m.href = './manifestas.webmanifest'; document.head.append(m);
  if (!('serviceWorker' in navigator)) return;
  const go = () => setTimeout(() => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}), 1200); // pirma užsikrauna pats puslapis
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  addEventListener('offline', () => toast(L('Interneto nėra. Žaidimai veikia toliau, tik kambariui dviese reikia ryšio.', 'You are offline. The games keep working; only the two-player room needs a connection.')));
}
