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
    // Entrada null/string/número por cenário é descartada na carga —
    // nunca quebra saveReport/recordsSection depois (auditoria 12/12).
    const clean: Records = {};
    for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
      const e = entry as Record<string, unknown>;
      clean[id] = {
        bestScore: Math.min(saneNumber(e.bestScore, 0), 1000),
        wins: saneNumber(e.wins, 0),
        plays: saneNumber(e.plays, 0),
      };
    }
    return clean;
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
  if (['__proto__', 'constructor', 'prototype'].includes(report.scenarioId)) return records;
  const rawEntry: unknown = records[report.scenarioId];
  const raw =
    typeof rawEntry === 'object' && rawEntry !== null
      ? (rawEntry as { bestScore?: unknown; wins?: unknown; plays?: unknown })
      : { bestScore: 0, wins: 0, plays: 0 };
  const current = {
    bestScore: Math.min(saneNumber(raw.bestScore, 0), 1000),
    wins: saneNumber(raw.wins, 0),
    plays: saneNumber(raw.plays, 0),
  };
  records[report.scenarioId] = {
    bestScore: Math.min(1000, Math.max(current.bestScore, saneNumber(report.score, 0))),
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
