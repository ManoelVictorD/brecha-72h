/**
 * Recordes locais — tudo fica no navegador (localStorage), nada sai da máquina.
 */
import type { GameReport } from '../engine/types';

const KEY = 'brecha72h:records';

export interface Records {
  [scenarioId: string]: { bestScore: number; wins: number; plays: number };
}

export function loadRecords(): Records {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    // Array também é `object` em JS — um localStorage adulterado com `[]`
    // passava e depois perdia os recordes em silêncio (o JSON de um array
    // ignora propriedades nomeadas). Teste adversário A21.
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    return parsed as Records;
  } catch {
    return {};
  }
}

/** Número finito >= 0 ou o padrão — recorde adulterado não vira NaN. */
function saneNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

export function saveReport(report: GameReport): Records {
  const records = loadRecords();
  const raw = records[report.scenarioId] ?? { bestScore: 0, wins: 0, plays: 0 };
  const current = {
    bestScore: saneNumber(raw.bestScore, 0),
    wins: saneNumber(raw.wins, 0),
    plays: saneNumber(raw.plays, 0),
  };
  records[report.scenarioId] = {
    bestScore: Math.max(current.bestScore, report.score),
    wins: current.wins + (report.status === 'won' ? 1 : 0),
    plays: current.plays + 1,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    // Armazenamento indisponível (modo privado etc.) — o jogo continua sem recorde.
  }
  return records;
}
