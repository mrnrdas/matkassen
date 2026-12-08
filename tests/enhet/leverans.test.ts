import { describe, expect, test } from 'vitest';

import { arForeBryttid, isoVecka, kommandeVeckor, mandagIVecka } from '../../src/leverans';

describe('leverans', () => {
  test('vecka 46 år 2026 börjar måndag 9 november', () => {
    expect(mandagIVecka('2026-W46').toISOString().slice(0, 10)).toBe('2026-11-09');
  });

  test('ogiltigt veckoformat eller veckonummer ger OGILTIG_VECKA', () => {
    expect(() => mandagIVecka('2026-46')).toThrow('OGILTIG_VECKA');
    expect(() => mandagIVecka('2026-W00')).toThrow('OGILTIG_VECKA');
    expect(() => mandagIVecka('2026-W54')).toThrow('OGILTIG_VECKA');
  });

  test('det går att beställa på fredagen men inte på onsdagen i leveransveckan', () => {
    const fredagenFore = new Date('2026-11-06T12:00:00Z');
    const onsdagenI = new Date('2026-11-11T12:00:00Z');
    expect(arForeBryttid(fredagenFore, '2026-W46')).toBe(true);
    expect(arForeBryttid(onsdagenI, '2026-W46')).toBe(false);
  });

  test('regression (incident 2026-W46): bryttiden följer svensk tid Europe/Stockholm vintertid (CET) och sommartid (CEST)', () => {
    // Vintertid (CET, UTC+1): söndag 8 nov 2026 kl 23:59:59.999 CET = 22:59:59.999Z
    expect(arForeBryttid(new Date('2026-11-08T22:59:59.999Z'), '2026-W46')).toBe(true);
    // Måndag 00:00:00 CET = 23:00:00Z (när plocklistan körs) och incidentens anrop kl 23:03:41Z måste avvisas
    expect(arForeBryttid(new Date('2026-11-08T23:00:00.000Z'), '2026-W46')).toBe(false);
    expect(arForeBryttid(new Date('2026-11-08T23:03:41.000Z'), '2026-W46')).toBe(false);

    // Sommartid (CEST, UTC+2): vecka 25 börjar måndag 15 juni 2026 -> 00:00 CEST = 2026-06-14T22:00:00.000Z
    expect(arForeBryttid(new Date('2026-06-14T21:59:59.999Z'), '2026-W25')).toBe(true);
    expect(arForeBryttid(new Date('2026-06-14T22:00:00.000Z'), '2026-W25')).toBe(false);
  });

  test('isoVecka och kommandeVeckor returnerar närmaste beställningsbara veckor', () => {
    const onsdag = new Date('2026-11-04T10:00:00Z');
    expect(isoVecka(onsdag)).toBe('2026-W45');
    expect(kommandeVeckor(onsdag)).toEqual(['2026-W46', '2026-W47', '2026-W48']);
  });
});
