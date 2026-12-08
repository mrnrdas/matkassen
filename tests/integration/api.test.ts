import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { startaTestserver, type Testserver } from './hjalp';

// Onsdag 4 november 2026. Vecka 46 går fortfarande att beställa till.
const klocka = () => new Date('2026-11-04T10:00:00Z');

describe('API', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver({ klocka });
  });

  afterAll(async () => {
    await server.stang();
  });

  test('GET /kassar och GET /leveransveckor returnerar kassar och tre kommande veckor', async () => {
    const kassar = await server.anropa('GET', '/kassar');
    expect(kassar.status).toBe(200);
    expect(kassar.svar).toHaveLength(3);

    const veckor = await server.anropa('GET', '/leveransveckor');
    expect(veckor.status).toBe(200);
    expect(veckor.svar).toEqual(['2026-W46', '2026-W47', '2026-W48']);
  });

  test('POST /kunder skapar en kund, avvisar ogiltiga uppgifter och svarar 409 på dubblett', async () => {
    const skapad = await server.anropa('POST', '/kunder', {
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
      allergier: ['nötter'],
    });
    expect(skapad.status).toBe(201);
    expect(skapad.svar.id).toMatch(/^k-\d+$/);

    const hamtad = await server.anropa('GET', `/kunder/${skapad.svar.id}`);
    expect(hamtad.status).toBe(200);
    expect(hamtad.svar.allergier).toEqual(['nötter']);

    const dubblett = await server.anropa('POST', '/kunder', {
      namn: 'Anna Kopia',
      epost: 'ANNA@example.com',
      postnummer: '11455',
    });
    expect(dubblett.status).toBe(409);
    expect(dubblett.svar.fel).toBe('EPOST_FINNS');

    const utanfor = await server.anropa('POST', '/kunder', {
      namn: 'Erik',
      epost: 'erik@example.com',
      postnummer: '90325',
    });
    expect(utanfor.status).toBe(400);
    expect(utanfor.svar.fel).toBe('UTANFOR_LEVERANSOMRADE');

    const saknas = await server.anropa('GET', '/kunder/k-9999');
    expect(saknas.status).toBe(404);
    expect(saknas.svar.fel).toBe('KUND_SAKNAS');
  });

  test('POST /bestallningar skapar betald beställning, avvisar rabattkod andra gången och stöder /plocklista', async () => {
    const kund = await server.anropa('POST', '/kunder', {
      namn: 'Bo Lind',
      epost: 'bo@example.com',
      postnummer: '12630',
    });
    const forsta = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'vego',
      antal: 2,
      vecka: '2026-W46',
      rabattkod: 'VALKOMMEN20',
    });
    expect(forsta.status).toBe(201);
    expect(forsta.svar.status).toBe('BETALD');
    expect(forsta.svar.rabattOre).toBe(21960);
    expect(forsta.svar.fraktOre).toBe(0);
    expect(forsta.svar.attBetalaOre).toBe(87840);

    const andra = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'snabb',
      antal: 1,
      vecka: '2026-W46',
      rabattkod: 'VALKOMMEN20',
    });
    expect(andra.status).toBe(400);
    expect(andra.svar.fel).toBe('RABATTKOD_BARA_FORSTA');

    const plocklista = await server.anropa('GET', '/plocklista?vecka=2026-W46');
    expect(plocklista.status).toBe(200);
    expect(plocklista.svar.some((b: { id: string }) => b.id === forsta.svar.id)).toBe(true);
  });

  test('DELETE /bestallningar/{id} avbokar beställningen, tar bort från plocklista och är idempotent', async () => {
    const kund = await server.anropa('POST', '/kunder', {
      namn: 'Cilla Holm',
      epost: 'cilla@example.com',
      postnummer: '11122',
    });
    const skapad = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'snabb',
      antal: 2,
      vecka: '2026-W47',
    });
    expect(skapad.status).toBe(201);
    expect(skapad.svar.fraktOre).toBe(0);

    const avbokad = await server.anropa('DELETE', `/bestallningar/${skapad.svar.id}`);
    expect(avbokad.status).toBe(200);
    expect(avbokad.svar.status).toBe('AVBOKAD');

    const avbokadIgen = await server.anropa('DELETE', `/bestallningar/${skapad.svar.id}`);
    expect(avbokadIgen.status).toBe(200);
    expect(avbokadIgen.svar.status).toBe('AVBOKAD');

    const plocklista = await server.anropa('GET', '/plocklista?vecka=2026-W47');
    expect(plocklista.svar.some((b: { id: string }) => b.id === skapad.svar.id)).toBe(false);
  });

  test('POST /bestallningar efter bryttid svarar 409 BRYTTID_PASSERAD', async () => {
    const senServer = await startaTestserver({
      klocka: () => new Date('2026-11-10T12:00:00Z'),
    });
    try {
      const kund = await senServer.anropa('POST', '/kunder', {
        namn: 'Dan Ek',
        epost: 'dan@example.com',
        postnummer: '11455',
      });
      const svar = await senServer.anropa('POST', '/bestallningar', {
        kundId: kund.svar.id,
        kasse: 'vego',
        antal: 1,
        vecka: '2026-W46',
      });
      expect(svar.status).toBe(409);
      expect(svar.svar.fel).toBe('BRYTTID_PASSERAD');
    } finally {
      await senServer.stang();
    }
  });

  test('POST /bestallningar svarar 502 när betaltjänsten inte svarar och skapar ingen order', async () => {
    const trasigServer = await startaTestserver({
      klocka,
      betaltjanst: {
        async debitera() {
          throw new Fel('BETALTJANST_SVARAR_INTE', 502);
        },
        async aterbetala() {},
      },
    });
    try {
      const kund = await trasigServer.anropa('POST', '/kunder', {
        namn: 'Eva Berg',
        epost: 'eva@example.com',
        postnummer: '11455',
      });
      const svar = await trasigServer.anropa('POST', '/bestallningar', {
        kundId: kund.svar.id,
        kasse: 'vego',
        antal: 1,
        vecka: '2026-W46',
      });
      expect(svar.status).toBe(502);
      expect(svar.svar.fel).toBe('BETALTJANST_SVARAR_INTE');

      const plocklista = await trasigServer.anropa('GET', '/plocklista?vecka=2026-W46');
      expect(plocklista.svar).toEqual([]);
    } finally {
      await trasigServer.stang();
    }
  });

  test('GET /bestallningar/{id} och okänd sökväg svarar 404 med felkod', async () => {
    const saknadOrder = await server.anropa('GET', '/bestallningar/b-9999');
    expect(saknadOrder.status).toBe(404);
    expect(saknadOrder.svar.fel).toBe('BESTALLNING_SAKNAS');

    const okandSida = await server.anropa('GET', '/finns-inte');
    expect(okandSida.status).toBe(404);
    expect(okandSida.svar.fel).toBe('SIDAN_SAKNAS');
  });
});
