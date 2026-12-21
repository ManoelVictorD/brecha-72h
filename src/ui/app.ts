/**
 * Interface do jogo — DOM + CSS para interação, Canvas só para relógio/linha do tempo.
 * Todo texto visível é construído com textContent (nunca innerHTML com conteúdo
 * de cenário). pt-BR em tudo que o usuário vê.
 */
import {
  applyDecision,
  availableCards,
  buildReport,
  createGame,
  currentEvent,
  estimateFineCents,
  stateBeforeDecision,
} from '../engine/engine';
import { calculateFine, formatBRL } from '../engine/fine';
import { parseScenario } from '../engine/scenarios';
import type {
  Card,
  GameReport,
  GameState,
  Scenario,
} from '../engine/types';
import { drawClock, drawTimeline } from '../render/clock';
import {
  aplicarReport, clearRecords, exportRecords, loadRecords, persistRecords,
  type Records,
} from './records';
import bucketRaw from '../data/scenarios/bucket.json';
import exFuncionarioRaw from '../data/scenarios/ex-funcionario.json';
import ransomwareRaw from '../data/scenarios/ransomware.json';

export const SCENARIOS: Scenario[] = [
  parseScenario(ransomwareRaw),
  parseScenario(exFuncionarioRaw),
  parseScenario(bucketRaw),
];

const GRADE_LABEL: Record<string, string> = {
  leve: 'Leve',
  media: 'Média',
  grave: 'Grave',
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function signed(value: number | undefined, label: string): string | null {
  if (value === undefined || value === 0) return null;
  return `${label} ${value > 0 ? '+' : ''}${value}`;
}

export class App {
  private root: HTMLElement;
  private scenario: Scenario | null = null;
  private state: GameState | null = null;
  private report: GameReport | null = null;
  private lastConsequence: string | null = null;
  private records: Records = {};
  private reportSavedFor: GameState | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  start(): void {
    this.renderHome();
    // Recordes cifrados carregam de forma assíncrona; se a pessoa ainda
    // estiver na tela inicial, ela é redesenhada já com os recordes.
    void loadRecords().then((records) => {
      this.records = records;
      if (!this.scenario && !this.report) this.renderHome();
    });
  }

  // ---------- Tela inicial ----------

  private renderHome(): void {
    this.root.replaceChildren();
    const wrap = el('div', 'home');

    const hero = el('div', 'hero');
    hero.append(
      el('p', 'eyebrow', 'SALA DE CRISE · DOSSIÊ DE RESPOSTA A INCIDENTE · LGPD'),
      el('h1', 'hero-title', 'Brecha 72h'),
      el(
        'p',
        'hero-sub',
        'Resposta a incidente se aprende em PDF. Aqui você treina o relógio legal da LGPD sob pressão: 72 horas, ANPD, titulares, preservação de evidência. Cada decisão custa horas — e muda o desfecho.',
      ),
    );
    const note = el(
      'p',
      'legal-note',
      'O relógio de 72 horas é o relógio de treino do jogo. A regra real: a LGPD (art. 48) e a Resolução CD/ANPD nº 15/2024 (art. 6º) exigem comunicar o incidente à ANPD e aos titulares em até 3 dias úteis da ciência de que dados pessoais foram afetados. A calculadora de multa é uma estimativa educativa — não é parecer jurídico.',
    );
    hero.append(note);
    wrap.append(hero);

    const grid = el('div', 'scenario-grid');
    for (const scenario of SCENARIOS) {
      grid.append(this.scenarioCard(scenario));
    }
    wrap.append(el('h2', 'section-title', 'Escolha o incidente'), grid);

    wrap.append(this.fineCalculatorSection());
    wrap.append(this.recordsSection());

    const footer = el(
      'p',
      'footer-note',
      'Jogo 100% local: nenhum dado sai do seu navegador. Recordes ficam salvos neste aparelho. Conteúdo educativo sobre a LGPD — em caso de incidente real, acione seu encarregado (DPO) e assessoria jurídica.',
    );
    wrap.append(footer);
    this.root.append(wrap);
  }

  private scenarioCard(scenario: Scenario): HTMLElement {
    const card = el('article', 'scenario-card');
    const record = this.records[scenario.id];
    card.append(
      el('p', 'scenario-grade', `${GRADE_LABEL[scenario.grade]} · dano ${scenario.damageDegree}/3`),
      el('h3', 'scenario-title', scenario.title),
      el('p', 'scenario-subtitle', scenario.subtitle),
      el('p', 'scenario-context', scenario.context),
    );
    const meta = el('div', 'scenario-meta');
    meta.append(
      el('span', 'meta-chip', `🏢 ${scenario.companyName}`),
      el(
        'span',
        'meta-chip',
        `💰 Faturamento ${formatBRL(scenario.annualRevenueCents)}/ano`,
      ),
      el('span', 'meta-chip', `🗂️ ${scenario.events.length} eventos`),
    );
    card.append(meta);
    if (record && record.plays > 0) {
      card.append(
        el(
          'p',
          'scenario-record',
          `Seu recorde: ${record.bestScore} pontos · ${record.wins} vitória(s) em ${record.plays} partida(s)`,
        ),
      );
    }
    const button = el('button', 'btn btn-primary', 'Jogar este cenário');
    button.addEventListener('click', () => this.startGame(scenario));
    card.append(button);
    return card;
  }

  private recordsSection(): HTMLElement {
    const section = el('section', 'records-section');
    section.append(el('h2', 'section-title', 'Seus recordes'));
    const entries = Object.entries(this.records).filter(([, r]) => r.plays > 0);
    if (entries.length === 0) {
      const vazio = el('p', 'muted', 'Nenhuma partida registrada ainda. Jogue um cenário para registrar seu recorde.');
      vazio.dataset.estado = 'vazio';
      section.append(vazio);
      return section;
    }
    const list = el('ul', 'records-list');
    for (const [id, record] of entries) {
      const scenario = SCENARIOS.find((s) => s.id === id);
      const item = el('li', 'record-item');
      item.append(
        el('strong', '', scenario?.title ?? id),
        el(
          'span',
          'muted',
          ` — melhor: ${record.bestScore} pontos · ${record.wins}/${record.plays} vitórias`,
        ),
      );
      list.append(item);
    }
    section.append(list);
    const actions = el('div', 'report-actions');
    const exportButton = el('button', 'btn btn-small btn-ghost', 'Exportar recordes');
    exportButton.addEventListener('click', () => {
      const blob = new globalThis.Blob([exportRecords(this.records)], { type: 'application/json' });
      const link = el('a');
      link.href = globalThis.URL.createObjectURL(blob);
      link.download = 'brecha-72h-recordes.json';
      link.click();
      globalThis.URL.revokeObjectURL(link.href);
    });
    const clearButton = el('button', 'btn btn-small btn-ghost', 'Apagar recordes deste aparelho');
    let confirmando = false;
    clearButton.addEventListener('click', () => {
      if (!confirmando) {
        confirmando = true;
        clearButton.textContent = 'Confirmar apagar recordes deste aparelho';
        return;
      }
      void clearRecords().then(() => {
        this.records = {};
        this.renderHome();
      });
    });
    actions.append(exportButton, clearButton);
    section.append(actions);
    return section;
  }

  // ---------- Calculadora de multa ----------

  private fineCalculatorSection(): HTMLElement {
    const section = el('section', 'fine-section');
    section.append(el('h2', 'section-title', 'Calculadora de multa — estimativa educativa'));
    section.append(
      el(
        'p',
        'muted',
        'Metodologia da Resolução CD/ANPD nº 4/2023 (dosimetria): valor-base = alíquota × faturamento (sem tributos), ajustado por agravantes e atenuantes, limitado a 2% do faturamento e a R$ 50 milhões por infração (LGPD, art. 52, II). Estimativa educativa — não é parecer jurídico.',
      ),
    );

    const form = el('div', 'fine-form');
    const revenueInput = el('input', 'input') as HTMLInputElement;
    revenueInput.type = 'number';
    revenueInput.min = '0';
    revenueInput.step = '1';
    revenueInput.placeholder = 'Ex.: 120000000 (R$ 120 milhões)';
    revenueInput.setAttribute('aria-label', 'Faturamento anual em reais, sem tributos');
    const revenueLabel = el('label', 'field-label', 'Faturamento anual (R$, sem tributos)');
    revenueLabel.append(revenueInput);

    const gradeSelect = el('select', 'input') as HTMLSelectElement;
    const gradeOptions: Array<[string, string]> = [
      ['leve', 'Leve'],
      ['media', 'Média'],
      ['grave', 'Grave'],
    ];
    for (const [value, label] of gradeOptions) {
      const option = el('option', '', label) as HTMLOptionElement;
      option.value = value;
      gradeSelect.append(option);
    }
    gradeSelect.value = 'grave';
    const gradeLabel = el('label', 'field-label', 'Classificação da infração');
    gradeLabel.append(gradeSelect);

    const damageSelect = el('select', 'input') as HTMLSelectElement;
    const damageOptions: Array<[string, string]> = [
      ['0', '0 — sem dano relevante'],
      ['1', '1 — dano baixo'],
      ['2', '2 — dano significativo'],
      ['3', '3 — dano alto'],
    ];
    for (const [value, label] of damageOptions) {
      const option = el('option', '', label) as HTMLOptionElement;
      option.value = value;
      damageSelect.append(option);
    }
    damageSelect.value = '2';
    const damageLabel = el('label', 'field-label', 'Grau do dano (0–3)');
    damageLabel.append(damageSelect);

    const checks = el('div', 'fine-checks');
    const checkboxDefs: Array<[string, string]> = [
      ['gov', 'Política de boas práticas e governança demonstrada (−20%)'],
      ['mit', 'Mecanismos internos de minimização do dano (−20%)'],
      ['coop', 'Cooperação e boa-fé com a ANPD (−5%)'],
      ['cess', 'Cessação voluntária antes do procedimento (−75%)'],
      ['rep', 'Reincidência específica (+10%)'],
      ['prev', 'Descumprimento de medida preventiva da ANPD (+20%)'],
      ['waive', 'Renúncia ao recurso + pagamento em 20 dias úteis (−25%)'],
    ];
    const boxes: Record<string, HTMLInputElement> = {};
    for (const [key, label] of checkboxDefs) {
      const labelEl = el('label', 'check-label');
      const box = el('input', '') as HTMLInputElement;
      box.type = 'checkbox';
      boxes[key] = box;
      labelEl.append(box, document.createTextNode(` ${label}`));
      checks.append(labelEl);
    }

    const result = el('div', 'fine-result');
    const button = el('button', 'btn btn-primary', 'Calcular estimativa');
    button.addEventListener('click', () => {
      const revenueReais = Number(revenueInput.value);
      const revenueCents =
        Number.isFinite(revenueReais) && revenueReais > 0
          ? Math.round(revenueReais * 100)
          : null;
      const calc = calculateFine({
        annualRevenueCents: revenueCents,
        grade: gradeSelect.value as 'leve' | 'media' | 'grave',
        damageDegree: Number(damageSelect.value) as 0 | 1 | 2 | 3,
        aggravating: {
          repeatSpecific: boxes['rep']?.checked ? 1 : 0,
          preventiveMeasuresBreached: boxes['prev']?.checked ? 1 : 0,
        },
        mitigating: {
          governanceProgram: boxes['gov']?.checked,
          internalMitigation: boxes['mit']?.checked,
          cooperation: boxes['coop']?.checked,
          ceasedBeforeInvestigation: boxes['cess']?.checked,
        },
        waiveAppeal: boxes['waive']?.checked,
      });
      result.replaceChildren();
      if (revenueCents === null) {
        const erro = el('p', 'fine-error', 'Erro: informe o faturamento anual (maior que zero) para calcular a estimativa. Corrija o campo e tente de novo.');
        erro.dataset.estado = 'erro';
        erro.setAttribute('role', 'alert');
        result.append(erro);
        revenueInput.focus();
        return;
      }
      const headline = el('p', 'fine-total', `Multa estimada: ${formatBRL(calc.finalCents)}`);
      result.append(headline);
      const details = el('ul', 'fine-steps');
      details.append(
        el('li', '', `Valor-base: ${formatBRL(calc.baseCents)} (alíquota ${(calc.rateBps / 100).toFixed(2).replace('.', ',')}%)`),
        el('li', '', `Ajuste: +${calc.aggravatingPercent}% agravantes − ${calc.mitigatingPercent}% atenuantes → ${formatBRL(calc.adjustedCents)}`),
        el('li', '', `Teto legal aplicado: ${formatBRL(calc.capCents)}`),
      );
      for (const step of calc.steps) {
        details.append(el('li', 'muted', step));
      }
      result.append(details);
    });

    form.append(revenueLabel, gradeLabel, damageLabel, checks, button, result);
    section.append(form);
    return section;
  }

  // ---------- Jogo ----------

  private startGame(scenario: Scenario): void {
    this.scenario = scenario;
    this.state = createGame(scenario);
    this.report = null;
    this.lastConsequence = null;
    this.renderGame();
  }

  private renderGame(): void {
    const scenario = this.scenario;
    const state = this.state;
    if (!scenario || !state) return;
    this.root.replaceChildren();
    const wrap = el('div', 'game');

    // Cabeçalho: relógio + medidores
    const header = el('header', 'game-header');
    const clockWrap = el('div', 'clock-wrap');
    const canvas = el('canvas', 'clock-canvas') as HTMLCanvasElement;
    canvas.width = 180;
    canvas.height = 180;
    canvas.setAttribute('aria-label', `Relógio: ${state.hoursRemaining} horas restantes de 72`);
    clockWrap.append(canvas);
    header.append(clockWrap);

    const meters = el('div', 'meters');
    meters.append(this.meter('Contenção', state.containment));
    meters.append(this.meter('Evidência', state.evidence));
    meters.append(this.meter('Reputação', state.reputation));
    const chips = el('div', 'chips');
    chips.append(
      el(
        'span',
        state.anpdNotifiedAtHour !== null ? 'chip chip-ok' : 'chip chip-warn',
        state.anpdNotifiedAtHour !== null
          ? `ANPD comunicada (hora ${state.anpdNotifiedAtHour})`
          : 'ANPD ainda não comunicada',
      ),
      el(
        'span',
        state.holdersNotifiedAtHour !== null ? 'chip chip-ok' : 'chip chip-warn',
        state.holdersNotifiedAtHour !== null
          ? `Titulares comunicados (hora ${state.holdersNotifiedAtHour})`
          : 'Titulares ainda não comunicados',
      ),
      el(
        'span',
        'chip',
        `Multa estimada: ${formatBRL(estimateFineCents(state, scenario))}`,
      ),
    );
    meters.append(chips);
    header.append(meters);
    wrap.append(header);

    const event = currentEvent(scenario, state);
    if (state.status !== 'playing' || !event) {
      this.finishGame();
      return;
    }

    const progress = el(
      'p',
      'event-progress',
      `Evento ${state.eventIndex + 1} de ${scenario.events.length} · ${state.hoursRemaining}h restantes`,
    );
    wrap.append(progress);

    if (this.lastConsequence) {
      const banner = el('div', 'consequence');
      banner.append(el('strong', '', 'O que aconteceu: '), document.createTextNode(this.lastConsequence));
      wrap.append(banner);
    }

    const eventBox = el('section', 'event-box');
    eventBox.append(el('h2', 'event-title', event.title), el('p', 'event-text', event.text));
    wrap.append(eventBox);

    const cardsBox = el('div', 'cards');
    for (const card of availableCards(state, event)) {
      cardsBox.append(this.cardButton(card, () => this.chooseCard(card)));
    }
    wrap.append(cardsBox);

    const quit = el('button', 'btn btn-ghost', 'Abandonar partida');
    quit.addEventListener('click', () => this.renderHome());
    wrap.append(quit);

    this.root.append(wrap);
    drawClock(canvas, state.hoursRemaining, 72);
  }

  private meter(label: string, value: number): HTMLElement {
    const wrap = el('div', 'meter');
    const head = el('div', 'meter-head');
    head.append(el('span', '', label), el('span', 'meter-value', `${value}%`));
    const bar = el('div', 'meter-bar');
    const fill = el('div', 'meter-fill');
    fill.style.width = `${value}%`;
    fill.classList.add(value >= 60 ? 'fill-good' : value >= 30 ? 'fill-mid' : 'fill-bad');
    bar.append(fill);
    wrap.append(head, bar);
    return wrap;
  }

  private cardButton(card: Card, onClick: () => void): HTMLElement {
    const button = el('button', 'card-btn') as HTMLButtonElement;
    const title = el('span', 'card-title', card.title);
    const text = el('span', 'card-text', card.text);
    button.append(title, text);
    const meta = el('span', 'card-meta');
    const bits: string[] = [`−${card.costHours}h`];
    for (const bit of [
      signed(card.effects.containment, 'Contenção'),
      signed(card.effects.evidence, 'Evidência'),
      signed(card.effects.reputation, 'Reputação'),
    ]) {
      if (bit) bits.push(bit);
    }
    if (card.notifyAnpd) bits.push('📣 Comunica à ANPD');
    if (card.notifyHolders) bits.push('📣 Comunica os titulares');
    meta.textContent = bits.join(' · ');
    button.append(meta);
    const refs = el('span', 'card-refs', card.articleRefs.join(' · '));
    button.append(refs);
    button.addEventListener('click', onClick);
    return button;
  }

  private chooseCard(card: Card): void {
    if (!this.scenario || !this.state) return;
    this.state = applyDecision(this.state, this.scenario, card);
    this.lastConsequence = card.consequence;
    if (this.state.status !== 'playing') {
      this.finishGame();
      return;
    }
    this.renderGame();
  }

  // ---------- Relatório final ----------

  private finishGame(): void {
    if (!this.scenario || !this.state) return;
    this.report = buildReport(this.state, this.scenario);
    // Idempotente: re-renderizar o fim não salva o recorde de novo.
    if (this.reportSavedFor !== this.state) {
      this.records = aplicarReport(this.records, this.report);
      void persistRecords(this.records);
      this.reportSavedFor = this.state;
    }
    this.renderReport();
  }

  private renderReport(): void {
    const report = this.report;
    const scenario = this.scenario;
    if (!report || !scenario) return;
    this.root.replaceChildren();
    const wrap = el('div', 'report');

    const won = report.status === 'won';
    const head = el('div', won ? 'report-head report-won' : 'report-head report-lost');
    head.append(
      el('h2', 'report-title', won ? 'Incidente controlado ✓' : 'A resposta falhou ✗'),
      el('p', 'report-score', `${report.score} / ${report.maxScore} pontos`),
      el(
        'p',
        'report-summary',
        won
          ? `Você respondeu ao incidente em ${report.hoursUsed}h, com ${report.hoursRemaining}h de sobra.`
          : (report.loseReason ?? 'A resposta não atingiu os critérios mínimos.'),
      ),
    );
    wrap.append(head);

    const stats = el('div', 'report-stats');
    stats.append(
      this.statBox('Horas usadas', `${report.hoursUsed}h de 72h`),
      this.statBox('Contenção', `${report.containment}%`),
      this.statBox('Evidência', `${report.evidence}%`),
      this.statBox('Reputação', `${report.reputation}%`),
      this.statBox(
        'ANPD',
        report.anpdNotifiedAtHour !== null
          ? `hora ${report.anpdNotifiedAtHour} (prazo: 3 dias úteis)`
          : 'não comunicada',
      ),
      this.statBox(
        'Titulares',
        report.holdersNotifiedAtHour !== null
          ? `hora ${report.holdersNotifiedAtHour}`
          : 'não comunicados',
      ),
      this.statBox('Multa estimada', formatBRL(report.fineEstimateCents)),
    );
    wrap.append(stats);

    // Linha do tempo (Canvas)
    const timelineSection = el('section', 'timeline-section');
    timelineSection.append(el('h3', 'section-title', 'Linha do tempo das decisões'));
    const canvas = el('canvas', 'timeline-canvas') as HTMLCanvasElement;
    timelineSection.append(canvas);
    wrap.append(timelineSection);

    // Decisões com "rever decisão"
    const decisions = el('section', 'decisions-section');
    decisions.append(el('h3', 'section-title', 'Suas decisões — e o que teria acontecido'));
    const finalState = this.state;
    report.timeline.forEach((entry, index) => {
      const item = el('div', 'decision-item');
      const qualityLabel =
        entry.quality === 'boa' ? '✓ Acertou' : entry.quality === 'ruim' ? '✗ Errou' : '• Neutra';
      item.append(
        el('p', 'decision-head', `Hora ${entry.hour} · ${entry.eventTitle} — ${qualityLabel}`),
        el('p', 'decision-title', entry.cardTitle),
        el('p', 'decision-consequence', entry.consequence),
        el('p', 'decision-reason', entry.qualityReason),
        el('p', 'decision-refs', entry.articleRefs.join(' · ')),
      );
      const altButton = el('button', 'btn btn-small', 'Ver o que teria acontecido com a outra carta');
      const altBox = el('div', 'alt-box');
      altButton.addEventListener('click', () => {
        if (!finalState) return;
        altBox.replaceChildren();
        const before = stateBeforeDecision(scenario, index, finalState);
        const event = scenario.events[before.eventIndex];
        if (!event) return;
        const alternatives = availableCards(before, event).filter(
          (c) => c.id !== entry.cardId,
        );
        if (alternatives.length === 0) {
          altBox.append(el('p', 'muted', 'Não havia outra carta disponível neste momento.'));
          return;
        }
        for (const alt of alternatives) {
          const altState = applyDecision(before, scenario, alt);
          const line = el('p', 'alt-line');
          line.append(
            el('strong', '', alt.title),
            document.createTextNode(
              ` — −${alt.costHours}h · contenção ${altState.containment}% · evidência ${altState.evidence}% · reputação ${altState.reputation}% — ${alt.consequence}`,
            ),
          );
          altBox.append(line);
        }
      });
      item.append(altButton, altBox);
      decisions.append(item);
    });
    wrap.append(decisions);

    // Acertos e erros
    const review = el('section', 'review-section');
    review.append(el('h3', 'section-title', 'O que você acertou e o que errou'));
    if (report.correct.length > 0) {
      review.append(el('h4', '', '✓ Acertos'));
      const list = el('ul', 'review-list');
      for (const item of report.correct) {
        const li = el('li', '');
        li.append(
          el('strong', '', item.title),
          document.createTextNode(` — ${item.detail}`),
        );
        list.append(li);
      }
      review.append(list);
    }
    if (report.mistakes.length > 0) {
      review.append(el('h4', '', '✗ Erros'));
      const list = el('ul', 'review-list');
      for (const item of report.mistakes) {
        const li = el('li', '');
        li.append(
          el('strong', '', item.title),
          document.createTextNode(` — ${item.detail}`),
        );
        list.append(li);
      }
      review.append(list);
    }
    wrap.append(review);

    // Artigos citados
    const articles = el('section', 'articles-section');
    articles.append(el('h3', 'section-title', 'Referências legais citadas na partida'));
    const artList = el('ul', 'articles-list');
    for (const ref of report.articlesCited) {
      artList.append(el('li', '', ref));
    }
    articles.append(artList);
    articles.append(
      el(
        'p',
        'muted',
        'Fontes: Lei nº 13.709/2018 (LGPD), arts. 46, 48, 50 e 52; Resolução CD/ANPD nº 4/2023 (dosimetria); Resolução CD/ANPD nº 15/2024 (comunicação de incidente, prazo de 3 dias úteis). Estimativas educativas — não constituem parecer jurídico.',
      ),
    );
    wrap.append(articles);

    const actions = el('div', 'report-actions');
    const again = el('button', 'btn btn-primary', 'Jogar este cenário novamente');
    again.addEventListener('click', () => this.startGame(scenario));
    const home = el('button', 'btn btn-ghost', 'Voltar ao início');
    home.addEventListener('click', () => this.renderHome());
    actions.append(again, home);
    wrap.append(actions);

    this.root.append(wrap);
    drawTimeline(
      canvas,
      report.timeline.map((entry) => ({
        hour: entry.hour,
        quality: entry.quality,
        label: entry.cardTitle,
      })),
      72,
    );
  }

  private statBox(label: string, value: string): HTMLElement {
    const box = el('div', 'stat-box');
    box.append(el('span', 'stat-label', label), el('span', 'stat-value', value));
    return box;
  }
}
