// Estados da UI (A95): carregando/vazio/erro exercitados no navegador
// real por scripts/qa-visual.mjs (job qa-visual); guarda de regressão aqui.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.ts', import.meta.url), 'utf8');
const qa = JSON.parse(readFileSync(new URL('../scripts/qa-visual.json', import.meta.url), 'utf8'));
describe('estados-ui: carregando, vazio, erro', () => {
  it('carregando: skeleton role=status removido na renderização', () => {
    expect(html).toContain('data-estado="carregando"');
    expect(app).toContain('replaceChildren()');
    expect(qa.estados.bloquear.length).toBeGreaterThan(0);
  });
  it('vazio: nenhuma partida com próxima ação', () => {
    expect(app).toContain("vazio.dataset.estado = 'vazio'");
    expect(qa.estados.vazio.esperarTexto).toContain('Nenhuma partida');
  });
  it('erro: faturamento inválido com recuperação e foco', () => {
    expect(app).toContain("erro.dataset.estado = 'erro'");
    expect(app).toContain('revenueInput.focus()');
    expect(qa.estados.erro.esperarTexto).toContain('Erro: informe');
  });
});
