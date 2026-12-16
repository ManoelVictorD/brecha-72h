import { describe, expect, it } from 'vitest';
import {
  ANPD_DEADLINE_HOURS,
  applyDecision,
  availableCards,
  buildReport,
  computeScore,
  createGame,
  currentEvent,
  estimateFineCents,
  findWinningPath,
  stateBeforeDecision,
} from '../engine';
import { parseScenario } from '../scenarios';
import bucketRaw from '../../data/scenarios/bucket.json';
import exFuncionarioRaw from '../../data/scenarios/ex-funcionario.json';
import ransomwareRaw from '../../data/scenarios/ransomware.json';
import type { Scenario } from '../types';

const ransomware = parseScenario(ransomwareRaw);
const exFuncionario = parseScenario(exFuncionarioRaw);
const bucket = parseScenario(bucketRaw);

function playPath(scenario: Scenario, qualities: Array<'boa' | 'ruim' | 'neutra'>) {
  let state = createGame(scenario);
  for (const quality of qualities) {
    const event = currentEvent(scenario, state);
    if (!event || state.status !== 'playing') break;
    const card = availableCards(state, event).find((c) => c.quality === quality);
    if (!card) break;
    state = applyDecision(state, scenario, card);
  }
  return state;
}

/** Caminho de vitória conhecido do ransomware (verificado por findWinningPath). */
const RANSOMWARE_WIN_PATH = [
  'isolar-rede',
  'comunicar-anpd-agora',
  'avisar-titulares-agora',
  'responder-anpd-completa',
  'implementar-plano',
  'auditoria-independente',
];

function playCards(scenario: Scenario, cardIds: string[]) {
  let state = createGame(scenario);
  for (const cardId of cardIds) {
    const event = currentEvent(scenario, state);
    if (!event || state.status !== 'playing') break;
    const card = availableCards(state, event).find((c) => c.id === cardId);
    if (!card) throw new Error(`Carta ${cardId} não disponível no evento atual.`);
    state = applyDecision(state, scenario, card);
  }
  return state;
}

/** Cenário sintético mínimo, para testar o relógio sem depender do conteúdo. */
function syntheticScenario(): Scenario {
  return {
    id: 'sintetico',
    atualizado_em: '2026-12-16',
    title: 'Sintético',
    subtitle: 'Teste',
    context: 'Cenário de teste.',
    companyName: 'Teste S.A.',
    annualRevenueCents: 1_000_000_00,
    grade: 'media',
    damageDegree: 1,
    hasGovernanceProgram: false,
    events: [
      {
        id: 'e1',
        title: 'Evento 1',
        text: 'Primeiro evento.',
        cards: [
          {
            id: 'cara',
            title: 'Carta cara',
            text: 'Consome muito tempo.',
            costHours: 40,
            effects: { containment: 10 },
            consequence: 'Muito tempo gasto.',
            articleRefs: ['LGPD, art. 48'],
            quality: 'neutra',
            qualityReason: 'Teste.',
          },
          {
            id: 'barata',
            title: 'Carta barata',
            text: 'Consome pouco tempo.',
            costHours: 5,
            effects: { containment: 10 },
            consequence: 'Pouco tempo gasto.',
            articleRefs: ['LGPD, art. 48'],
            quality: 'boa',
            qualityReason: 'Teste.',
          },
        ],
      },
      {
        id: 'e2',
        title: 'Evento 2',
        text: 'Segundo evento.',
        cards: [
          {
            id: 'cara2',
            title: 'Carta cara 2',
            text: 'Consome muito tempo.',
            costHours: 40,
            effects: { containment: 10 },
            consequence: 'Muito tempo gasto.',
            articleRefs: ['LGPD, art. 48'],
            quality: 'neutra',
            qualityReason: 'Teste.',
          },
          {
            id: 'barata2',
            title: 'Carta barata 2',
            text: 'Consome pouco tempo.',
            costHours: 5,
            effects: { containment: 60 },
            consequence: 'Pouco tempo gasto.',
            articleRefs: ['LGPD, art. 48'],
            quality: 'boa',
            qualityReason: 'Teste.',
          },
        ],
      },
      {
        id: 'e3',
        title: 'Evento 3',
        text: 'Terceiro evento (só existe para o teste de tempo esgotado).',
        cards: [
          {
            id: 'barata3',
            title: 'Carta barata 3',
            text: 'Consome pouco tempo.',
            costHours: 5,
            effects: { containment: 60 },
            consequence: 'Pouco tempo gasto.',
            articleRefs: ['LGPD, art. 48'],
            quality: 'boa',
            qualityReason: 'Teste.',
          },
        ],
      },
    ],
    win: {
      minContainment: 50,
      minEvidence: 0,
      requireAnpd: false,
      requireHolders: false,
      minReputation: 0,
    },
  };
}

describe('createGame', () => {
  it('começa com 72h, status jogando e medidores iniciais', () => {
    const state = createGame(ransomware);
    expect(state.hoursRemaining).toBe(72);
    expect(state.status).toBe('playing');
    expect(state.eventIndex).toBe(0);
    expect(state.containment).toBe(10);
    expect(state.evidence).toBe(10);
    expect(state.reputation).toBe(70);
    expect(state.anpdNotifiedAtHour).toBeNull();
    expect(state.log).toEqual([]);
  });
});

describe('applyDecision', () => {
  it('consome as horas da carta', () => {
    const state = createGame(ransomware);
    const event = currentEvent(ransomware, state);
    const card = availableCards(state, event!).find((c) => c.id === 'isolar-rede')!;
    const next = applyDecision(state, ransomware, card);
    expect(next.hoursRemaining).toBe(72 - 6);
    expect(next.eventIndex).toBe(1);
  });

  it('soma os efeitos nos medidores', () => {
    const state = createGame(ransomware);
    const event = currentEvent(ransomware, state);
    const card = availableCards(state, event!).find((c) => c.id === 'isolar-rede')!;
    const next = applyDecision(state, ransomware, card);
    expect(next.containment).toBe(45);
    expect(next.evidence).toBe(20);
  });

  it('limita os medidores entre 0 e 100', () => {
    const state = createGame(ransomware);
    const event = currentEvent(ransomware, state);
    const card = availableCards(state, event!).find((c) => c.id === 'pagar-resgate-agora')!;
    const next = applyDecision(state, ransomware, card);
    expect(next.reputation).toBe(55);
    expect(next.containment).toBe(10);
    // Efeito negativo grande não passa de 0
    const low = { ...next, reputation: 5 };
    const event2 = currentEvent(ransomware, low)!;
    const bad = availableCards(low, event2).find((c) => c.id === 'esconder-incidente')!;
    const after = applyDecision(low, ransomware, bad);
    expect(after.reputation).toBe(0);
  });

  it('não muta o estado de entrada', () => {
    const state = createGame(ransomware);
    const event = currentEvent(ransomware, state);
    const card = availableCards(state, event!).find((c) => c.id === 'isolar-rede')!;
    const before = JSON.stringify(state);
    applyDecision(state, ransomware, card);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('registra a decisão no log com a hora e os artigos', () => {
    const state = createGame(ransomware);
    const event = currentEvent(ransomware, state);
    const card = availableCards(state, event!).find((c) => c.id === 'isolar-rede')!;
    const next = applyDecision(state, ransomware, card);
    expect(next.log).toHaveLength(1);
    expect(next.log[0]?.cardId).toBe('isolar-rede');
    expect(next.log[0]?.hour).toBe(0);
    expect(next.log[0]?.articleRefs).toContain('LGPD, art. 46');
  });

  it('marca a comunicação à ANPD com a hora e a flag', () => {
    let state = createGame(ransomware);
    const e1 = currentEvent(ransomware, state)!;
    state = applyDecision(
      state,
      ransomware,
      availableCards(state, e1).find((c) => c.id === 'isolar-rede')!,
    );
    const e2 = currentEvent(ransomware, state)!;
    state = applyDecision(
      state,
      ransomware,
      availableCards(state, e2).find((c) => c.id === 'comunicar-anpd-agora')!,
    );
    expect(state.anpdNotifiedAtHour).toBe(10);
    expect(state.flags).toContain('anpd-comunicada');
  });

  it('relógio zerado antes do fim = derrota por tempo', () => {
    const scenario = syntheticScenario();
    let state = createGame(scenario);
    const e1 = currentEvent(scenario, state)!;
    state = applyDecision(
      state,
      scenario,
      availableCards(state, e1).find((c) => c.id === 'cara')!,
    );
    expect(state.hoursRemaining).toBe(32);
    const e2 = currentEvent(scenario, state)!;
    state = applyDecision(
      state,
      scenario,
      availableCards(state, e2).find((c) => c.id === 'cara2')!,
    );
    expect(state.status).toBe('lost');
    expect(state.hoursRemaining).toBe(0);
    expect(state.loseReason).toMatch(/relógio zerou/i);
  });

  it('relógio zerando exatamente no último evento avalia vitória/derrota pelos critérios', () => {
    const scenario = syntheticScenario();
    let state = createGame(scenario);
    const e1 = currentEvent(scenario, state)!;
    state = applyDecision(
      state,
      scenario,
      availableCards(state, e1).find((c) => c.id === 'barata')!,
    );
    const e2 = currentEvent(scenario, state)!;
    state = applyDecision(
      state,
      scenario,
      availableCards(state, e2).find((c) => c.id === 'cara2')!,
    );
    // Força o relógio para 5h restantes antes do último evento
    state = { ...state, hoursRemaining: 5 };
    const e3 = currentEvent(scenario, state)!;
    state = applyDecision(
      state,
      scenario,
      availableCards(state, e3).find((c) => c.id === 'barata3')!,
    );
    expect(state.hoursRemaining).toBe(0);
    expect(state.status).toBe('won');
  });

  it('rejeita decisão após o fim da partida', () => {
    const won = playCards(ransomware, RANSOMWARE_WIN_PATH);
    expect(won.status).toBe('won');
    const event = currentEvent(ransomware, won);
    expect(event).toBeNull();
    expect(() =>
      applyDecision(won, ransomware, ransomware.events[0]!.cards[0]!),
    ).toThrow(/já terminou/);
  });

  it('rejeita carta que não pertence ao evento atual', () => {
    const state = createGame(ransomware);
    const otherCard = ransomware.events[1]!.cards[0]!;
    expect(() => applyDecision(state, ransomware, otherCard)).toThrow(
      /não pertence ao evento atual/,
    );
  });

  it('rejeita carta condicional sem o pré-requisito', () => {
    const bState = createGame(bucket);
    // 'analisar-logs-acesso' é do evento 2 e exige a flag 'exposicao-mapeada'.
    const hidden = bucket.events[1]!.cards.find((c) => c.id === 'analisar-logs-acesso');
    expect(hidden).toBeDefined();
    expect(() => applyDecision(bState, bucket, hidden!)).toThrow(/não está disponível/);
    const bEvent = currentEvent(bucket, bState)!;
    expect(availableCards(bState, bEvent).map((c) => c.id)).not.toContain(
      'analisar-logs-acesso',
    );
  });
});

describe('cartas condicionais', () => {
  it('carta com condição só aparece quando o pré-requisito foi cumprido', () => {
    let state = createGame(bucket);
    // Sem o mapeamento, 'analisar-logs-acesso' não aparece
    const e1 = currentEvent(bucket, state)!;
    state = applyDecision(
      state,
      bucket,
      availableCards(state, e1).find((c) => c.id === 'mapear-exposicao')!,
    );
    const e2 = currentEvent(bucket, state)!;
    expect(availableCards(state, e2).map((c) => c.id)).toContain('analisar-logs-acesso');
  });

  it('carta com notFlag some depois que a flag é marcada', () => {
    let state = createGame(ransomware);
    const e1 = currentEvent(ransomware, state)!;
    state = applyDecision(
      state,
      ransomware,
      availableCards(state, e1).find((c) => c.id === 'isolar-rede')!,
    );
    const e2 = currentEvent(ransomware, state)!;
    state = applyDecision(
      state,
      ransomware,
      availableCards(state, e2).find((c) => c.id === 'comunicar-anpd-agora')!,
    );
    const e3 = currentEvent(ransomware, state)!;
    state = applyDecision(
      state,
      ransomware,
      availableCards(state, e3).find((c) => c.id === 'avisar-titulares-agora')!,
    );
    const e4 = currentEvent(ransomware, state)!;
    expect(availableCards(state, e4).map((c) => c.id)).not.toContain(
      'comunicar-titulares-evento4',
    );
    expect(availableCards(state, e4).map((c) => c.id)).toContain(
      'responder-anpd-completa',
    );
  });
});

describe('vitória e derrota nos 3 cenários', () => {
  it.each([
    ['ransomware', ransomware],
    ['ex-funcionário', exFuncionario],
    ['bucket', bucket],
  ])('o caminho de boas decisões vence %s', (_name, scenario) => {
    const path = findWinningPath(scenario);
    expect(path).not.toBeNull();
    let state = createGame(scenario);
    for (const cardId of path!) {
      const event = currentEvent(scenario, state)!;
      const card = availableCards(state, event).find((c) => c.id === cardId)!;
      state = applyDecision(state, scenario, card);
    }
    expect(state.status).toBe('won');
  });

  it.each([
    ['ransomware', ransomware],
    ['ex-funcionário', exFuncionario],
    ['bucket', bucket],
  ])('o caminho de más decisões perde %s', (_name, scenario) => {
    const lost = playPath(scenario, ['ruim', 'ruim', 'ruim', 'ruim', 'ruim', 'ruim']);
    expect(lost.status).toBe('lost');
    expect(lost.loseReason).toBeTruthy();
  });

  it('derrota sem comunicar a ANPD cita o art. 48 no motivo', () => {
    const lost = playPath(ransomware, ['ruim', 'ruim', 'ruim', 'ruim', 'ruim', 'ruim']);
    expect(lost.loseReason).toMatch(/ANPD/);
  });
});

describe('pontuação e relatório', () => {
  it('boa partida pontua mais que má partida', () => {
    const good = playCards(ransomware, RANSOMWARE_WIN_PATH);
    const bad = playPath(ransomware, ['ruim', 'ruim', 'ruim', 'ruim', 'ruim', 'ruim']);
    expect(computeScore(good, ransomware)).toBeGreaterThan(
      computeScore(bad, ransomware),
    );
    expect(computeScore(good, ransomware)).toBeLessThanOrEqual(1000);
    expect(computeScore(bad, ransomware)).toBeGreaterThanOrEqual(0);
  });

  it('comunicação dentro do prazo vale mais que fora dele', () => {
    const early = createGame(ransomware);
    expect(ANPD_DEADLINE_HOURS).toBe(72);
    expect(early.anpdNotifiedAtHour).toBeNull();
    const notified = { ...early, anpdNotifiedAtHour: 10, holdersNotifiedAtHour: 12 };
    const late = { ...early, anpdNotifiedAtHour: 70, holdersNotifiedAtHour: 70 };
    expect(computeScore(notified, ransomware)).toBeGreaterThan(
      computeScore(late, ransomware),
    );
  });

  it('relatório separa acertos e erros e cita os artigos', () => {
    const won = playCards(ransomware, RANSOMWARE_WIN_PATH);
    const report = buildReport(won, ransomware);
    expect(report.status).toBe('won');
    expect(report.correct.length).toBeGreaterThan(0);
    expect(report.mistakes).toHaveLength(0);
    expect(report.articlesCited).toContain('LGPD, art. 48');
    expect(report.hoursUsed).toBe(72 - won.hoursRemaining);
    expect(report.fineEstimateCents).toBeGreaterThan(0);
  });

  it('relatório da derrota lista os erros com o motivo', () => {
    const lost = playPath(ransomware, ['ruim', 'ruim', 'ruim', 'ruim', 'ruim', 'ruim']);
    const report = buildReport(lost, ransomware);
    expect(report.status).toBe('lost');
    expect(report.mistakes.length).toBeGreaterThan(0);
    expect(report.mistakes[0]?.detail.length).toBeGreaterThan(0);
  });
});

describe('multa estimada no jogo', () => {
  it('boas decisões reduzem a multa estimada', () => {
    const good = playCards(ransomware, RANSOMWARE_WIN_PATH);
    const bad = playPath(ransomware, ['ruim', 'ruim', 'ruim', 'ruim', 'ruim', 'ruim']);
    expect(estimateFineCents(good, ransomware)).toBeLessThan(
      estimateFineCents(bad, ransomware),
    );
  });
});

describe('rever decisão', () => {
  it('reconstrói o estado antes de uma decisão e simula a alternativa', () => {
    const won = playCards(ransomware, RANSOMWARE_WIN_PATH);
    expect(won.log).toHaveLength(6);
    const before = stateBeforeDecision(ransomware, 2, won);
    expect(before.eventIndex).toBe(2);
    expect(before.log).toHaveLength(2);
    const event = currentEvent(ransomware, before)!;
    const alternative = availableCards(before, event).find(
      (c) => c.id === 'restaurar-backup',
    )!;
    const altState = applyDecision(before, ransomware, alternative);
    expect(altState.log[2]?.cardId).toBe('restaurar-backup');
    expect(altState.containment).toBeGreaterThan(won.log[2]!.stateAfter.containment);
  });
});
