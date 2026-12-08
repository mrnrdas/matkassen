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

  test('isoVecka och kommandeVeckor returnerar närmaste beställningsbara veckor', () => {
    const onsdag = new Date('2026-11-04T10:00:00Z');
    expect(isoVecka(onsdag)).toBe('2026-W45');
    expect(kommandeVeckor(onsdag)).toEqual(['2026-W46', '2026-W47', '2026-W48']);
  });
});
