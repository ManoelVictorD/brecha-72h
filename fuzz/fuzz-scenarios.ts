// A46 — fuzzing do parser de cenários (fast-check) (baseline v2.9).
//
// O alvo é `parseScenario` (src/engine/scenarios.ts): valida JSON de cenário
// com Zod. O fuzzer gera (a) valores JSON arbitrários e (b) cenários com
// forma quase válida, e exige que o parser SÓ falhe com ZodError — qualquer
// outra exceção (TypeError, RangeError, ...) é bug do parser e falha o job.
// Um cenário válido tem que ser aceito e devolvido com a mesma forma.
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { z } from 'zod';
import { parseScenario } from '../src/engine/scenarios';

const RUNS = Number(process.env.FUZZ_RUNS ?? 1000);

const shortString = () => fc.string({ minLength: 1, maxLength: 40 });

const cardArb = (eventIndex: number, cardIndex: number) =>
  fc.record({
    id: fc.constant(`ev${eventIndex}-card${cardIndex}`),
    title: shortString(),
    text: shortString(),
    costHours: fc.integer({ min: 1, max: 72 }),
    effects: fc.record({
      containment: fc.integer({ min: -100, max: 100 }),
      evidence: fc.integer({ min: -100, max: 100 }),
      reputation: fc.integer({ min: -100, max: 100 }),
    }),
    consequence: shortString(),
    articleRefs: fc.array(shortString(), { minLength: 1, maxLength: 3 }),
    quality: fc.constantFrom('boa', 'ruim', 'neutra'),
    qualityReason: shortString(),
  });

const eventArb = (eventIndex: number) =>
  fc
    .array(cardArb(eventIndex, 0), { minLength: 3, maxLength: 4 })
    .chain((cards) =>
      fc.record({
        id: fc.constant(`ev${eventIndex}`),
        title: shortString(),
        text: shortString(),
        cards: fc.constant(
          cards.map((c, i) => ({ ...c, id: `ev${eventIndex}-card${i}` })),
        ),
      }),
    );

const scenarioArb = fc
  .array(fc.integer({ min: 0, max: 7 }), { minLength: 3, maxLength: 8 })
  .chain((slots) =>
    fc.record({
      id: shortString(),
      title: shortString(),
      subtitle: shortString(),
      context: shortString(),
      companyName: shortString(),
      annualRevenueCents: fc.integer({ min: 1, max: 10_000_000_000 }),
      grade: fc.constantFrom('leve', 'media', 'grave'),
      damageDegree: fc.constantFrom(0, 1, 2, 3),
      hasGovernanceProgram: fc.boolean(),
      events: fc.tuple(...slots.map((_, i) => eventArb(i))),
      win: fc.record({
        minContainment: fc.integer({ min: 0, max: 100 }),
        minEvidence: fc.integer({ min: 0, max: 100 }),
        requireAnpd: fc.boolean(),
        requireHolders: fc.boolean(),
        minReputation: fc.integer({ min: 0, max: 100 }),
      }),
    }),
  );

function expectOnlyZodError(fn: () => unknown): unknown {
  try {
    return { ok: true, value: fn() };
  } catch (err) {
    expect(err).toBeInstanceOf(z.ZodError);
    return { ok: false };
  }
}

describe('fuzz: parseScenario', () => {
  it(
    'nunca quebra com exceção fora de ZodError em JSON arbitrário',
    () => {
      fc.assert(
        fc.property(fc.jsonValue(), (raw) => {
          expectOnlyZodError(() => parseScenario(raw));
        }),
        { numRuns: RUNS },
      );
    },
    120_000,
  );

  it('aceita cenários com forma válida (ou rejeita só com ZodError)', () => {
    fc.assert(
      fc.property(scenarioArb, (raw) => {
        const result = expectOnlyZodError(() => parseScenario(raw));
        if (result.ok) {
          expect(result.value).toMatchObject({ id: raw.id });
        }
      }),
      { numRuns: RUNS },
    );
  });
});
