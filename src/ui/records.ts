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
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as Records;
  } catch {
    return {};
  }
}

export function saveReport(report: GameReport): Records {
  const records = loadRecords();
  const current = records[report.scenarioId] ?? { bestScore: 0, wins: 0, plays: 0 };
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
