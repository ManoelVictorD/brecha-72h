import { describe, expect, it } from 'vitest';
import {
  FINE_CAP_CENTS,
  aggravatingPercent,
  calculateFine,
  formatBRL,
  mitigatingPercent,
  rateBpsFor,
} from '../fine';

describe('alíquota (Apêndice I da Res. CD/ANPD nº 4/2023)', () => {
  it('infração leve, dano 0 = 0,08% (8 pontos-base)', () => {
    expect(rateBpsFor('leve', 0)).toBe(8);
  });

  it('infração leve, dano 3 = 0,15% (15 pontos-base)', () => {
    expect(rateBpsFor('leve', 3)).toBe(15);
  });

  it('infração grave, dano 3 = 1,50% (150 pontos-base)', () => {
    expect(rateBpsFor('grave', 3)).toBe(150);
  });

  it('infração média, dano 2 interpola dentro da faixa 0,13%–0,50%', () => {
    const rate = rateBpsFor('media', 2);
    expect(rate).toBeGreaterThan(13);
    expect(rate).toBeLessThan(50);
  });
});

describe('valor-base e tetos (LGPD, art. 52, II)', () => {
  it('teto de R$ 50 milhões por infração é respeitado', () => {
    // Faturamento de R$ 10 bilhões: 1,5% seriam R$ 150 mi — o teto corta em R$ 50 mi.
    const result = calculateFine({
      annualRevenueCents: 1_000_000_000_000,
      grade: 'grave',
      damageDegree: 3,
    });
    expect(result.finalCents).toBe(FINE_CAP_CENTS);
    expect(result.finalCents).toBe(5_000_000_000);
  });

  it('teto de 2% do faturamento vale quando é menor que R$ 50 milhões', () => {
    // Faturamento de R$ 100 milhões: 2% = R$ 2 mi. Alíquota grave/dano 3 = 1,5% → R$ 1,5 mi.
    const result = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'grave',
      damageDegree: 3,
    });
    expect(result.baseCents).toBe(150_000_000);
    expect(result.capCents).toBe(200_000_000);
    expect(result.finalCents).toBe(150_000_000);
  });

  it('sem faturamento apurável, usa o ponto médio da faixa fixa do Apêndice II', () => {
    const result = calculateFine({
      annualRevenueCents: null,
      grade: 'grave',
      damageDegree: 3,
    });
    // Faixa grave: R$ 6.750–15.750 → ponto médio R$ 11.250,00
    expect(result.baseCents).toBe(1_125_000);
    expect(result.finalCents).toBe(1_125_000);
  });

  it('faturamento NaN/Infinity vira Apêndice II (não NaN no total) — A21 11/12/2026', () => {
    for (const revenue of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const result = calculateFine({
        annualRevenueCents: revenue,
        grade: 'media',
        damageDegree: 1,
      });
      expect(Number.isFinite(result.finalCents)).toBe(true);
      // Ponto médio da faixa fixa média do Apêndice II: (300.000 + 700.000) / 2.
      expect(result.finalCents).toBe(500_000);
    }
  });

  it('piso é o dobro da vantagem econômica auferida', () => {
    // Base pequena, vantagem grande: o piso empurra o valor para cima
    // (teto de 2% do faturamento não limita aqui: R$ 100 mi → teto R$ 2 mi).
    const result = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'leve',
      damageDegree: 0,
      economicAdvantageCents: 500_000_00,
    });
    expect(result.floorCents).toBe(1_000_000_00);
    expect(result.finalCents).toBe(1_000_000_00);
  });
});

describe('agravantes e atenuantes (Etapa 3)', () => {
  it('reincidência específica soma +10% ao valor-base', () => {
    const base = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 0,
    });
    const withRepeat = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 0,
      aggravating: { repeatSpecific: 1 },
    });
    expect(withRepeat.aggravatingPercent).toBe(10);
    expect(withRepeat.finalCents).toBe(
      Math.floor((base.finalCents * 110) / 100),
    );
  });

  it('reincidência específica respeita o teto de 40%', () => {
    expect(aggravatingPercent({ repeatSpecific: 10 })).toBe(40);
  });

  it('programa de governança reduz 20% (atenuante)', () => {
    const plain = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 0,
    });
    const withGov = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 0,
      mitigating: { governanceProgram: true },
    });
    expect(withGov.mitigatingPercent).toBe(20);
    expect(withGov.finalCents).toBe(Math.floor((plain.finalCents * 80) / 100));
  });

  it('cessação conta uma única vez, a mais favorável (75%, não 75+50)', () => {
    expect(
      mitigatingPercent({
        ceasedBeforeInvestigation: true,
        ceasedBeforeProceedings: true,
      }),
    ).toBe(75);
    expect(mitigatingPercent({ ceasedBeforeProceedings: true })).toBe(50);
  });

  it('dosimetria muda o valor na direção certa: agravar sobe, atenuar desce', () => {
    const plain = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'grave',
      damageDegree: 2,
    });
    const worse = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'grave',
      damageDegree: 2,
      aggravating: { repeatSpecific: 1, correctiveMeasuresBreached: 1 },
    });
    const better = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'grave',
      damageDegree: 2,
      mitigating: { governanceProgram: true, internalMitigation: true, cooperation: true },
    });
    expect(worse.finalCents).toBeGreaterThan(plain.finalCents);
    expect(better.finalCents).toBeLessThan(plain.finalCents);
  });

  it('renúncia ao recurso + pagamento em 20 dias úteis dá 25% de desconto', () => {
    const plain = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 1,
    });
    const waived = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 1,
      waiveAppeal: true,
    });
    expect(waived.waiveAppealDiscountPercent).toBe(25);
    expect(waived.finalCents).toBe(Math.floor((plain.finalCents * 75) / 100));
  });
});

describe('saída e formatação', () => {
  it('o breakdown explica cada etapa com a fonte', () => {
    const result = calculateFine({
      annualRevenueCents: 10_000_000_000,
      grade: 'media',
      damageDegree: 1,
      mitigating: { governanceProgram: true },
    });
    expect(result.steps.length).toBeGreaterThanOrEqual(3);
    expect(result.steps.join(' ')).toMatch(/Res\. CD\/ANPD nº 4\/2023/);
    expect(result.steps.join(' ')).toMatch(/art\. 52/);
  });

  it('formatBRL formata centavos em reais', () => {
    expect(formatBRL(1_500_000)).toContain('15.000,00');
    expect(formatBRL(0)).toContain('0,00');
  });
});
