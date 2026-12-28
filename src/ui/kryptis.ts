import { useEffect, useState } from 'preact/hooks';

/** Gulsčias telefonas: ta pati riba kaip gulscias.css. */
export const lying = () => matchMedia('(orientation: landscape) and (max-height: 480px) and (min-width: 560px)').matches;
/** Perskaičiuoja išdėstymą pasukus įrenginį; komponentas lieka tas pats, todėl raundas tęsiasi. */
export function useLayout<T>(read: () => T): T {
  const [v, set] = useState(read);
  useEffect(() => { const f = () => set(read()); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return v;
}
