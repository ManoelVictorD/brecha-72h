import { describe, expect, it } from 'vitest';
import { findWinningPath } from '../engine';
import { parseScenario, validateScenario } from '../scenarios';
import bucketRaw from '../../data/scenarios/bucket.json';
import exFuncionarioRaw from '../../data/scenarios/ex-funcionario.json';
import ransomwareRaw from '../../data/scenarios/ransomware.json';

const raws = [
  ['ransomware', ransomwareRaw],
  ['ex-funcionario', exFuncionarioRaw],
  ['bucket', bucketRaw],
] as const;

describe('cenários JSON', () => {
  it('os 3 cenários passam no esquema Zod', () => {
    for (const [name, raw] of raws) {
      expect(validateScenario(raw), `cenário ${name}`).toEqual([]);
      expect(() => parseScenario(raw)).not.toThrow();
    }
  });

  it('ids de cenário são únicos', () => {
    const ids = raws.map(([, raw]) => parseScenario(raw).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('toda carta tem consequência e ao menos uma referência legal', () => {
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      for (const event of scenario.events) {
        for (const card of event.cards) {
          expect(card.consequence.length, `${name}/${card.id}`).toBeGreaterThan(0);
          expect(card.articleRefs.length, `${name}/${card.id}`).toBeGreaterThan(0);
          for (const ref of card.articleRefs) {
            expect(ref, `${name}/${card.id}`).toMatch(/LGPD|ANPD|Res\./);
          }
        }
      }
    }
  });

  it('todo evento tem ao menos uma carta boa e uma carta ruim', () => {
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      for (const event of scenario.events) {
        expect(
          event.cards.some((c) => c.quality === 'boa'),
          `${name}/${event.id} sem carta boa`,
        ).toBe(true);
        expect(
          event.cards.some((c) => c.quality === 'ruim'),
          `${name}/${event.id} sem carta ruim`,
        ).toBe(true);
      }
    }
  });

  it('nenhum cenário é impossível de vencer (existe caminho de vitória)', () => {
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      const path = findWinningPath(scenario);
      expect(path, `cenário ${name} sem caminho de vitória`).not.toBeNull();
      expect(path!.length).toBe(scenario.events.length);
    }
  });

  it('o caminho mais barato de cada cenário cabe nas 72h', () => {
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      const minTotal = scenario.events.reduce(
        (sum, event) => sum + Math.min(...event.cards.map((c) => c.costHours)),
        0,
      );
      expect(minTotal, `cenário ${name}`).toBeLessThanOrEqual(72);
    }
  });

  it('toda carta condicional referencia uma flag que alguma carta marca', () => {
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      const setFlags = new Set<string>();
      for (const event of scenario.events) {
        for (const card of event.cards) {
          for (const flag of card.setsFlags ?? []) setFlags.add(flag);
          if (card.notifyAnpd) setFlags.add('anpd-comunicada');
          if (card.notifyHolders) setFlags.add('titulares-avisados');
        }
      }
      for (const event of scenario.events) {
        for (const card of event.cards) {
          if (card.condition?.flag) {
            expect(setFlags.has(card.condition.flag), `${name}/${card.id}`).toBe(true);
          }
          if (card.condition?.notFlag) {
            expect(setFlags.has(card.condition.notFlag), `${name}/${card.id}`).toBe(
              true,
            );
          }
        }
      }
    }
  });

  it('fatores de dosimetria das cartas usam chaves conhecidas', () => {
    const knownAggravating = new Set([
      'repeat-specific',
      'repeat-generic',
      'preventive-breached',
      'corrective-breached',
    ]);
    const knownMitigating = new Set([
      'governance-program',
      'internal-mitigation',
      'cooperation',
      'damage-reversed',
    ]);
    for (const [name, raw] of raws) {
      const scenario = parseScenario(raw);
      for (const event of scenario.events) {
        for (const card of event.cards) {
          for (const key of card.fine?.aggravating ?? []) {
            expect(knownAggravating.has(key), `${name}/${card.id}: ${key}`).toBe(true);
          }
          for (const key of card.fine?.mitigating ?? []) {
            expect(knownMitigating.has(key), `${name}/${card.id}: ${key}`).toBe(true);
          }
        }
      }
    }
  });
});
