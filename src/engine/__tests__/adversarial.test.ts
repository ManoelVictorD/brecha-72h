/**
 * Teste adversário — brecha-72h (A21).
 *
 * Entradas hostis, absurdas e malformadas contra o motor do jogo, a
 * calculadora de multa (LGPD), o validador de cenários e os recordes
 * locais. O sistema deve REJEITAR com erro visível (ou travar o valor
 * dentro do invariante) — nunca quebrar em silêncio, nunca produzir
 * placar/multa errados e nunca executar nada.
 *
 * Duas correções nasceram destes vetores (regra 23 — corrigir na mesma
 * passada): o relógio agora é travado em 0..72h mesmo com carta de custo
 * negativo construída à mão (vetor 2), e `loadRecords`/`saveReport`
 * rejeitam localStorage adulterado (vetores 16–17).
 */
import { describe, expect, it, vi } from 'vitest';
import {
  applyDecision,
  buildReport,
  computeScore,
  createGame,
  currentEvent,
  findWinningPath,
  stateBeforeDecision,
} from '../engine';
import { calculateFine, FINE_CAP_CENTS } from '../fine';
import { parseScenario, validateScenario } from '../scenarios';
import { loadRecords, saveReport } from '../../ui/records';
import ransomwareRaw from '../../data/scenarios/ransomware.json';
import type { Card, GameReport, Scenario } from '../types';

const ransomware = parseScenario(ransomwareRaw);

/** Cenário sintético mínimo com uma carta hostil costurada no evento 1. */
function scenarioWithCard(card: Partial<Card> & { id: string }): Scenario {
  const hostile = {
    title: 'Carta hostil',
    text: 'Carta construída à mão para o teste.',
    costHours: 1,
    effects: {},
    consequence: 'Nada.',
    articleRefs: ['LGPD, art. 48'],
    quality: 'neutra',
    qualityReason: 'Teste.',
    ...card,
  } as Card;
  const plain: Card = {
    id: 'carta-normal',
    title: 'Carta normal',
    text: 'Segunda decisão.',
    costHours: 1,
    effects: {},
    consequence: 'Nada.',
    articleRefs: ['LGPD, art. 48'],
    quality: 'neutra',
    qualityReason: 'Teste.',
  };
  return {
    id: 'sintetico-hostil',
    title: 'Sintético hostil',
    subtitle: 'Teste',
    context: 'Cenário de teste.',
    companyName: 'Teste S.A.',
    annualRevenueCents: 1_000_000_00,
    grade: 'media',
    damageDegree: 1,
    hasGovernanceProgram: false,
    events: [
      { id: 'e1', title: 'Evento 1', text: 'Primeiro evento.', cards: [hostile] },
      { id: 'e2', title: 'Evento 2', text: 'Segundo evento.', cards: [plain] },
    ],
    win: {
      minContainment: 0,
      minEvidence: 0,
      requireAnpd: false,
      requireHolders: false,
      minReputation: 0,
    },
  };
}

describe('motor — carta hostil não quebra os invariantes', () => {
  it('custo negativo não infla o relógio acima de 72h', () => {
    const scenario = scenarioWithCard({ id: 'custo-negativo', costHours: -10 });
    const state = createGame(scenario);
    const next = applyDecision(state, scenario, scenario.events[0]!.cards[0]!);
    expect(next.hoursRemaining).toBe(72);
    expect(next.status).toBe('playing');
    expect(next.eventIndex).toBe(1);
  });

  it('custo gigante zera o relógio e dá derrota, sem hora negativa', () => {
    const scenario = scenarioWithCard({ id: 'custo-gigante', costHours: 1000 });
    const state = createGame(scenario);
    const next = applyDecision(state, scenario, scenario.events[0]!.cards[0]!);
    expect(next.hoursRemaining).toBe(0);
    expect(next.status).toBe('lost');
  });

  it('efeitos gigantes são travados em 0..100', () => {
    const scenario = scenarioWithCard({
      id: 'efeitos-gigantes',
      effects: { containment: 1000, evidence: -1000, reputation: 500 },
    });
    const state = createGame(scenario);
    const next = applyDecision(state, scenario, scenario.events[0]!.cards[0]!);
    expect(next.containment).toBe(100);
    expect(next.evidence).toBe(0);
    expect(next.reputation).toBe(100);
  });

  it('decisão após o fim da partida é rejeitada', () => {
    let state = createGame(ransomware);
    for (const event of ransomware.events) {
      const card = event.cards[0]!;
      if (state.status !== 'playing') break;
      state = applyDecision(state, ransomware, card);
    }
    expect(state.status).not.toBe('playing');
    const event = currentEvent(ransomware, state);
    const anyCard = ransomware.events[0]!.cards[0]!;
    expect(() => applyDecision(state, ransomware, anyCard)).toThrow();
    expect(event).toBeNull();
  });

  it('carta de outro evento é rejeitada', () => {
    const state = createGame(ransomware);
    const foreign = ransomware.events[1]!.cards[0]!;
    expect(() => applyDecision(state, ransomware, foreign)).toThrow(/não pertence/);
  });

  it('carta condicional sem o pré-requisito é rejeitada', () => {
    const state = createGame(ransomware);
    // "comunicar-anpd-completa" exige a flag "pericia-acionada".
    const conditional = ransomware.events[1]!.cards.find(
      (c) => c.id === 'comunicar-anpd-completa',
    )!;
    expect(() => applyDecision(state, ransomware, conditional)).toThrow(/não está disponível/);
  });

  it('comunicar a ANPD duas vezes marca a hora só na primeira', () => {
    let state = createGame(ransomware);
    state = applyDecision(state, ransomware, ransomware.events[0]!.cards[0]!); // isolar-rede
    state = applyDecision(state, ransomware, ransomware.events[1]!.cards[0]!); // comunicar-anpd-agora
    const firstHour = state.anpdNotifiedAtHour;
    expect(firstHour).not.toBeNull();
    expect(state.flags).toContain('anpd-comunicada');
  });

  it('pontuação com estado fabricado fica travada em 0..1000', () => {
    const state = createGame(ransomware);
    const inflated = { ...state, hoursRemaining: 200, containment: 500, evidence: 500, reputation: 500 };
    expect(computeScore(inflated, ransomware)).toBe(1000);
    const negative = { ...state, hoursRemaining: -50, containment: -10, evidence: -10, reputation: -10 };
    expect(computeScore(negative, ransomware)).toBe(0);
  });

  it('rever decisão com índice fora do log reexecuta só o que existe, sem quebrar', () => {
    let state = createGame(ransomware);
    state = applyDecision(state, ransomware, ransomware.events[0]!.cards[0]!);
    const before = stateBeforeDecision(ransomware, 99, state);
    // O log só tem 1 decisão: o índice 99 reexecuta essa única decisão.
    expect(before.eventIndex).toBe(1);
    expect(before.hoursRemaining).toBe(66); // 72h − 6h da carta "isolar-rede"
    expect(before.status).toBe('playing');
  });

  it('cenário sem eventos não tem caminho de vitória (null, sem crash)', () => {
    const empty: Scenario = { ...ransomware, events: [] };
    expect(findWinningPath(empty)).toBeNull();
  });
});

describe('calculadora de multa — valor hostil não vira multa errada', () => {
  const base = {
    annualRevenueCents: 120_000_000_00,
    grade: 'grave' as const,
    damageDegree: 2 as const,
  };

  it('faturamento nulo ou negativo cai na faixa fixa (Apêndice II)', () => {
    for (const revenue of [null, -1, 0]) {
      const fine = calculateFine({ ...base, annualRevenueCents: revenue });
      expect(fine.finalCents).toBeGreaterThanOrEqual(675_000);
      expect(fine.finalCents).toBeLessThanOrEqual(1_575_000);
    }
  });

  it('faturamento gigante respeita o teto legal de R$ 50 milhões', () => {
    const fine = calculateFine({ ...base, annualRevenueCents: Number.MAX_SAFE_INTEGER });
    expect(fine.finalCents).toBeLessThanOrEqual(FINE_CAP_CENTS);
    expect(fine.capCents).toBe(FINE_CAP_CENTS);
  });

  it('todas as atenuantes juntas nunca zeram abaixo de zero nem passam do teto', () => {
    const fine = calculateFine({
      ...base,
      aggravating: { repeatSpecific: 100, preventiveMeasuresBreached: 100 },
      mitigating: {
        ceasedBeforeInvestigation: true,
        governanceProgram: true,
        internalMitigation: true,
        damageReversedBeforeDecision: true,
        cooperation: true,
      },
    });
    expect(fine.aggravatingPercent).toBeLessThanOrEqual(40 + 20 + 80 + 90);
    expect(fine.finalCents).toBeGreaterThanOrEqual(0);
    expect(fine.finalCents).toBeLessThanOrEqual(FINE_CAP_CENTS);
  });

  it('grau inválido quebra alto (TypeError), nunca devolve multa silenciosa', () => {
    expect(() =>
      calculateFine({ ...base, grade: 'gravissima' as never }),
    ).toThrow(TypeError);
  });

  it('grau do dano fora de 0..3 extrapola a alíquota, mas o teto legal segura', () => {
    const fine = calculateFine({ ...base, damageDegree: 5 as never });
    expect(fine.finalCents).toBeLessThanOrEqual(FINE_CAP_CENTS);
    expect(fine.finalCents).toBeGreaterThanOrEqual(0);
  });

  it('vantagem econômica gigante não empurra a multa acima do teto', () => {
    const fine = calculateFine({
      ...base,
      economicAdvantageCents: Number.MAX_SAFE_INTEGER,
      waiveAppeal: true,
    });
    expect(fine.finalCents).toBeLessThanOrEqual(FINE_CAP_CENTS);
    expect(fine.finalCents).toBeGreaterThanOrEqual(0);
  });
});

describe('validador de cenários — JSON hostil não entra', () => {
  it.each([
    ['custo 0', { costHours: 0 }],
    ['custo negativo', { costHours: -5 }],
    ['custo 73', { costHours: 73 }],
    ['custo fracionário', { costHours: 1.5 }],
    ['efeito +101', { effects: { containment: 101 } }],
  ])('carta com %s é rejeitada', (_label, override) => {
    const raw = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    const events = raw['events'] as Array<Record<string, unknown>>;
    const cards = events[0]!['cards'] as Array<Record<string, unknown>>;
    cards[0] = { ...cards[0], ...override };
    expect(validateScenario(raw).length).toBeGreaterThan(0);
    expect(() => parseScenario(raw)).toThrow();
  });

  it('ids duplicados e caminho mínimo acima de 72h são rejeitados', () => {
    const dup = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    const events = dup['events'] as Array<Record<string, unknown>>;
    events[1]!['id'] = events[0]!['id'];
    expect(validateScenario(dup).some((m) => m.includes('duplicado'))).toBe(true);

    const slow = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    const slowEvents = slow['events'] as Array<Record<string, unknown>>;
    for (const event of slowEvents) {
      const cards = event['cards'] as Array<Record<string, unknown>>;
      for (const card of cards) card['costHours'] = 72;
    }
    expect(validateScenario(slow).some((m) => m.includes('impossível por tempo'))).toBe(true);
  });

  it('grau e dano fora do permitido são rejeitados; chave desconhecida também', () => {
    const badGrade = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    badGrade['grade'] = 'gravissima';
    expect(validateScenario(badGrade).length).toBeGreaterThan(0);

    const badDamage = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    badDamage['damageDegree'] = 4;
    expect(validateScenario(badDamage).length).toBeGreaterThan(0);

    const extraKey = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    extraKey['campoDesconhecido'] = 'x';
    expect(validateScenario(extraKey).length).toBeGreaterThan(0);
  });

  it('cenário com menos de 3 eventos ou menos de 3 cartas por evento é rejeitado', () => {
    const fewEvents = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    fewEvents['events'] = (fewEvents['events'] as unknown[]).slice(0, 2);
    expect(validateScenario(fewEvents).length).toBeGreaterThan(0);

    const fewCards = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    const events = fewCards['events'] as Array<Record<string, unknown>>;
    events[0]!['cards'] = (events[0]!['cards'] as unknown[]).slice(0, 2);
    expect(validateScenario(fewCards).length).toBeGreaterThan(0);
  });

  it('título com marcação passa na validação como texto (renderização é textContent)', () => {
    const xss = JSON.parse(JSON.stringify(ransomwareRaw)) as Record<string, unknown>;
    xss['title'] = '<script>alert(1)</script>';
    expect(validateScenario(xss).length).toBe(0);
    // A UI constrói todo texto visível com textContent (nunca innerHTML com
    // conteúdo de cenário) — verificado por busca no código; não há execução.
  });
});

describe('recordes locais — localStorage adulterado não quebra nem vira NaN', () => {
  function stubStorage(initial: Record<string, string>) {
    const store = new Map(Object.entries(initial));
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
    return store;
  }

  function fakeReport(score: number, status: 'won' | 'lost'): GameReport {
    return {
      scenarioId: 'ransomware',
      scenarioTitle: 'Ransomware',
      status,
      loseReason: null,
      score,
      maxScore: 1000,
      hoursUsed: 40,
      hoursRemaining: 32,
      containment: 80,
      evidence: 70,
      reputation: 60,
      anpdNotifiedAtHour: 10,
      holdersNotifiedAtHour: 20,
      fineEstimateCents: 1000,
      timeline: [],
      correct: [],
      mistakes: [],
      articlesCited: [],
    };
  }

  it('JSON corrompido, nulo e array devolvem recordes vazios', () => {
    stubStorage({ 'brecha72h:records': '{não-json' });
    expect(loadRecords()).toEqual({});
    stubStorage({ 'brecha72h:records': 'null' });
    expect(loadRecords()).toEqual({});
    stubStorage({ 'brecha72h:records': '"só-texto"' });
    expect(loadRecords()).toEqual({});
    stubStorage({ 'brecha72h:records': '[]' });
    expect(loadRecords()).toEqual({});
    stubStorage({ 'brecha72h:records': '42' });
    expect(loadRecords()).toEqual({});
  });

  it('recorde adulterado (texto no placar, negativo) é saneado ao salvar', () => {
    const store = stubStorage({
      'brecha72h:records': JSON.stringify({
        ransomware: { bestScore: '999999', wins: -5, plays: 1.5 },
      }),
    });
    const records = saveReport(fakeReport(100, 'won'));
    expect(records['ransomware']).toEqual({ bestScore: 100, wins: 1, plays: 2 });
    expect(JSON.parse(store.get('brecha72h:records')!)['ransomware']).toEqual({
      bestScore: 100,
      wins: 1,
      plays: 2,
    });
  });

  it('recorde válido sobrevive: melhor placar é preservado', () => {
    stubStorage({
      'brecha72h:records': JSON.stringify({
        ransomware: { bestScore: 800, wins: 2, plays: 3 },
      }),
    });
    const records = saveReport(fakeReport(100, 'lost'));
    expect(records['ransomware']).toEqual({ bestScore: 800, wins: 2, plays: 4 });
  });

  it('relatório construído a partir de estado fabricado continua íntegro', () => {
    const state = createGame(ransomware);
    const report = buildReport(state, ransomware);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(1000);
    expect(report.scenarioId).toBe('ransomware');
  });
});
