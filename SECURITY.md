# Política de segurança

## Versões suportadas

| Versão | Suporte |
| ------ | ------- |
| 1.x    | ✅      |

## Reportando uma vulnerabilidade

Encontrou um problema de segurança? **Não abra uma issue pública.**

Envie um e-mail para **victorduarterabelo@gmail.com** com o assunto
`[brecha-72h] Vulnerabilidade de segurança` e inclua:

- descrição do problema e o impacto estimado;
- passos para reproduzir;
- versão/commit afetado (se souber).

Você receberá uma confirmação em até 5 dias úteis. A divulgação coordenada é
o padrão: a correção sai primeiro, os detalhes depois.

## Escopo de segurança deste projeto

O Brecha 72h é um jogo 100% local (sem backend, sem conta, sem dado pessoal):

- nenhum dado sai do navegador — os recordes ficam em `localStorage`;
- os cenários são JSON locais, validados por Zod no carregamento;
- não há segredos, chaves ou credenciais no código, no histórico ou nos logs;
- a interface é construída com DOM/`textContent` (sem `innerHTML` com
  conteúdo de cenário, sem `eval`);
- Content Security Policy via `<meta>` no `index.html`;
- dependências auditadas no CI (`npm audit`) e atualizadas pelo Dependabot;
- varredura de segredos no histórico completo (Gitleaks) e de
  vulnerabilidades (Trivy) em toda execução do CI.

## Conteúdo jurídico

O jogo é material **educativo**. As afirmações sobre a LGPD citam o artigo
correspondente e a calculadora de multa é uma **estimativa educativa** baseada
na metodologia pública da Resolução CD/ANPD nº 4/2023 — não é parecer
jurídico e não substitui a assessoria de um profissional. Em caso de incidente
real, acione o encarregado (DPO) e assessoria jurídica.
