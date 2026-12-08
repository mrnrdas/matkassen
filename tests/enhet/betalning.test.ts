import { describe, expect, test } from 'vitest';

import { SimuleradAviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import { SimuleradBetaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

describe('betalning (deterministisk)', () => {
  test('en beställning blir betald och får en betalningsreferens när felandel är 0', async () => {
    const kunder = new Kundregister();
    const kund = kunder.registrera({
      namn: 'Bo Lind',
      epost: 'bo@example.com',
      postnummer: '12630',
    });
    const bestallningar = new Bestallningar(
      kunder,
      new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 1 }),
      new SimuleradAviserare({ minstMs: 1, mestMs: 2 }),
    );

    const bestallning = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W46' },
      new Date('2026-11-04T10:00:00Z'),
    );

    expect(bestallning.status).toBe('BETALD');
    expect(bestallning.betalningsreferens).toMatch(/^bet-\d+$/);
  });

  test('när felandel är 1 avvisas beställningen med BETALTJANST_SVARAR_INTE', async () => {
    const kunder = new Kundregister();
    const kund = kunder.registrera({
      namn: 'Bo Lind',
      epost: 'bo@example.com',
      postnummer: '12630',
    });
    const bestallningar = new Bestallningar(
      kunder,
      new SimuleradBetaltjanst({ felandel: 1, svarstidMs: 1 }),
      new SimuleradAviserare({ minstMs: 1, mestMs: 2 }),
    );

    await expect(
      bestallningar.lagg(
        { kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W46' },
        new Date('2026-11-04T10:00:00Z'),
      ),
    ).rejects.toThrow('BETALTJANST_SVARAR_INTE');
  });
});
