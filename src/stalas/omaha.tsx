import { L } from '../app/i18n';
import { Intro, type Row } from '../ui/first';

/** Pirmo karto eilutė, taisyklė ir pavyzdys Omahai. Skaičius tikrina tests/omaha.test.ts. */
export const OMAHA: Row = [
  ['Gausi keturias kortas, žaisi lygiai dviem. Varžovai – botai.', 'You get four cards and use exactly two. Opponents are bots.'],
  ['Ranką sudaro lygiai dvi tavo ir trys bendros kortos, o kelti galima tik iki banko dydžio.', 'A hand is exactly two of your cards and three shared ones; a raise can be no bigger than the pot.'],
  ['Blindai 5 ir 10: pirmas keliantis moka 10, banke būtų 25, tad kelti gali iki 35.', 'Blinds 5 and 10: calling 10 makes the pot 25, so the first raise can go up to 35.'],
];
export const OmahaRules = () => <>
  <Intro row={OMAHA} />
  <p>{L('Gauni keturias kortas, ant stalo atverčiamos penkios. Laimi geriausia penkių kortų ranka arba tas, kuris lieka, kai visi kiti numeta.', 'You get four cards of your own and five shared cards are dealt on the table. The best five-card hand wins, or the last player left when everyone else folds.')}</p>
  <ul>
    <li>{L('Keturios tavo širdys ir dvi širdys lentoje – ne spalva: žaidi tik dviem savo kortomis, tad lentoje reikia trijų.', 'Four hearts of your own and two on the board are not a flush: only two of yours play, so the board needs three.')}</li>
    <li>{L('Lentoje keturi karaliai – tau tai tik trys karaliai ir dvi tavo kortos.', 'Four kings on the board give you only three kings and two of your own cards.')}</li>
  </ul>
</>;
