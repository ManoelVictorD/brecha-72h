// Testes antecipatórios (A109): metamórfico, golden e combinatorial
// sobre a dosimetria da multa (Res. CD/ANPD nº 4/2023) — relações que
// devem valer para qualquer entrada, não só exemplos pontuais.
import { describe, expect, it } from 'vitest';
import { calculateFine, rateBpsFor } from '../src/engine/fine';

describe('antecipatório metamórfico: relações da dosimetria', () => {
  it('dobrar o faturamento dobra o valor-base (antes do teto)', () => {
    const a = calculateFine({ annualRevenueCents: 10_000_000_00, grade: 'media', damageDegree: 1 });
    const b = calculateFine({ annualRevenueCents: 20_000_000_00, grade: 'media', damageDegree: 1 });
    expect(b.baseCents).toBe(a.baseCents * 2);
  });
  it('atenuante nunca aumenta a multa; agravante nunca diminui', () => {
    const base = { annualRevenueCents: 50_000_000_00, grade: 'grave' as const, damageDegree: 2 as const };
    const sem = calculateFine(base).finalCents;
    const comAtenuante = calculateFine({ ...base, mitigating: { governanceProgram: true } }).finalCents;
    const comAgravante = calculateFine({ ...base, aggravating: { repeatSpecific: 1 } }).finalCents;
    expect(comAtenuante).toBeLessThanOrEqual(sem);
    expect(comAgravante).toBeGreaterThanOrEqual(sem);
  });
  it('renúncia recursal reduz exatamente 25% do valor pré-desconto', () => {
    const base = { annualRevenueCents: 30_000_000_00, grade: 'leve' as const, damageDegree: 0 as const };
    const sem = calculateFine(base).finalCents;
    const com = calculateFine({ ...base, waiveAppeal: true }).finalCents;
    expect(com).toBe(Math.floor(sem * 0.75));
  });
});

describe('antecipatório golden: caso fixo de dosimetria', () => {
  it('grave/dano 3, R$ 120 milhões, sem ajustes = 1,50% do faturamento', () => {
    const r = calculateFine({ annualRevenueCents: 120_000_000_00, grade: 'grave', damageDegree: 3 });
    expect(r.rateBps).toBe(150);
    expect(r.baseCents).toBe(1_800_000_00);
    expect(r.finalCents).toBe(1_800_000_00);
  });
});

describe('antecipatório combinatorial: grau × dano monotônico', () => {
  it('alíquota não diminui ao subir dano nem grau', () => {
    const graus = ['leve', 'media', 'grave'] as const;
    for (const g of graus) {
      for (let d = 0; d < 3; d++) {
        expect(rateBpsFor(g, (d + 1) as 1 | 2 | 3)).toBeGreaterThanOrEqual(rateBpsFor(g, d as 0 | 1 | 2));
      }
    }
    for (let d = 0; d <= 3; d++) {
      expect(rateBpsFor('media', d as 0)).toBeGreaterThanOrEqual(rateBpsFor('leve', d as 0));
      expect(rateBpsFor('grave', d as 0)).toBeGreaterThanOrEqual(rateBpsFor('media', d as 0));
    }
  });
});
