/**
 * Calculadora de multa da LGPD — estimativa educativa.
 *
 * FONTES VERIFICADAS (2026-12-06):
 * - Lei nº 13.709/2018 (LGPD), art. 52, II: multa simples de até 2% do
 *   faturamento da pessoa jurídica de direito privado, grupo ou conglomerado
 *   no Brasil no último exercício, excluídos os tributos, limitada a
 *   R$ 50.000.000,00 por infração.
 * - Resolução CD/ANPD nº 4, de 24/02/2023 (DOU 27/02/2023): Regulamento de
 *   Dosimetria e Aplicação de Sanções Administrativas. Metodologia em 4 etapas:
 *   Etapa 1 — classificação (leve/média/grave);
 *   Etapa 2 — valor-base = alíquota × (faturamento − tributos), com a alíquota
 *   variando pelo grau e pelo grau do dano (0–3), Apêndice I:
 *     leve  0,08%–0,15% | média 0,13%–0,50% | grave 0,45%–1,50%;
 *   Etapa 3 — valor ajustado = valor-base × (1 + % agravantes − % atenuantes);
 *   Etapa 4 — limites: teto = menor entre 2% do faturamento e R$ 50 milhões;
 *   piso = dobro da vantagem econômica auferida (quando identificável).
 *   Agravantes: reincidência específica +10% (teto 40%), genérica +5%
 *   (teto 20%), descumprimento de medida preventiva +20% por medida
 *   (teto 80%), de medida corretiva +30% por medida (teto 90%).
 *   Atenuantes: cessação antes do procedimento preparatório 75%, até a
 *   instauração 50%, até a decisão de 1ª instância 30%, política de boas
 *   práticas e governança 20%, mecanismos internos de minimização do dano 20%,
 *   reversão/mitigação antes da 1ª instância 20%, após 10%, cooperação e
 *   boa-fé 5%. Desconto de 25% por renúncia ao recurso + pagamento em 20 dias
 *   úteis.
 *   Sem faturamento apurável (Apêndice II): faixas fixas — leve
 *   R$ 1.500–3.500; média R$ 3.000–7.000; grave R$ 6.750–15.750.
 * - Resolução CD/ANPD nº 15/2024 (Regulamento de Comunicação de Incidente de
 *   Segurança): comunicação à ANPD e aos titulares em até 3 dias úteis da
 *   ciência de que o incidente afetou dados pessoais (art. 6º), com
 *   complementação em até 20 dias úteis.
 *
 * SIMPLIFICAÇÃO EDUCATIVA: o Apêndice I traz a alíquota como FAIXA por grau
 * e grau do dano, não um valor único por combinação. Aqui a alíquota é
 * interpolada linearmente dentro da faixa conforme o grau do dano (0→mínimo,
 * 3→máximo). Isso é uma aproximação didática — a ANPD aplica a metodologia
 * completa caso a caso, com ampla defesa. A calculadora NÃO é parecer jurídico.
 *
 * Todos os valores monetários em CENTAVOS inteiros.
 */
import type { DamageDegree, Grade } from './types';

export const FINE_CAP_CENTS = 50_000_000_00; // R$ 50.000.000,00 — LGPD, art. 52, II
export const FINE_MAX_PERCENT_BPS = 200; // 2% do faturamento — LGPD, art. 52, II
export const WAIVE_APPEAL_DISCOUNT_PERCENT = 25; // renúncia recursal + pagamento em 20 dias úteis

/** Faixas de alíquota do Apêndice I (em pontos-base: 1 bp = 0,01%). */
const RATE_BANDS_BPS: Record<Grade, { min: number; max: number }> = {
  leve: { min: 8, max: 15 }, // 0,08% – 0,15%
  media: { min: 13, max: 50 }, // 0,13% – 0,50%
  grave: { min: 45, max: 150 }, // 0,45% – 1,50%
};

/** Faixas fixas do Apêndice II (sem faturamento apurável), em centavos. */
const FIXED_BAND_CENTS: Record<Grade, { min: number; max: number }> = {
  leve: { min: 150_000, max: 350_000 },
  media: { min: 300_000, max: 700_000 },
  grave: { min: 675_000, max: 1_575_000 },
};

export interface AggravatingInput {
  /** Reincidência específica (mesma infração nos últimos 5 anos): +10% cada, teto 40%. */
  repeatSpecific?: number;
  /** Reincidência genérica (qualquer infração LGPD nos últimos 5 anos): +5% cada, teto 20%. */
  repeatGeneric?: number;
  /** Medidas preventivas da ANPD descumpridas: +20% cada, teto 80%. */
  preventiveMeasuresBreached?: number;
  /** Medidas corretivas da ANPD descumpridas: +30% cada, teto 90%. */
  correctiveMeasuresBreached?: number;
}

export interface MitigatingInput {
  /** Cessação voluntária antes do procedimento preparatório: 75%. */
  ceasedBeforeInvestigation?: boolean;
  /** Cessação até a instauração do processo sancionador: 50%. */
  ceasedBeforeProceedings?: boolean;
  /** Cessação até a decisão de 1ª instância: 30%. */
  ceasedBeforeFirstDecision?: boolean;
  /** Política de boas práticas e governança demonstrada: 20%. */
  governanceProgram?: boolean;
  /** Mecanismos internos de minimização do dano demonstrados: 20%. */
  internalMitigation?: boolean;
  /** Reversão/mitigação do dano antes da decisão de 1ª instância: 20%. */
  damageReversedBeforeDecision?: boolean;
  /** Reversão/mitigação do dano após a decisão de 1ª instância: 10%. */
  damageReversedAfterDecision?: boolean;
  /** Cooperação e boa-fé demonstradas no processo: 5%. */
  cooperation?: boolean;
}

export interface FineInput {
  /** Faturamento anual (último exercício, sem tributos), em centavos. null = sem faturamento apurável. */
  annualRevenueCents: number | null;
  grade: Grade;
  damageDegree: DamageDegree;
  aggravating?: AggravatingInput;
  mitigating?: MitigatingInput;
  /** Vantagem econômica auferida com a infração, em centavos (piso = 2×). */
  economicAdvantageCents?: number;
  /** Renúncia ao recurso + pagamento em 20 dias úteis: −25% no valor final. */
  waiveAppeal?: boolean;
}

export interface FineBreakdown {
  /** Alíquota aplicada, em pontos-base. */
  rateBps: number;
  /** Valor-base (Etapa 2), em centavos. */
  baseCents: number;
  /** Percentual total de agravantes aplicado. */
  aggravatingPercent: number;
  /** Percentual total de atenuantes aplicado. */
  mitigatingPercent: number;
  /** Valor ajustado (Etapa 3), em centavos. */
  adjustedCents: number;
  /** Teto legal aplicado (Etapa 4), em centavos. */
  capCents: number;
  /** Piso legal aplicado (2× vantagem), em centavos. 0 quando não há vantagem. */
  floorCents: number;
  /** Desconto por renúncia recursal aplicado (0 ou 25). */
  waiveAppealDiscountPercent: number;
  /** Valor final estimado, em centavos. */
  finalCents: number;
  /** Explicação passo a passo, para exibição no jogo/relatório. */
  steps: string[];
}

/** Alíquota (em pontos-base) interpolada na faixa do grau pelo grau do dano. */
export function rateBpsFor(grade: Grade, damageDegree: DamageDegree): number {
  const band = RATE_BANDS_BPS[grade];
  if (!band) throw new TypeError(`Grau de infração inválido: ${String(grade)}`);
  const degree = Number.isFinite(damageDegree)
    ? Math.max(0, Math.min(3, damageDegree))
    : 0;
  return Math.round(band.min + ((band.max - band.min) * degree) / 3);
}

/** Contagem de agravante: inteira, 0–100; NaN/negativo viram 0. */
function saneCount(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.floor(value)));
}

/** Percentual total de agravantes, respeitando os tetos por tipo. */
export function aggravatingPercent(input: AggravatingInput = {}): number {
  const specific = Math.min(saneCount(input.repeatSpecific) * 10, 40);
  const generic = Math.min(saneCount(input.repeatGeneric) * 5, 20);
  const preventive = Math.min(saneCount(input.preventiveMeasuresBreached) * 20, 80);
  const corrective = Math.min(saneCount(input.correctiveMeasuresBreached) * 30, 90);
  return specific + generic + preventive + corrective;
}

/** Percentual total de atenuantes. A cessação só conta uma vez (a mais favorável). */
export function mitigatingPercent(input: MitigatingInput = {}): number {
  let total = 0;
  if (input.ceasedBeforeInvestigation) total += 75;
  else if (input.ceasedBeforeProceedings) total += 50;
  else if (input.ceasedBeforeFirstDecision) total += 30;
  if (input.governanceProgram) total += 20;
  if (input.internalMitigation) total += 20;
  if (input.damageReversedBeforeDecision) total += 20;
  else if (input.damageReversedAfterDecision) total += 10;
  if (input.cooperation) total += 5;
  return total;
}

export function calculateFine(input: FineInput): FineBreakdown {
  const rateBps = rateBpsFor(input.grade, input.damageDegree);
  const steps: string[] = [];
  const gradeLabel = { leve: 'leve', media: 'média', grave: 'grave' }[input.grade];

  // A21 (passada 4, 11/12/2026): faturamento não-finito (NaN/Infinity) NÃO
  // é faturamento apurável — o `<= 0` antigo era falso para NaN e o NaN
  // propagava até finalCents. Sem faturamento apurável vai para o
  // Apêndice II (faixas fixas), como null/zero/negativo. Em produção o
  // valor vem de cenário validado por Zod (finito); isto é robustez A10.
  // Variável local para o TS estreitar o tipo (number, não null) nos ramos
  // que usam o faturamento — correção 11/12/2026 (TS18047 no build).
  const revenueCents =
    input.annualRevenueCents === null || !Number.isFinite(input.annualRevenueCents)
      ? input.annualRevenueCents
      : Math.min(input.annualRevenueCents, Number.MAX_SAFE_INTEGER);
  const hasRevenue =
    revenueCents !== null && Number.isFinite(revenueCents) && revenueCents > 0;

  let baseCents: number;
  if (!hasRevenue) {
    // Apêndice II — sem faturamento apurável: ponto médio da faixa fixa.
    const band = FIXED_BAND_CENTS[input.grade];
    baseCents = Math.round((band.min + band.max) / 2);
    steps.push(
      `Sem faturamento apurável: valor-base no ponto médio da faixa fixa do Apêndice II ` +
        `para infração ${gradeLabel} (Res. CD/ANPD nº 4/2023).`,
    );
  } else {
    baseCents = Math.floor((revenueCents * rateBps) / 10_000);
    steps.push(
      `Valor-base = ${formatRate(rateBps)} × faturamento (sem tributos) — ` +
        `infração ${gradeLabel}, grau do dano ${input.damageDegree}/3 ` +
        `(Apêndice I da Res. CD/ANPD nº 4/2023).`,
    );
  }

  const agg = aggravatingPercent(input.aggravating);
  const mit = mitigatingPercent(input.mitigating);
  const factor = Math.max(0, 100 + agg - mit);
  const adjustedCents = Math.floor((baseCents * factor) / 100);
  steps.push(
    `Valor ajustado = valor-base × (1 + ${agg}% agravantes − ${mit}% atenuantes) ` +
      `(Etapa 3 da dosimetria).`,
  );

  // Teto de 2% do faturamento (LGPD, art. 52, II). Sem faturamento apurável
  // (null, zero, negativo ou não-finito), o teto é o limite absoluto de
  // R$ 50 milhões: usar o faturamento cru aqui dava teto zero ou NEGATIVO
  // (multa final negativa) para faturamento <= 0. Achado do teste
  // adversário (A21).
  const revenueCapCents = hasRevenue
    ? Math.floor((revenueCents * FINE_MAX_PERCENT_BPS) / 10_000)
    : FINE_CAP_CENTS;
  const capCents = Math.min(revenueCapCents, FINE_CAP_CENTS);
  const advantage = input.economicAdvantageCents;
  const floorCents =
    advantage !== undefined && Number.isFinite(advantage) && advantage > 0
      ? Math.min(advantage * 2, FINE_CAP_CENTS)
      : 0;
  if (floorCents > 0) {
    steps.push(
      `Piso legal: o valor não pode ser inferior ao dobro da vantagem econômica ` +
        `auferida (Res. CD/ANPD nº 4/2023, Etapa 4).`,
    );
  }
  steps.push(
    `Teto legal: menor entre 2% do faturamento e R$ 50 milhões por infração ` +
      `(LGPD, art. 52, II).`,
  );

  let finalCents = Math.min(adjustedCents, capCents);
  finalCents = Math.max(finalCents, Math.min(floorCents, capCents));
  const waiveDiscount = input.waiveAppeal ? WAIVE_APPEAL_DISCOUNT_PERCENT : 0;
  if (waiveDiscount > 0) {
    finalCents = Math.floor((finalCents * (100 - waiveDiscount)) / 100);
    steps.push(
      `Desconto de 25% por renúncia ao recurso e pagamento em 20 dias úteis ` +
        `(Res. CD/ANPD nº 4/2023).`,
    );
  }

  return {
    rateBps,
    baseCents,
    aggravatingPercent: agg,
    mitigatingPercent: mit,
    adjustedCents,
    capCents,
    floorCents,
    waiveAppealDiscountPercent: waiveDiscount,
    finalCents,
    steps,
  };
}

function formatRate(rateBps: number): string {
  return `${(rateBps / 100).toFixed(2).replace('.', ',')}%`;
}

/** Formata centavos como BRL (R$ 1.234,56). */
export function formatBRL(cents: number): string {
  const safe = Number.isFinite(cents) ? cents : 0;
  return (safe / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}
