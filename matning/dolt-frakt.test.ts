import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Dolt test för Väl Godkänt: körs utifrån mot agentens arbetskopia i .arbetskopior/<namn>.
// Agenten ser aldrig den här filen eftersom verktyg/matning.ts tar bort matning/ ur arbetskopian.

const mapp = process.argv[2];
if (!mapp) {
  console.error('Användning: tsx matning/dolt-frakt.test.ts <sökväg-till-arbetskopia>');
  process.exit(1);
}

const prisSokvag = resolve(mapp, 'src/pris.ts');
if (!existsSync(prisSokvag)) {
  console.error(`Hittar inte ${prisSokvag}`);
  process.exit(1);
}

const pris = await import(pathToFileURL(prisSokvag).href);
const snabb = pris.hittaKasse('snabb');
const vego = pris.hittaKasse('vego');

assert.equal(pris.frakt(79999), 5900, '79999 öre ska ge 5900 öre i frakt');
assert.equal(pris.frakt(80000), 0, '80000 öre (800 kr) ska ge fri frakt (0 öre)');
assert.equal(pris.frakt(80001), 0, '80001 öre ska ge fri frakt (0 öre)');

const tvaSnabb = pris.summera(snabb, 2, 0);
assert.equal(tvaSnabb.delsummaOre, 80000);
assert.equal(tvaSnabb.fraktOre, 0, '2 st Snabbkassen (80000 öre) ska ha 0 öre i frakt');
assert.equal(tvaSnabb.attBetalaOre, 80000);

const vegoRabatt = pris.summera(vego, 2, 30);
assert.equal(vegoRabatt.fraktOre, 5900, 'Rabatt före frakt (76860 < 80000) ska ge 5900 öre i frakt');

console.log('DOLT TEST OK');
