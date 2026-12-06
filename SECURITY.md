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

## Resposta a incidente

Se uma vulnerabilidade ou incidente for encontrado neste projeto:

1. **Quem age:** o mantenedor (Manoel Victor Duarte) — reporte privado
   conforme a seção acima; nada é divulgado antes da correção.
2. **Conter:** remover ou neutralizar a causa (reverter o commit, corrigir a
   dependência, invalidar o que houver); se houver segredo exposto, revogar
   e trocar imediatamente.
3. **Prazo:** vulnerabilidade crítica em até 24h; alta em até 7 dias;
   demais conforme a severidade (resposta ao reporte em até 5 dias úteis).
4. **Comunicar:** avisar quem usa o projeto (CHANGELOG/README/advisory do
   GitHub) quando houver impacto em quem usa.
5. **Registrar:** anotar o ocorrido e a correção no THREAT-MODEL
   (`docs/THREAT-MODEL.md`) — o que aconteceu, o que foi feito e o que
   impede que aconteça de novo.
