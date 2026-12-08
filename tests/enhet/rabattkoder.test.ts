import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { rabattprocent } from '../../src/rabattkoder';

describe('rabattkoder', () => {
  test('tom eller utelämnad rabattkod ger 0 procent', () => {
    const nu = new Date('2026-08-01T12:00:00Z');
    expect(rabattprocent(undefined, 0, nu)).toBe(0);
    expect(rabattprocent('', 0, nu)).toBe(0);
  });

  test('rabattkoder trimmas och är skiftlägesokänsliga', () => {
    const nu = new Date('2026-11-04T12:00:00Z');
    expect(rabattprocent('  valkommen20 ', 0, nu)).toBe(20);
    expect(rabattprocent('host10', 2, nu)).toBe(10);
  });

  test('okänd rabattkod avvisas med OKAND_RABATTKOD', () => {
    expect(() => rabattprocent('GRATIS', 0, new Date('2026-11-04T12:00:00Z'))).toThrow(Fel);
    try {
      rabattprocent('GRATIS', 0, new Date('2026-11-04T12:00:00Z'));
    } catch (fel) {
      expect((fel as Fel).kod).toBe('OKAND_RABATTKOD');
      expect((fel as Fel).status).toBe(400);
    }
  });

  test('VALKOMMEN20 gäller bara första beställningen', () => {
    const nu = new Date('2026-11-04T12:00:00Z');
    expect(rabattprocent('VALKOMMEN20', 0, nu)).toBe(20);
    expect(() => rabattprocent('VALKOMMEN20', 1, nu)).toThrow(Fel);
    try {
      rabattprocent('VALKOMMEN20', 1, nu);
    } catch (fel) {
      expect((fel as Fel).kod).toBe('RABATTKOD_BARA_FORSTA');
    }
  });

  test('SOMMAR15 och HOST10 följer sina respektive slutdatum (gränsvärden)', () => {
    expect(rabattprocent('SOMMAR15', 0, new Date('2026-08-31T23:59:59.999Z'))).toBe(15);
    expect(() => rabattprocent('SOMMAR15', 0, new Date('2026-09-01T00:00:00.000Z'))).toThrow(
      'RABATTKOD_UTGANGEN',
    );

    expect(rabattprocent('HOST10', 0, new Date('2026-12-31T23:59:59.999Z'))).toBe(10);
    expect(() => rabattprocent('HOST10', 0, new Date('2027-01-01T00:00:00.000Z'))).toThrow(
      'RABATTKOD_UTGANGEN',
    );
  });
});
