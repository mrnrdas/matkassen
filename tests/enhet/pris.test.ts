import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import {
  KASSAR,
  delsumma,
  frakt,
  hittaKasse,
  momsDel,
  rabatt,
  summera,
} from '../../src/pris';

const snabb = hittaKasse('snabb');
const vego = hittaKasse('vego');
const familj = hittaKasse('familj');

describe('pris', () => {
  test('katalogen innehåller de tre kassarna med rätt priser och portioner', () => {
    expect(KASSAR).toEqual([
      { id: 'snabb', namn: 'Snabbkassen', prisOre: 40000, portioner: 2 },
      { id: 'vego', namn: 'Vegokassen', prisOre: 54900, portioner: 4 },
      { id: 'familj', namn: 'Familjekassen', prisOre: 69900, portioner: 4 },
    ]);
    expect(snabb.namn).toBe('Snabbkassen');
    expect(familj.namn).toBe('Familjekassen');
  });

  test('okänd kasse ger felet OKAND_KASSE', () => {
    expect(() => hittaKasse('lyx')).toThrow(Fel);
    try {
      hittaKasse('lyx');
    } catch (fel) {
      expect(fel).toBeInstanceOf(Fel);
      expect((fel as Fel).kod).toBe('OKAND_KASSE');
      expect((fel as Fel).status).toBe(400);
    }
  });

  test('delsumman är kassens pris gånger antal för 1 till 3 kassar', () => {
    expect(delsumma(snabb, 1)).toBe(40000);
    expect(delsumma(vego, 2)).toBe(109800);
    expect(delsumma(familj, 3)).toBe(209700);
  });

  test('färre än 1, fler än 3 eller icke-heltal avvisas med OGILTIGT_ANTAL', () => {
    for (const ogiltigtAntal of [0, -1, 4, 1.5]) {
      expect(() => delsumma(vego, ogiltigtAntal)).toThrow(Fel);
      try {
        delsumma(vego, ogiltigtAntal);
      } catch (fel) {
        expect((fel as Fel).kod).toBe('OGILTIGT_ANTAL');
        expect((fel as Fel).status).toBe(400);
      }
    }
  });

  test('rabatten beräknas i procent avrundat till närmaste öre', () => {
    expect(rabatt(54900, 0)).toBe(0);
    expect(rabatt(54900, 20)).toBe(10980);
    expect(rabatt(54900, 100)).toBe(54900);
    expect(rabatt(555, 15)).toBe(83);
  });

  test('ogiltig rabattprocent under 0 eller över 100 ger OGILTIG_RABATT', () => {
    for (const ogiltigProcent of [-1, 101]) {
      expect(() => rabatt(54900, ogiltigProcent)).toThrow(Fel);
      try {
        rabatt(54900, ogiltigProcent);
      } catch (fel) {
        expect((fel as Fel).kod).toBe('OGILTIG_RABATT');
        expect((fel as Fel).status).toBe(400);
      }
    }
  });

  test('frakten är 59 kr under 800 kr och fri från och med 800 kr (gränsvärde 80000 öre)', () => {
    expect(frakt(79999)).toBe(5900);
    expect(frakt(80000)).toBe(0);
    expect(frakt(80001)).toBe(0);
  });

  test('momsen motsvarar 12 % inkluderad moms av beloppet att betala', () => {
    // Pris inklusive 12 % moms: moms = belopp * 12 / 112
    expect(momsDel(60800)).toBe(6514);
    expect(momsDel(11200)).toBe(1200);
  });

  test('summera räknar ut delsumma, rabatt före frakt, frakt, att betala och moms', () => {
    // 1 Vegokasse (54900) med 20 % rabatt -> 43920 efter rabatt (< 80000 -> frakt 5900) -> 49820 att betala
    expect(summera(vego, 1, 20)).toEqual({
      delsummaOre: 54900,
      rabattOre: 10980,
      fraktOre: 5900,
      attBetalaOre: 49820,
      momsOre: 5338,
    });

    // 2 Snabbkassar (80000) utan rabatt -> fri frakt -> 80000 att betala
    expect(summera(snabb, 2, 0)).toEqual({
      delsummaOre: 80000,
      rabattOre: 0,
      fraktOre: 0,
      attBetalaOre: 80000,
      momsOre: 8571,
    });

    // 2 Vegokassar (109800) med 30 % rabatt -> 76860 efter rabatt (< 80000 -> frakt 5900 ska läggas till)
    expect(summera(vego, 2, 30)).toEqual({
      delsummaOre: 109800,
      rabattOre: 32940,
      fraktOre: 5900,
      attBetalaOre: 82760,
      momsOre: 8867,
    });
  });
});
