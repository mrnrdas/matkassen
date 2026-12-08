import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { fakerSV as faker } from '@faker-js/faker';

import { Bestallningar } from '../src/bestallningar';
import { Kundregister, etikett } from '../src/kunder';

// Deterministisk syntetisk testdatagenerator för Matkassen.
// Kör: npm run testdata -- --seed 202612 --antal 100 [--ut testdata/syntetisk-data.json] [--verifiera]

type SyntetiskKund = {
  tempId: string;
  namn: string;
  epost: string;
  postnummer: string;
  allergier: string[];
  kantfall: string | null;
};

type SyntetiskBestallning = {
  kundTempId: string;
  kasse: 'snabb' | 'vego' | 'familj';
  antal: number;
  vecka: string;
  rabattkod?: string;
  kantfall: string | null;
};

const ALLERGIER = ['laktos', 'gluten', 'nötter', 'skaldjur', 'ägg', 'soja', 'fisk'];
const VECKOR = ['2026-W46', '2026-W47', '2026-W48'] as const;

function lasFlagga(namn: string, standard: string): string {
  const index = process.argv.indexOf(namn);
  if (index === -1 || index + 1 >= process.argv.length) return standard;
  return process.argv[index + 1];
}

const seed = Number(lasFlagga('--seed', '202612'));
const antal = Number(lasFlagga('--antal', '100'));
const utfil = lasFlagga('--ut', 'testdata/syntetisk-data.json');
const verifiera = process.argv.includes('--verifiera');

if (!Number.isInteger(seed) || !Number.isInteger(antal) || antal < 20) {
  console.error(
    'Användning: npm run testdata -- --seed <heltal> --antal <minst 20> [--ut <fil>] [--verifiera]',
  );
  process.exit(1);
}

faker.seed(seed);

function valjViktat<T>(val: Array<{ varde: T; vikt: number }>): T {
  const summa = val.reduce((acc, item) => acc + item.vikt, 0);
  let slump = faker.number.float({ min: 0, max: summa });
  for (const item of val) {
    slump -= item.vikt;
    if (slump <= 0) return item.varde;
  }
  return val[val.length - 1].varde;
}

function giltigtPostnummer(): string {
  const prefix = faker.number.int({ min: 10, max: 19 });
  const suffix = String(faker.number.int({ min: 0, max: 999 })).padStart(3, '0');
  return `${prefix}${suffix}`;
}

function slumpaAllergier(): string[] {
  const antalAllergier = valjViktat([
    { varde: 0, vikt: 65 },
    { varde: 1, vikt: 25 },
    { varde: 2, vikt: 10 },
  ]);
  if (antalAllergier === 0) return [];
  return faker.helpers.arrayElements(ALLERGIER, antalAllergier);
}

const KANTFALL_KUND = [
  'single-word-name',
  'compound-surname',
  'postcode-with-space',
  'out-of-area-postcode',
] as const;

const kunder: SyntetiskKund[] = [];
for (let i = 1; i <= antal; i++) {
  const tempId = `synth-k-${i}`;
  const arKantfall = i % 10 === 0; // 10 % kundkantfall (>= 5 % krav)
  const kantfallTyp = arKantfall ? KANTFALL_KUND[(i / 10 - 1) % KANTFALL_KUND.length] : null;

  let namn = `${faker.person.firstName()} ${faker.person.lastName()}`;
  let postnummer = giltigtPostnummer();
  let allergier = slumpaAllergier();

  if (kantfallTyp === 'single-word-name') {
    namn = faker.person.firstName();
  } else if (kantfallTyp === 'compound-surname') {
    namn = `${faker.person.firstName()} af ${faker.person.lastName()}-${faker.person.lastName()}`;
  } else if (kantfallTyp === 'postcode-with-space') {
    const p = giltigtPostnummer();
    postnummer = `${p.slice(0, 3)} ${p.slice(3)}`;
  } else if (kantfallTyp === 'out-of-area-postcode') {
    postnummer = faker.helpers.arrayElement(['09999', '20000', '90325']);
  }

  if (kantfallTyp === 'compound-surname') {
    allergier = ['laktos', 'gluten'];
  }

  kunder.push({
    tempId,
    namn,
    epost: `synth.${i}.${faker.string.alphanumeric(6).toLowerCase()}@example.test`,
    postnummer,
    allergier,
    kantfall: kantfallTyp,
  });
}

// Generera 1-2 beställningar per kund med relationell integritet
const bestallningar: SyntetiskBestallning[] = [];
for (let i = 0; i < kunder.length; i++) {
  const kund = kunder[i];
  const antalBest = valjViktat([
    { varde: 1, vikt: 75 },
    { varde: 2, vikt: 25 },
  ]);

  for (let nr = 1; nr <= antalBest; nr++) {
    const arOrderKantfall = nr === 1 && i % 20 === 5; // +5 % orderkantfall
    let kasse = valjViktat<'snabb' | 'vego' | 'familj'>([
      { varde: 'snabb', vikt: 30 },
      { varde: 'vego', vikt: 40 },
      { varde: 'familj', vikt: 30 },
    ]);
    let antalKassar = valjViktat([
      { varde: 1, vikt: 50 },
      { varde: 2, vikt: 35 },
      { varde: 3, vikt: 15 },
    ]);
    let rabattkod: string | undefined;
    let kantfall: string | null = null;

    if (arOrderKantfall) {
      kasse = 'snabb';
      antalKassar = 2; // Exakt 80000 öre (fri frakt-gräns)
      kantfall = 'shipping-boundary-80000';
    } else if (nr === 1 && faker.number.float() < 0.25) {
      rabattkod = 'VALKOMMEN20';
    } else if (faker.number.float() < 0.15) {
      rabattkod = 'HOST10';
    }

    bestallningar.push({
      kundTempId: kund.tempId,
      kasse,
      antal: antalKassar,
      vecka: faker.helpers.arrayElement([...VECKOR]),
      rabattkod,
      kantfall,
    });
  }
}

const antalKantfallKund = kunder.filter((k) => k.kantfall !== null).length;
const antalKantfallOrder = bestallningar.filter((b) => b.kantfall !== null).length;
const totalRader = kunder.length + bestallningar.length;
const andelKantfallProcent = Number(
  (((antalKantfallKund + antalKantfallOrder) / totalRader) * 100).toFixed(1),
);

const resultat = {
  meta: {
    seed,
    antalKunder: kunder.length,
    antalBestallningar: bestallningar.length,
    antalKantfallKund,
    antalKantfallOrder,
    andelKantfallProcent,
  },
  kunder,
  bestallningar,
};

mkdirSync(dirname(utfil), { recursive: true });
writeFileSync(utfil, JSON.stringify(resultat, null, 2), 'utf8');
console.log(
  `Genererade ${kunder.length} kunder och ${bestallningar.length} beställningar (seed=${seed}, kantfall=${andelKantfallProcent} %) -> ${utfil}`,
);

if (verifiera) {
  const register = new Kundregister();
  const idKarta = new Map<string, string>();
  const avvikelser: Array<{ typ: string; post: string; detalj: string }> = [];

  for (const k of kunder) {
    try {
      const skapad = register.registrera({
        namn: k.namn,
        epost: k.epost,
        postnummer: k.postnummer,
        allergier: k.allergier,
      });
      idKarta.set(k.tempId, skapad.id);
      try {
        const text = etikett(skapad);
        if (k.kantfall === 'compound-surname' && !text.includes('AF ')) {
          avvikelser.push({
            typ: 'ETIKETT_TRUNCATED_SURNAME',
            post: `${k.tempId} (${k.namn})`,
            detalj: `etikett() gav "${text}" och tappade adelsprefix/mellanled`,
          });
        }
      } catch (err) {
        avvikelser.push({
          typ: 'ETIKETT_CRASH',
          post: `${k.tempId} (${k.namn})`,
          detalj: (err as Error).message,
        });
      }
    } catch (err) {
      avvikelser.push({
        typ: 'KUND_AVVISAD',
        post: `${k.tempId} (kantfall=${k.kantfall}, postnummer="${k.postnummer}")`,
        detalj: (err as Error).message,
      });
    }
  }

  const orderService = new Bestallningar(
    register,
    { async debitera() { return { referens: 'bet-synth' }; }, async aterbetala() {} },
    { async skicka() {} },
  );
  const nu = new Date('2026-11-04T10:00:00Z');
  for (const b of bestallningar) {
    const kundId = idKarta.get(b.kundTempId);
    if (!kundId) continue;
    try {
      const skapad = await orderService.lagg(
        { kundId, kasse: b.kasse, antal: b.antal, vecka: b.vecka, rabattkod: b.rabattkod },
        nu,
      );
      if (b.kantfall === 'shipping-boundary-80000' && skapad.fraktOre !== 0) {
        avvikelser.push({
          typ: 'FRAKT_BOUNDARY_FEL',
          post: b.kundTempId,
          detalj: `fraktOre=${skapad.fraktOre} vid 80000 öre`,
        });
      }
    } catch (err) {
      avvikelser.push({
        typ: 'ORDER_FEL',
        post: `${b.kundTempId} (${b.kantfall ?? 'normal'})`,
        detalj: (err as Error).message,
      });
    }
  }

  console.log(`\nVerifiering klar: ${avvikelser.length} avvikelse(r) hittades.`);
  for (const a of avvikelser.slice(0, 15)) {
    console.log(`- [${a.typ}] ${a.post}: ${a.detalj}`);
  }
}
