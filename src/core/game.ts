import type { Rng } from './sg1';

export type Text = readonly [lt: string, en: string];

/** Vienas matematinis žaidimo aprašas: juo naudojasi ekranas, tikrinimo puslapis ir simuliacija. */
export interface GameDef<P = any, O = any> {
  id: string;
  name: Text;
  /** Pilna atsitiktinė baigtis iš srauto. */
  play(r: Rng, p: P): O;
  /** Bendra grąža statymo vienetais (0 – pralaimėta). */
  mult(p: P, o: O): number;
  /** Tiksli išmoka vienetais, kai viename raunde yra keli statymai (kitaip floor(statymas × daugiklis)). */
  pay?(p: P, o: O): number;
  /** Tikslus teorinis RTP. */
  rtp(p: P): number;
  /** Nustatymai, kurie tikrinami 10 mln. raundų simuliacija. */
  configs: { key: string; label: Text; p: P }[];
  /** Trumpas baigties aprašas istorijai ir tikrinimui. */
  show(p: P, o: O): Text;
  /** Kas laikoma vienu raundu (rodoma prie RTP). */
  note?: Text;
  /** Tik kortų dalijimas: pinigų grąžos neturi, todėl RTP lentelėse nerodomas. */
  dealOnly?: boolean;
}

export const define = <P, O>(d: GameDef<P, O>) => d;
