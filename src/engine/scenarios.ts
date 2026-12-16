/**
 * Cenários em JSON, validados por Zod no carregamento.
 *
 * Um cenário inválido é erro visível — nunca quebra silenciosa.
 * Os JSONs vivem em `src/data/scenarios/` e são importados como módulos.
 */
import { z } from 'zod';
import type { Scenario } from './types';

const effectsSchema = z
  .object({
    containment: z.number().int().min(-100).max(100).optional(),
    evidence: z.number().int().min(-100).max(100).optional(),
    reputation: z.number().int().min(-100).max(100).optional(),
  })
  .strict();

const conditionSchema = z
  .object({
    flag: z.string().min(1).optional(),
    notFlag: z.string().min(1).optional(),
    minEvidence: z.number().int().min(0).max(100).optional(),
    minContainment: z.number().int().min(0).max(100).optional(),
  })
  .strict();

const cardSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(120),
    text: z.string().min(1).max(600),
    costHours: z.number().int().min(1).max(72),
    effects: effectsSchema,
    setsFlags: z.array(z.string().min(1)).optional(),
    condition: conditionSchema.optional(),
    notifyAnpd: z.boolean().optional(),
    notifyHolders: z.boolean().optional(),
    fine: z
      .object({
        aggravating: z.array(z.string().min(1)).optional(),
        mitigating: z.array(z.string().min(1)).optional(),
      })
      .strict()
      .optional(),
    consequence: z.string().min(1).max(600),
    articleRefs: z.array(z.string().min(1)).min(1),
    quality: z.enum(['boa', 'ruim', 'neutra']),
    qualityReason: z.string().min(1).max(400),
  })
  .strict();

const eventSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(120),
    text: z.string().min(1).max(900),
    cards: z.array(cardSchema).min(3).max(4),
  })
  .strict();

export const scenarioSchema = z
  .object({
    id: z.string().min(1),
    atualizado_em: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    title: z.string().min(1).max(120),
    subtitle: z.string().min(1).max(200),
    context: z.string().min(1).max(1200),
    companyName: z.string().min(1).max(120),
    annualRevenueCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    grade: z.enum(['leve', 'media', 'grave']),
    damageDegree: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
    hasGovernanceProgram: z.boolean(),
    events: z.array(eventSchema).min(3).max(8),
    win: z
      .object({
        minContainment: z.number().int().min(0).max(100),
        minEvidence: z.number().int().min(0).max(100),
        requireAnpd: z.boolean(),
        requireHolders: z.boolean(),
        minReputation: z.number().int().min(0).max(100),
      })
      .strict(),
  })
  .strict()
  .superRefine((scenario, ctx) => {
    // Toda carta precisa de consequência e referência legal — já garantido pelo
    // esquema; aqui validamos unicidade de ids (evento e carta).
    const eventIds = new Set<string>();
    for (const event of scenario.events) {
      if (eventIds.has(event.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Evento duplicado: ${event.id}`,
        });
      }
      eventIds.add(event.id);
      const cardIds = new Set<string>();
      for (const card of event.cards) {
        if (cardIds.has(card.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Carta duplicada no evento ${event.id}: ${card.id}`,
          });
        }
        cardIds.add(card.id);
      }
    }
    // Softlock: todo evento precisa de ao menos uma carta incondicional —
    // evento só com cartas condicionais a flag inalcançável trava a partida.
    for (const event of scenario.events) {
      if (!event.cards.some((c) => c.condition === undefined)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Evento ${event.id} sem carta incondicional (risco de softlock).`,
        });
      }
    }
    // Custo total mínimo do caminho mais barato não pode estourar 72h.
    const minTotal = scenario.events.reduce(
      (sum, event) => sum + Math.min(...event.cards.map((c) => c.costHours)),
      0,
    );
    if (minTotal > 72) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Cenário impossível por tempo: o caminho mais barato custa ${minTotal}h (> 72h).`,
      });
    }
  });

export function parseScenario(raw: unknown): Scenario {
  return scenarioSchema.parse(raw);
}

/** Valida um cenário e devolve a lista de problemas (vazio = válido). */
export function validateScenario(raw: unknown): string[] {
  const result = scenarioSchema.safeParse(raw);
  if (result.success) return [];
  return result.error.issues.map(
    (issue) => `${issue.path.join('.')}: ${issue.message}`,
  );
}
