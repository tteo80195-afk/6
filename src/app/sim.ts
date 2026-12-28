/**
 * Simuliacijos skaičiuoklė (visi žaidimai atskirame gijos kode) kraunama tik paspaudus „Simuliuoti“: puslapiui ji nereikalinga.
 * Įprastas scenarijus, o ne modulis ar fetch, todėl veikia ir atidarius failą iš disko.
 */
declare global { interface Window { simuliacija?: string } }
let ready: Promise<void> | null = null;
export async function simWorker(): Promise<Worker> {
  if (import.meta.env.DEV) return new (await import('./simworker?worker')).default();
  ready ??= new Promise((ok, bad) => { const s = document.createElement('script'); s.src = './assets/simuliacija.js'; s.onload = () => ok(); s.onerror = () => { s.remove(); ready = null; bad(new Error('simuliacija')); }; document.head.append(s); });
  await ready; const url = URL.createObjectURL(new Blob([window.simuliacija!], { type: 'text/javascript' })), w = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 5000); return w;
}
