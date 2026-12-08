import { describe, expect, test, vi } from 'vitest';

import type { Aviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import type { Betaltjanst } from '../../src/betalning';
import { Fel } from '../../src/fel';
import { Kundregister } from '../../src/kunder';

function skapaMiljo() {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  const betaltjanst: Betaltjanst = {
    debitera: vi.fn().mockResolvedValue({ referens: 'bet-1' }),
    aterbetala: vi.fn().mockResolvedValue(undefined),
  };
  const aviserare: Aviserare = {
    skicka: vi.fn().mockResolvedValue(undefined),
  };
  const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);
  return { kunder, kund, betaltjanst, aviserare, bestallningar };
}

const foreBryttid = new Date('2026-11-04T10:00:00Z');
const efterBryttid = new Date('2026-11-10T10:00:00Z');

describe('beställningar', () => {
  test('kunden debiteras korrekt belopp och beställningen sparas som BETALD', async () => {
    const { kund, betaltjanst, aviserare, bestallningar } = skapaMiljo();

    const bestallning = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );

    expect(betaltjanst.debitera).toHaveBeenCalledWith(kund.id, 60800);
    expect(bestallning.id).toBe('b-5001');
    expect(bestallning.status).toBe('BETALD');
    expect(bestallning.betalningsreferens).toBe('bet-1');
    expect(aviserare.skicka).toHaveBeenCalledWith(
      kund.id,
      'Tack! 1 st Vegokassen levereras tisdag vecka 46.',
    );
  });

  test('om betaltjänsten inte svarar skapas ingen beställning', async () => {
    const { kund, betaltjanst, aviserare, bestallningar } = skapaMiljo();
    vi.mocked(betaltjanst.debitera).mockRejectedValueOnce(new Fel('BETALTJANST_SVARAR_INTE', 502));

    await expect(
      bestallningar.lagg(
        { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
        foreBryttid,
      ),
    ).rejects.toThrow('BETALTJANST_SVARAR_INTE');

    expect(bestallningar.forKund(kund.id)).toHaveLength(0);
    expect(bestallningar.plocklista('2026-W46')).toHaveLength(0);
    expect(aviserare.skicka).not.toHaveBeenCalled();
  });

  test('avbokning före bryttid sätter status AVBOKAD, återbetalar en gång och är idempotent', async () => {
    const { kund, betaltjanst, aviserare, bestallningar } = skapaMiljo();
    const skapad = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'snabb', antal: 2, vecka: '2026-W46' },
      foreBryttid,
    );

    const avbokad = await bestallningar.avboka(skapad.id, foreBryttid);
    expect(avbokad.status).toBe('AVBOKAD');
    expect(betaltjanst.aterbetala).toHaveBeenCalledTimes(1);
    expect(betaltjanst.aterbetala).toHaveBeenCalledWith('bet-1');

    const avbokadIgen = await bestallningar.avboka(skapad.id, foreBryttid);
    expect(avbokadIgen.status).toBe('AVBOKAD');
    expect(betaltjanst.aterbetala).toHaveBeenCalledTimes(1);
    expect(aviserare.skicka).toHaveBeenCalledWith(kund.id, `Beställning ${skapad.id} är avbokad.`);
  });

  test('avbokning efter bryttid avvisas med BRYTTID_PASSERAD', async () => {
    const { kund, betaltjanst, bestallningar } = skapaMiljo();
    const skapad = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );

    await expect(bestallningar.avboka(skapad.id, efterBryttid)).rejects.toThrow('BRYTTID_PASSERAD');
    expect(betaltjanst.aterbetala).not.toHaveBeenCalled();
  });

  test('VALKOMMEN20 fungerar igen om kundens enda tidigare beställning är avbokad', async () => {
    const { kund, bestallningar } = skapaMiljo();
    const forsta = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'snabb', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );
    await bestallningar.avboka(forsta.id, foreBryttid);

    const andra = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46', rabattkod: 'VALKOMMEN20' },
      foreBryttid,
    );
    expect(andra.rabattOre).toBe(10980);
  });

  test('plocklistan innehåller bara betalda beställningar för vald vecka', async () => {
    const { kund, bestallningar } = skapaMiljo();
    const b1 = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'snabb', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );
    const b2 = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );
    await bestallningar.lagg(
      { kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W47' },
      foreBryttid,
    );
    await bestallningar.avboka(b1.id, foreBryttid);

    const lista = bestallningar.plocklista('2026-W46');
    expect(lista.map((b) => b.id)).toEqual([b2.id]);
  });

  test('okänd beställning ger BESTALLNING_SAKNAS', () => {
    const { bestallningar } = skapaMiljo();
    expect(() => bestallningar.hamta('b-9999')).toThrow('BESTALLNING_SAKNAS');
  });
});
