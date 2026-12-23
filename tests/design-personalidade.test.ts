import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// Extracao 23/12/2026: style.css e a entrada; as regras vivem em
// src/styles/ na mesma ordem de cascata. Ler tudo concatenado.
const css = [
  'src/style.css',
  'src/styles/01-base-botoes-home.css',
  'src/styles/02-fichas-calculadora.css',
  'src/styles/03-jogo-sala-de-crise.css',
  'src/styles/04-relatorio-responsivo.css',
].map((f) => readFileSync(f, 'utf8')).join('\n');
describe('personalidade onda 3', () => { it('contagem regressiva', () => { expect(css).toContain('Personalidade onda 3'); }); });
