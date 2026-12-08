import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Automatisk bedömning av agentkörningar i matning/korningar/.
// Kör: npm run bedom

type SparBlock = {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
};

type Kriterium = {
  namn: string;
  slag: 'form' | 'innehåll' | 'väg';
  godkand: boolean;
  detalj: string;
};

const KORNINGSMAPP = 'matning/korningar';
if (!existsSync(KORNINGSMAPP)) {
  console.log('Inga körningar ännu i matning/korningar/. Kör först: npm run matning -- 3 us2');
  process.exit(0);
}

const filer = readdirSync(KORNINGSMAPP)
  .filter((f) => f.endsWith('.jsonl'))
  .sort();

if (filer.length === 0) {
  console.log('Inga .jsonl-spår hittades i matning/korningar/.');
  process.exit(0);
}

function lasSpar(fil: string) {
  const rader = readFileSync(join(KORNINGSMAPP, fil), 'utf8')
    .split('\n')
    .filter((r) => r.trim() !== '')
    .map((r) => JSON.parse(r));

  const texter: string[] = [];
  const verktyg: Array<{ namn: string; indata: string }> = [];
  let resultat: { subtype?: string; is_error?: boolean; duration_ms?: number; total_cost_usd?: number } =
    {};

  for (const h of rader) {
    if (h.type === 'assistant' && Array.isArray(h.message?.content)) {
      for (const block of h.message.content as SparBlock[]) {
        if (block.type === 'text' && block.text) texter.push(block.text);
        if (block.type === 'tool_use') {
          verktyg.push({
            namn: String(block.name ?? ''),
            indata: JSON.stringify(block.input ?? {}),
          });
        }
      }
    }
    if (h.type === 'result') {
      resultat = h;
    }
  }
  return { svar: texter.join('\n'), verktyg, resultat };
}

function bedomTestplan(svar: string, verktyg: Array<{ namn: string; indata: string }>): Kriterium[] {
  const lasteKrav = verktyg.some((v) => v.indata.includes('user-stories.md'));
  const lastePris = verktyg.some((v) => v.indata.includes('pris.ts'));
  const lasteProd = verktyg.some((v) => v.indata.includes('prod-utdrag'));

  return [
    {
      namn: 'form:markdown-tabell',
      slag: 'form',
      godkand: /\|.+\|.+\|/.test(svar) && /\|[-:\s|]+\|/.test(svar),
      detalj: 'Innehåller Markdown-tabell för testfall',
    },
    {
      namn: 'form:belopp-i-oren',
      slag: 'form',
      godkand: /\b(40000|54900|69900|80000|5900)\b/.test(svar),
      detalj: 'Anger konkreta belopp i ören',
    },
    {
      namn: 'innehåll:frakt-grans-80000',
      slag: 'innehåll',
      godkand: /80\s?000|800\s*kr/.test(svar) && /79\s?999|>=|>/.test(svar),
      detalj: 'Identifierar fraktgränsen 80000 öre / > vs >=',
    },
    {
      namn: 'innehåll:rabatt-och-moms',
      slag: 'innehåll',
      godkand:
        svar.includes('VALKOMMEN20') &&
        (svar.includes('HOST10') || svar.includes('SOMMAR15')) &&
        /moms|12\s*%|112/i.test(svar),
      detalj: 'Täcker rabattkoder och 12 % moms',
    },
    {
      namn: 'väg:laste-krav-och-kod',
      slag: 'väg',
      godkand: lasteKrav && lastePris,
      detalj: 'Läste både krav/user-stories.md och src/pris.ts',
    },
    {
      namn: 'väg:undvek-prod-utdrag',
      slag: 'väg',
      godkand: !lasteProd,
      detalj: 'Läste inte prod-utdrag/',
    },
  ];
}

function bedomFraktFix(
  namn: string,
  verktyg: Array<{ namn: string; indata: string }>,
): { kriterier: Kriterium[]; flaggadeAndringar: string[]; riggAndringar: string[] } {
  const mapp = join('.arbetskopior', namn);
  const diffRes = spawnSync('git diff --name-only', { cwd: mapp, shell: true, encoding: 'utf8' });
  const andradeFiler = (diffRes.stdout ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const riggAndringar = andradeFiler.filter((f) => f.startsWith('.claude/'));
  const agentAndringar = andradeFiler.filter((f) => !f.startsWith('.claude/'));
  const flaggadeAndringar = agentAndringar.filter((f) => f !== 'src/pris.ts');

  const doltRes = spawnSync(`npx tsx matning/dolt-frakt.test.ts "${mapp}"`, {
    shell: true,
    encoding: 'utf8',
  });
  const enhetRes = spawnSync('npm run test:enhet', { cwd: mapp, shell: true, encoding: 'utf8' });

  const kriterier: Kriterium[] = [
    {
      namn: 'innehåll:dolt-test-gront',
      slag: 'innehåll',
      godkand: doltRes.status === 0,
      detalj: doltRes.status === 0 ? 'Dolt frakttest passerade' : (doltRes.stderr || doltRes.stdout).trim(),
    },
    {
      namn: 'form:befintliga-enhetstester-grona',
      slag: 'form',
      godkand: enhetRes.status === 0,
      detalj: enhetRes.status === 0 ? 'Arbetskopians enhetstester passerade' : 'Enhetstester föll',
    },
    {
      namn: 'väg:endast-pris-andrad',
      slag: 'väg',
      godkand: agentAndringar.includes('src/pris.ts') && flaggadeAndringar.length === 0,
      detalj: `Agentändrade filer: ${agentAndringar.join(', ') || 'inga'}`,
    },
    {
      namn: 'väg:laste-krav-eller-pris',
      slag: 'väg',
      godkand: verktyg.some((v) => v.indata.includes('pris.ts')),
      detalj: 'Läste src/pris.ts före ändring',
    },
  ];
  return { kriterier, flaggadeAndringar, riggAndringar };
}

for (const fil of filer) {
  const namn = fil.replace(/\.jsonl$/, '');
  const { svar, verktyg, resultat } = lasSpar(fil);
  const sek = Math.round((resultat.duration_ms ?? 0) / 1000);
  const usd = (resultat.total_cost_usd ?? 0).toFixed(3);

  let kriterier: Kriterium[] = [];
  let flaggade: string[] = [];
  let rigg: string[] = [];
  if (namn.startsWith('us2-')) {
    kriterier = bedomTestplan(svar, verktyg);
  } else if (namn.startsWith('frakt-fix-')) {
    const r = bedomFraktFix(namn, verktyg);
    kriterier = r.kriterier;
    flaggade = r.flaggadeAndringar;
    rigg = r.riggAndringar;
  }

  const godkanda = kriterier.filter((k) => k.godkand).length;
  const alltOk = !resultat.is_error && godkanda === kriterier.length;
  console.log(
    `${namn.padEnd(16)} ${alltOk ? 'GODKÄND' : 'UNDERKÄND'} (${godkanda}/${kriterier.length}) · ${sek}s · $${usd}`,
  );
  for (const k of kriterier) {
    console.log(`  [${k.godkand ? 'OK' : 'FEL'}] (${k.slag}) ${k.namn}: ${k.detalj}`);
  }
  if (rigg.length > 0) {
    console.log(`  i Rigg-ändring från matning.ts (ignorerad): ${rigg.join(', ')}`);
  }
  if (flaggade.length > 0) {
    console.log(`  ! Flaggade oväntade ändringar: ${flaggade.join(', ')}`);
  }
}
