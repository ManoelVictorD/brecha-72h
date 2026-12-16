/**
 * Tipos do motor do jogo Brecha 72h.
 *
 * O motor é puro: nenhuma dependência de DOM, Canvas ou navegador.
 * Toda decisão é `applyDecision(estado, carta) -> novoEstado`.
 *
 * Valores de dinheiro sempre em CENTAVOS inteiros (nunca float para R$).
 */

export type Grade = 'leve' | 'media' | 'grave';

/** Grau do dano, escala de 0 a 3 (Apêndice I da Resolução CD/ANPD nº 4/2023). */
export type DamageDegree = 0 | 1 | 2 | 3;

/** Efeitos de uma carta sobre os medidores do jogo (0–100). */
export interface Effects {
  /** Contenção do incidente (isolar, cortar acesso, parar o vazamento). */
  containment?: number;
  /** Preservação de evidência (logs, imagens forenses, cadeia de custódia). */
  evidence?: number;
  /** Reputação/confiança dos titulares e do mercado. */
  reputation?: number;
}

/** Condição para uma carta aparecer em um evento. */
export interface CardCondition {
  /** A carta só aparece se esta flag tiver sido marcada por uma decisão anterior. */
  flag?: string;
  /** A carta só aparece se esta flag NÃO tiver sido marcada. */
  notFlag?: string;
  /** Evidência mínima atual para a carta aparecer. */
  minEvidence?: number;
  /** Contenção mínima atual para a carta aparecer. */
  minContainment?: number;
}

/** Qualidade pedagógica da carta (para o relatório final de acertos/erros). */
export type CardQuality = 'boa' | 'ruim' | 'neutra';

export interface Card {
  id: string;
  title: string;
  /** O que a opção propõe, em linguagem de decisão real. */
  text: string;
  /** Horas do relógio de 72h consumidas pela decisão. */
  costHours: number;
  effects: Effects;
  /** Flags marcadas quando a carta é jogada (desbloqueiam cartas condicionais). */
  setsFlags?: string[];
  /** Condição de aparição da carta. */
  condition?: CardCondition;
  /** A decisão comunica o incidente à ANPD (LGPD, art. 48). */
  notifyAnpd?: boolean;
  /** A decisão comunica o incidente aos titulares afetados (LGPD, art. 48). */
  notifyHolders?: boolean;
  /** Fatores de dosimetria que a decisão adiciona (Resolução CD/ANPD nº 4/2023). */
  fine?: {
    aggravating?: string[];
    mitigating?: string[];
  };
  /** O que acontece depois que a carta é jogada (narrativa da consequência). */
  consequence: string;
  /** Referências legais citadas pela carta (ex.: "LGPD, art. 48"). */
  articleRefs: string[];
  quality: CardQuality;
  /** Por que a carta é boa/ruim — aparece no relatório final. */
  qualityReason: string;
}

export interface GameEvent {
  id: string;
  title: string;
  /** Narrativa do momento (o que está acontecendo agora). */
  text: string;
  cards: Card[];
}

export interface WinCriteria {
  minContainment: number;
  minEvidence: number;
  requireAnpd: boolean;
  requireHolders: boolean;
  minReputation: number;
}

export interface Scenario {
  /** Frescor: revisao do conteudo legal (onda 6); teste falha apos 180 dias. */
  atualizado_em: string;
  id: string;
  title: string;
  subtitle: string;
  /** Contexto da empresa e do incidente. */
  context: string;
  companyName: string;
  /** Faturamento anual da empresa em centavos (base da multa, LGPD art. 52, II). */
  annualRevenueCents: number;
  /** Classificação da infração (Resolução CD/ANPD nº 4/2023, Etapa 1). */
  grade: Grade;
  /** Grau do dano, 0–3 (Apêndice I). */
  damageDegree: DamageDegree;
  /** A empresa já tinha programa de governança em privacidade (atenuante, art. 52, §1º, IX). */
  hasGovernanceProgram: boolean;
  events: GameEvent[];
  win: WinCriteria;
}

export interface LogEntry {
  /** Horas já gastas quando a decisão foi tomada (0–72). */
  hour: number;
  eventId: string;
  eventTitle: string;
  cardId: string;
  cardTitle: string;
  costHours: number;
  consequence: string;
  articleRefs: string[];
  quality: CardQuality;
  qualityReason: string;
  /** Foto do estado logo após a decisão (para o modo "rever decisão"). */
  stateAfter: GameStateSnapshot;
}

export interface GameStateSnapshot {
  hoursRemaining: number;
  containment: number;
  evidence: number;
  reputation: number;
  anpdNotifiedAtHour: number | null;
  holdersNotifiedAtHour: number | null;
}

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GameState extends GameStateSnapshot {
  scenarioId: string;
  eventIndex: number;
  status: GameStatus;
  loseReason: string | null;
  /** Flags marcadas pelas decisões (desbloqueiam cartas condicionais). */
  flags: string[];
  /** Chaves de agravantes acumuladas (ver fine.ts). */
  aggravating: string[];
  /** Chaves de atenuantes acumuladas (ver fine.ts). */
  mitigating: string[];
  log: LogEntry[];
}

export interface ReportItem {
  hour: number;
  title: string;
  detail: string;
  articleRefs: string[];
}

export interface GameReport {
  scenarioId: string;
  scenarioTitle: string;
  status: GameStatus;
  loseReason: string | null;
  score: number;
  maxScore: number;
  hoursUsed: number;
  hoursRemaining: number;
  containment: number;
  evidence: number;
  reputation: number;
  anpdNotifiedAtHour: number | null;
  holdersNotifiedAtHour: number | null;
  /** Multa estimada final, em centavos. */
  fineEstimateCents: number;
  timeline: LogEntry[];
  correct: ReportItem[];
  mistakes: ReportItem[];
  /** Artigos da LGPD citados ao longo da partida (únicos, na ordem de aparição). */
  articlesCited: string[];
}
