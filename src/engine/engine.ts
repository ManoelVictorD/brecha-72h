/**
 * Motor do jogo Brecha 72h — funções puras, sem DOM/Canvas.
 *
 * Regras centrais:
 * - O relógio começa em 72h. Cada decisão consome horas.
 * - Se o relógio zerar antes do último evento, a partida termina em derrota.
 * - Ao fim dos eventos, a vitória exige contenção e evidência mínimas e as
 *   comunicações obrigatórias (ANPD e titulares, LGPD art. 48; prazo de
 *   3 dias úteis pela Resolução CD/ANPD nº 15/2024, art. 6º).
 * - A pontuação (0–1000) combina tempo restante, contenção, evidência,
 *   reputação e comunicação no prazo.
 */
import { calculateFine } from './fine';
import type {
  Card,
  GameEvent,
  GameReport,
  GameState,
  GameStateSnapshot,
  ReportItem,
  Scenario,
} from './types';

export const TOTAL_HOURS = 72;
export const MAX_SCORE = 1000;

/** Prazo legal de comunicação do incidente: 3 dias úteis ≈ 72h corridas (treino). */
export const ANPD_DEADLINE_HOURS = 72;

export function createGame(scenario: Scenario): GameState {
  return {
    scenarioId: scenario.id,
    hoursRemaining: TOTAL_HOURS,
    containment: 10,
    evidence: 10,
    reputation: 70,
    anpdNotifiedAtHour: null,
    holdersNotifiedAtHour: null,
    eventIndex: 0,
    status: 'playing',
    loseReason: null,
    flags: [],
    aggravating: [],
    mitigating: scenario.hasGovernanceProgram ? ['governance-program'] : [],
    log: [],
  };
}

function clamp0to100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function snapshot(state: GameState): GameStateSnapshot {
  return {
    hoursRemaining: state.hoursRemaining,
    containment: state.containment,
    evidence: state.evidence,
    reputation: state.reputation,
    anpdNotifiedAtHour: state.anpdNotifiedAtHour,
    holdersNotifiedAtHour: state.holdersNotifiedAtHour,
  };
}

/** A carta pode aparecer neste estado? (condições de flag/medidor). */
export function cardIsAvailable(state: GameState, card: Card): boolean {
  const c = card.condition;
  if (!c) return true;
  if (c.flag && !state.flags.includes(c.flag)) return false;
  if (c.notFlag && state.flags.includes(c.notFlag)) return false;
  if (c.minEvidence !== undefined && state.evidence < c.minEvidence) return false;
  if (c.minContainment !== undefined && state.containment < c.minContainment) return false;
  return true;
}

/** Cartas do evento atual que podem ser jogadas agora. */
export function availableCards(state: GameState, event: GameEvent): Card[] {
  return event.cards.filter((card) => cardIsAvailable(state, card));
}

export function currentEvent(scenario: Scenario, state: GameState): GameEvent | null {
  if (state.eventIndex >= scenario.events.length) return null;
  return scenario.events[state.eventIndex] ?? null;
}

function evaluateEnd(scenario: Scenario, state: GameState): void {
  const win = scenario.win;
  const failures: string[] = [];
  if (state.containment < win.minContainment) {
    failures.push(`contenção em ${state.containment}% (mínimo ${win.minContainment}%)`);
  }
  if (state.evidence < win.minEvidence) {
    failures.push(`evidência preservada em ${state.evidence}% (mínimo ${win.minEvidence}%)`);
  }
  // Comunicação DEPOIS da hora 72 não é "no prazo" (auditoria 12/12):
  // registrar a hora real e reprovar o atraso, nunca vencer com ela.
  if (win.requireAnpd && state.anpdNotifiedAtHour === null) {
    failures.push('a ANPD nunca foi comunicada (LGPD, art. 48)');
  } else if (win.requireAnpd && (state.anpdNotifiedAtHour as number) > ANPD_DEADLINE_HOURS) {
    failures.push(
      `a ANPD só foi comunicada na hora ${state.anpdNotifiedAtHour} — depois do prazo de 72h (LGPD, art. 48)`,
    );
  }
  if (win.requireHolders && state.holdersNotifiedAtHour === null) {
    failures.push('os titulares afetados nunca foram comunicados (LGPD, art. 48)');
  } else if (win.requireHolders && (state.holdersNotifiedAtHour as number) > ANPD_DEADLINE_HOURS) {
    failures.push(
      `os titulares só foram comunicados na hora ${state.holdersNotifiedAtHour} — depois do prazo de 72h (LGPD, art. 48)`,
    );
  }
  if (state.reputation < win.minReputation) {
    failures.push(`reputação em ${state.reputation}% (mínimo ${win.minReputation}%)`);
  }
  if (failures.length === 0) {
    state.status = 'won';
    state.loseReason = null;
  } else {
    state.status = 'lost';
    state.loseReason = `A resposta falhou: ${failures.join('; ')}.`;
  }
}

/**
 * Aplica uma decisão e devolve o NOVO estado (o estado de entrada não é mutado).
 * Lança erro se a partida já terminou ou se a carta não está disponível.
 */
export function applyDecision(
  state: GameState,
  scenario: Scenario,
  card: Card,
): GameState {
  if (state.status !== 'playing') {
    throw new Error('A partida já terminou.');
  }
  const event = currentEvent(scenario, state);
  if (!event) throw new Error('Não há evento atual.');
  // Carta canônica do evento (auditoria 12/12): efeitos/custo/notify vêm
  // do cenário, nunca do objeto recebido — carta forjada com id válido e
  // efeitos +100 não vence mais nada.
  const canonical = event.cards.find((c) => c.id === card.id);
  if (!canonical) {
    if (!cardIsAvailable(state, card)) {
      throw new Error(`A carta "${card.title}" não está disponível neste estado.`);
    }
    throw new Error(`A carta "${card.title}" não pertence ao evento atual.`);
  }
  card = canonical;
  if (!cardIsAvailable(state, card)) {
    throw new Error(`A carta "${card.title}" não está disponível neste estado.`);
  }
  if (
    !Number.isFinite(card.costHours) ||
    !Number.isFinite(card.effects.containment ?? 0) ||
    !Number.isFinite(card.effects.evidence ?? 0) ||
    !Number.isFinite(card.effects.reputation ?? 0) ||
    !Number.isFinite(state.hoursRemaining)
  ) {
    throw new Error('Carta ou estado com valores inválidos (NaN/Infinity).');
  }

  const next: GameState = {
    ...state,
    flags: [...state.flags],
    aggravating: [...state.aggravating],
    mitigating: [...state.mitigating],
    log: [...state.log],
  };

  const hourUsed = TOTAL_HOURS - state.hoursRemaining;
  // O relógio é invariante 0..72: carta com custo negativo (só possível
  // construindo a carta à mão — o parseScenario rejeita costHours fora de
  // 1..72) não pode inflar o relógio acima de 72h. Teste adversário A21.
  next.hoursRemaining = Math.max(
    0,
    Math.min(TOTAL_HOURS, state.hoursRemaining - card.costHours),
  );
  next.containment = clamp0to100(
    state.containment + (card.effects.containment ?? 0),
  );
  next.evidence = clamp0to100(state.evidence + (card.effects.evidence ?? 0));
  next.reputation = clamp0to100(state.reputation + (card.effects.reputation ?? 0));

  for (const flag of card.setsFlags ?? []) {
    if (!next.flags.includes(flag)) next.flags.push(flag);
  }
  for (const key of card.fine?.aggravating ?? []) {
    if (!next.aggravating.includes(key)) next.aggravating.push(key);
  }
  for (const key of card.fine?.mitigating ?? []) {
    if (!next.mitigating.includes(key)) next.mitigating.push(key);
  }

  // Hora de comunicação clampada em >= 0 (auditoria 13/12): custo negativo
  // de cenário fabricado à mão não registra notificação na hora -100.
  // Acima de 72 a hora real fica registrada e evaluateEnd reprova o atraso.
  const notifiedAtHour = Math.max(0, hourUsed + card.costHours);
  if (card.notifyAnpd && next.anpdNotifiedAtHour === null) {
    next.anpdNotifiedAtHour = notifiedAtHour;
    if (!next.flags.includes('anpd-comunicada')) next.flags.push('anpd-comunicada');
  }
  if (card.notifyHolders && next.holdersNotifiedAtHour === null) {
    next.holdersNotifiedAtHour = notifiedAtHour;
    if (!next.flags.includes('titulares-avisados')) {
      next.flags.push('titulares-avisados');
    }
  }

  next.log.push({
    hour: hourUsed,
    eventId: event.id,
    eventTitle: event.title,
    cardId: card.id,
    cardTitle: card.title,
    costHours: card.costHours,
    consequence: card.consequence,
    articleRefs: card.articleRefs,
    quality: card.quality,
    qualityReason: card.qualityReason,
    stateAfter: snapshot(next),
  });

  next.eventIndex = state.eventIndex + 1;

  if (next.hoursRemaining <= 0 && next.eventIndex < scenario.events.length) {
    next.hoursRemaining = 0;
    next.status = 'lost';
    next.loseReason =
      'O relógio zerou antes de concluir a resposta: 72 horas se passaram e o ' +
      'incidente ficou sem desfecho. Na prática, a ANPD e os titulares já teriam ' +
      'sido comunicados por terceiros — ou pela imprensa.';
    return next;
  }
  if (next.hoursRemaining <= 0) next.hoursRemaining = 0;

  if (next.eventIndex >= scenario.events.length) {
    evaluateEnd(scenario, next);
  }
  return next;
}

/** Multa estimada (educativa) a partir do estado atual da partida. */
export function estimateFineCents(state: GameState, scenario: Scenario): number {
  const mitigating = {
    governanceProgram: state.mitigating.includes('governance-program'),
    internalMitigation: state.mitigating.includes('internal-mitigation'),
    // Comunicar a ANPD em até 24h é cooperação e boa-fé demonstrada
    // (LGPD, art. 52, §1º, VII; Res. CD/ANPD nº 4/2023, atenuante de 5%),
    // assim como as cartas que marcam cooperação explícita (auditoria, ação
    // jurídica com evidência completa).
    cooperation:
      state.mitigating.includes('cooperation') ||
      (state.anpdNotifiedAtHour !== null &&
        state.anpdNotifiedAtHour >= 0 &&
        state.anpdNotifiedAtHour <= 24),
    // Dano revertido/mitigado antes da decisão: titulares avisados a tempo e
    // incidente contido (atenuante de 20%).
    damageReversedBeforeDecision:
      state.holdersNotifiedAtHour !== null &&
      state.holdersNotifiedAtHour <= ANPD_DEADLINE_HOURS &&
      state.containment >= 60,
  };
  const aggravating = {
    repeatSpecific: state.aggravating.includes('repeat-specific') ? 1 : 0,
    preventiveMeasuresBreached: state.aggravating.includes('preventive-breached')
      ? 1
      : 0,
  };
  return calculateFine({
    annualRevenueCents: scenario.annualRevenueCents,
    grade: scenario.grade,
    damageDegree: scenario.damageDegree,
    aggravating,
    mitigating,
  }).finalCents;
}

/** Pontuação final (0–1000). */
export function computeScore(state: GameState, _scenario: Scenario): number {
  const timePoints = Math.round((finiteOr(state.hoursRemaining, 0) / TOTAL_HOURS) * 250);
  const containmentPoints = Math.round((clamp0to100(state.containment) / 100) * 250);
  const evidencePoints = Math.round((clamp0to100(state.evidence) / 100) * 200);
  const reputationPoints = Math.round((clamp0to100(state.reputation) / 100) * 100);
  let commPoints = 0;
  // Comunicação após 72h não pontua como comunicação no prazo.
  if (state.anpdNotifiedAtHour !== null && state.anpdNotifiedAtHour >= 0 && state.anpdNotifiedAtHour <= ANPD_DEADLINE_HOURS) {
    commPoints += state.anpdNotifiedAtHour <= 24 ? 100 : 60;
  }
  if (state.holdersNotifiedAtHour !== null && state.holdersNotifiedAtHour >= 0 && state.holdersNotifiedAtHour <= ANPD_DEADLINE_HOURS) {
    commPoints += state.holdersNotifiedAtHour <= 24 ? 100 : 60;
  }
  const total =
    timePoints + containmentPoints + evidencePoints + reputationPoints + commPoints;
  return Math.max(0, Math.min(MAX_SCORE, total));
}

export function buildReport(state: GameState, scenario: Scenario): GameReport {
  const correct: ReportItem[] = [];
  const mistakes: ReportItem[] = [];
  const articles: string[] = [];
  for (const entry of state.log) {
    for (const ref of entry.articleRefs) {
      if (!articles.includes(ref)) articles.push(ref);
    }
    const item: ReportItem = {
      hour: entry.hour,
      title: entry.cardTitle,
      detail: entry.qualityReason,
      articleRefs: entry.articleRefs,
    };
    if (entry.quality === 'boa') correct.push(item);
    else if (entry.quality === 'ruim') mistakes.push(item);
  }
  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    status: state.status,
    loseReason: state.loseReason,
    score: computeScore(state, scenario),
    maxScore: MAX_SCORE,
    hoursUsed: TOTAL_HOURS - state.hoursRemaining,
    hoursRemaining: state.hoursRemaining,
    containment: state.containment,
    evidence: state.evidence,
    reputation: state.reputation,
    anpdNotifiedAtHour: state.anpdNotifiedAtHour,
    holdersNotifiedAtHour: state.holdersNotifiedAtHour,
    fineEstimateCents: estimateFineCents(state, scenario),
    timeline: state.log,
    correct,
    mistakes,
    articlesCited: articles,
  };
}

/**
 * Re-simula uma decisão alternativa a partir de um ponto da linha do tempo.
 * Recebe o estado ANTES da decisão `logIndex` e a carta alternativa, e devolve
 * o estado resultante — base do modo "rever decisão".
 */
export function simulateAlternative(
  stateBefore: GameState,
  scenario: Scenario,
  alternativeCard: Card,
): GameState {
  return applyDecision(stateBefore, scenario, alternativeCard);
}

/** Reconstrói o estado do jogo logo antes da decisão de índice `logIndex`. */
export function stateBeforeDecision(
  scenario: Scenario,
  logIndex: number,
  finalState: GameState,
): GameState {
  let state = createGame(scenario);
  for (let i = 0; i < logIndex; i++) {
    const entry = finalState.log[i];
    if (!entry) break;
    const event = scenario.events[state.eventIndex];
    const card = event?.cards.find((c) => c.id === entry.cardId);
    if (!card) break;
    state = applyDecision(state, scenario, card);
  }
  return state;
}

/**
 * Busca em profundidade: existe ao menos um caminho de decisões que vence o
 * cenário? Usado pelos testes de "cenário vencível" e pelo balanceamento.
 */
export function findWinningPath(scenario: Scenario): string[] | null {
  const initial = createGame(scenario);
  const stack: Array<{ state: GameState; path: string[] }> = [
    { state: initial, path: [] },
  ];
  while (stack.length > 0) {
    const { state, path } = stack.pop() as { state: GameState; path: string[] };
    if (state.status === 'won') return path;
    if (state.status === 'lost') continue;
    const event = currentEvent(scenario, state);
    if (!event) continue;
    for (const card of availableCards(state, event)) {
      stack.push({
        state: applyDecision(state, scenario, card),
        path: [...path, card.id],
      });
    }
  }
  return null;
}
