import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { Kundregister, arILeveransomrade, etikett } from '../../src/kunder';

describe('kunder', () => {
  test('en ny kund får ett kundnummer och e-post normaliseras till gemener', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: '  Anna Svensson ',
      epost: ' Anna@Example.COM ',
      postnummer: '11455',
      allergier: ['laktos'],
    });
    expect(kund.id).toBe('k-1001');
    expect(kund.namn).toBe('Anna Svensson');
    expect(kund.epost).toBe('anna@example.com');
    expect(kund.allergier).toEqual(['laktos']);
    expect(register.antal()).toBe(1);
    expect(register.hamta('k-1001')).toEqual(kund);
  });

  test('etiketten visar initial, efternamn och postnummer', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(etikett(kund)).toBe('A. SVENSSON, 11455');
  });

  test('etiketten hanterar enkelnamn och sammansatta efternamn utan att krascha', () => {
    const register = new Kundregister();
    const enkel = register.registrera({
      namn: 'Rasmus',
      epost: 'rasmus@example.test',
      postnummer: '114 55',
    });
    const sammansatt = register.registrera({
      namn: 'Gun af Lundström',
      epost: 'gun@example.test',
      postnummer: '17161',
    });
    expect(enkel.postnummer).toBe('11455');
    expect(etikett(enkel)).toBe('RASMUS, 11455');
    expect(etikett(sammansatt)).toBe('G. AF LUNDSTRÖM, 17161');
  });

  test('ogiltiga kunduppgifter avvisas med rätt felkod', () => {
    const register = new Kundregister();
    expect(() =>
      register.registrera({ namn: '   ', epost: 'a@b.se', postnummer: '11455' }),
    ).toThrow('NAMN_SAKNAS');
    expect(() =>
      register.registrera({ namn: 'Anna', epost: 'anna.example.com', postnummer: '11455' }),
    ).toThrow('OGILTIG_EPOST');
    expect(() =>
      register.registrera({ namn: 'Anna', epost: 'a@b.se', postnummer: '1145' }),
    ).toThrow('OGILTIGT_POSTNUMMER');
    expect(() =>
      register.registrera({ namn: 'Anna', epost: 'a@b.se', postnummer: '90325' }),
    ).toThrow('UTANFOR_LEVERANSOMRADE');
  });

  test('leveransområdets gränsvärden är postnummer som börjar på 10 till 19', () => {
    expect(arILeveransomrade('09999')).toBe(false);
    expect(arILeveransomrade('10000')).toBe(true);
    expect(arILeveransomrade('19999')).toBe(true);
    expect(arILeveransomrade('20000')).toBe(false);
  });

  test('dubblett av e-postadress ger EPOST_FINNS med HTTP-status 409', () => {
    const register = new Kundregister();
    register.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });

    try {
      register.registrera({
        namn: 'Annan Anna',
        epost: 'ANNA@example.com',
        postnummer: '12630',
      });
      expect.unreachable('Förväntade EPOST_FINNS');
    } catch (fel) {
      expect(fel).toBeInstanceOf(Fel);
      expect((fel as Fel).kod).toBe('EPOST_FINNS');
      expect((fel as Fel).status).toBe(409);
    }
  });

  test('okänd kund ger KUND_SAKNAS', () => {
    const register = new Kundregister();
    expect(() => register.hamta('k-9999')).toThrow('KUND_SAKNAS');
  });
});
