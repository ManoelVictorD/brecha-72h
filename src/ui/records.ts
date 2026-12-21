/**
 * Recordes locais: tudo fica no navegador, cifrado pelo cofre local
 * (ESP-13, AES-GCM com chave não extraível no IndexedDB). Nada sai da
 * máquina e nenhum recorde fica em claro no localStorage. Legado em
 * claro é migrado na primeira carga; sem WebCrypto/IndexedDB, nada é
 * gravado em claro e o jogo segue só em memória.
 */
import type { GameReport } from '../engine/types';
import { apagarEstadoPersistido, gravarTextoPersistido, lerTextoPersistido } from './cofre';

const KEY = 'brecha72h:records';
const BANCO_CHAVES = 'cofre-brecha-72h';

export interface Records {
  [scenarioId: string]: { bestScore: number; wins: number; plays: number };
}

/** Número finito >= 0 ou o padrão: recorde adulterado não vira NaN. */
function saneNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

/** Saneia recordes vindos de armazenamento ou importação não confiável. */
export function sanitizeRecords(parsed: unknown): Records {
  // Array também é `object` em JS: um armazenamento adulterado com `[]`
  // passava e depois perdia os recordes em silêncio (o JSON de um array
  // ignora propriedades nomeadas). Teste adversário A21.
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  // Entrada null/string/número por cenário é descartada na carga:
  // nunca quebra aplicarReport/recordsSection depois (auditoria 12/12).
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
}

export async function loadRecords(): Promise<Records> {
  const lido = await lerTextoPersistido(KEY, BANCO_CHAVES);
  if (!lido) return {};
  let records: Records;
  try {
    records = sanitizeRecords(JSON.parse(lido.texto));
  } catch {
    return {};
  }
  if (lido.legado) {
    const migrou = await gravarTextoPersistido(KEY, BANCO_CHAVES, JSON.stringify(records));
    if (!migrou) {
      try { localStorage.removeItem(KEY); } catch { /* sessão segue em memória */ }
    }
  }
  return records;
}

/** Aplica o relatório aos recordes em memória (puro, sem armazenamento). */
export function aplicarReport(atuais: Records, report: GameReport): Records {
  const records = sanitizeRecords(atuais);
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
  return records;
}

/** Persiste os recordes só cifrados; false sem gravar nada em claro. */
export async function persistRecords(records: Records): Promise<boolean> {
  return gravarTextoPersistido(KEY, BANCO_CHAVES, JSON.stringify(sanitizeRecords(records)));
}

/** Exportação legível dos recordes, por ação da pessoa (portabilidade). */
export function exportRecords(records: Records): string {
  return JSON.stringify(
    { exportadoDe: 'brecha-72h', recordes: sanitizeRecords(records) }, null, 2);
}

/** Apaga recordes e a chave do cofre: cópia antiga não decifra mais. */
export async function clearRecords(): Promise<boolean> {
  return apagarEstadoPersistido(KEY, BANCO_CHAVES);
}
