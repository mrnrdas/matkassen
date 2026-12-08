import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Räknar testerna per nivå, så att fördelningen i sviten syns.
// Kör: npm run fordelning [-- --tid]

const NIVAER = [
  { namn: 'Enhet', mapp: 'tests/enhet', kommando: 'npm run test:enhet' },
  { namn: 'Integration', mapp: 'tests/integration', kommando: 'npm run test:integration' },
  { namn: 'E2e', mapp: 'tests/e2e', kommando: 'npm run test:e2e' },
];

const visaTid = process.argv.includes('--tid');

function raknaTester(mapp: string): number {
  return readdirSync(mapp)
    .filter((fil) => /\.(test|spec)\.ts$/.test(fil))
    .map((fil) => readFileSync(join(mapp, fil), 'utf8'))
    .reduce((summa, text) => summa + (text.match(/^\s*test\(/gm) ?? []).length, 0);
}

function matTidMs(kommando: string): number {
  const start = Date.now();
  spawnSync(kommando, { shell: true, stdio: 'ignore' });
  return Date.now() - start;
}

const antal = NIVAER.map((niva) => ({
  ...niva,
  tester: raknaTester(niva.mapp),
  tidMs: visaTid ? matTidMs(niva.kommando) : undefined,
}));
const totalt = antal.reduce((summa, niva) => summa + niva.tester, 0);

console.log(visaTid ? 'Nivå          Tester  Andel    Körtid' : 'Nivå          Tester  Andel');
for (const niva of antal) {
  const andel = Math.round((niva.tester / totalt) * 100);
  const tidKolumn =
    niva.tidMs !== undefined ? `  ${(niva.tidMs / 1000).toFixed(2).padStart(6)} s` : '';
  console.log(
    `${niva.namn.padEnd(12)}  ${String(niva.tester).padStart(6)}  ${String(andel).padStart(4)} %${tidKolumn}  ${'█'.repeat(Math.round(andel / 4))}`,
  );
}
console.log(`${'Totalt'.padEnd(12)}  ${String(totalt).padStart(6)}`);
