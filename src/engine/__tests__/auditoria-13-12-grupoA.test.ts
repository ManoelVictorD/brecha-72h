// Regressão auditoria 13/12 (grupo A): hora de comunicação não era
// clampada — cenário fabricado à mão com costHours=-100 registrava
// anpdNotifiedAtHour=-100. Agora a hora registrada é >= 0 (acima de 72
// continua registrada e reprova no evaluateEnd, como antes).
import { describe, expect, it } from 'vitest';
import { applyDecision, createGame } from '../engine';
import type { Card, Scenario } from '../types';

function scenarioWithCard(card: Partial<Card> & { id: string }): Scenario {
  const hostile = {
    title: 'Carta hostil', text: 'Teste.', costHours: 1, effects: {},
    consequence: 'Nada.', articleRefs: ['LGPD, art. 48'],
    quality: 'neutra', qualityReason: 'Teste.', ...card,
  } as Card;
  return {
    id: 'sintetico-13-12', atualizado_em: '2026-12-16', title: 'Sintético', subtitle: 'Teste',
    context: 'Teste.', companyName: 'Teste S.A.',
    annualRevenueCents: 1_000_000_00, grade: 'media', damageDegree: 1,
    hasGovernanceProgram: false,
    events: [{ id: 'e1', title: 'Evento 1', text: 'Primeiro.', cards: [hostile] }],
    win: { minContainment: 0, minEvidence: 0, requireAnpd: true, requireHolders: true, minReputation: 0 },
  };
}

describe('clamp da hora de comunicação (13/12)', () => {
  it('custo -100 com notify registra hora 0, nunca -100', () => {
    const scenario = scenarioWithCard({ id: 'neg', costHours: -100, notifyAnpd: true, notifyHolders: true });
    const next = applyDecision(createGame(scenario), scenario, scenario.events[0]!.cards[0]!);
    expect(next.anpdNotifiedAtHour).toBe(0);
    expect(next.holdersNotifiedAtHour).toBe(0);
  });
  it('custo normal registra a hora real', () => {
    const scenario = scenarioWithCard({ id: 'ok', costHours: 5, notifyAnpd: true });
    const next = applyDecision(createGame(scenario), scenario, scenario.events[0]!.cards[0]!);
    expect(next.anpdNotifiedAtHour).toBe(5);
  });
  it('custo 100 registra hora 100 e perde (atraso não é escondido)', () => {
    const scenario = scenarioWithCard({ id: 'tarde', costHours: 100, notifyAnpd: true, notifyHolders: true });
    const next = applyDecision(createGame(scenario), scenario, scenario.events[0]!.cards[0]!);
    expect(next.anpdNotifiedAtHour).toBe(100);
    expect(next.status).toBe('lost');
  });
});
