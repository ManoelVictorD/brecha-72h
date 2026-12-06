# Modelo de ameaça — Brecha 72h

> O jogo é 100% local e não coleta dado pessoal. O maior risco deste projeto
> não é técnico: é **conteúdo jurídico errado** — ensinar a LGPD errada é
> pior que não ensinar. Este documento cobre os dois lados.

## Ativos

| Ativo | Valor | Onde vive |
| ----- | ----- | --------- |
| Conteúdo jurídico (artigos da LGPD, dosimetria) | Alto — erro aqui desinforma o jogador | `src/data/scenarios/*.json`, `src/engine/fine.ts` |
| Recordes do jogador | Baixo — só pontuação por cenário | `localStorage` (`brecha72h:records`) |
| Código-fonte e reputação do autor | Médio | GitHub |

## Atacantes e ameaças

| Ameaça | Vetor | Probabilidade | Impacto | Controle |
| ------ | ----- | ------------- | ------- | -------- |
| Conteúdo jurídico incorreto | Erro de escrita ou de interpretação da lei | Média | Alto — desinformação | Toda afirmação cita o artigo; dosimetria verificada na Res. CD/ANPD nº 4/2023 durante o build (fonte anotada em `fine.ts`); calculadora marcada como estimativa educativa; disclaimer no jogo e no README |
| XSS via conteúdo de cenário | JSON de cenário com HTML injetado | Baixa (JSON é local e versionado) | Médio | UI construída com `textContent` (nunca `innerHTML` com conteúdo de cenário); sem `eval`; CSP via `<meta>` |
| Vazamento de segredo no histórico | Commit acidental de credencial | Baixa | Alto | Gitleaks com varredura de histórico completo no CI (bloqueante); `.gitignore` cobre `.env`; o projeto não usa segredo nenhum |
| Dependência vulnerável | Pacote npm comprometido | Média | Médio | `npm audit` no CI (nível high+), Dependabot semanal, lockfile versionado, sem `latest` solto |
| Site adulterado (Pages) | Comprometimento da conta GitHub | Baixa | Médio | Deploy só via Actions com `id-token` (OIDC); branch `main` protegida por workflow; sem token de longa duração no repo |
| Falsa sensação de preparo | Jogador confunde o jogo com treinamento formal | Média | Médio | Disclaimer explícito: o jogo treina conceitos, não substitui plano de resposta a incidentes, DPO ou assessoria jurídica |

## O que este projeto NÃO faz (por design)

- Não coleta, envia ou armazena dado pessoal de ninguém (nem analytics).
- Não se conecta a nenhuma API externa em runtime.
- Não processa dado real de incidente — os cenários são fictícios.
- Não dá parecer jurídico — a calculadora é estimativa educativa.

## Controles implementados

- [x] Validação Zod de todo cenário JSON no carregamento (JSON inválido = erro visível).
- [x] `textContent` em toda renderização de conteúdo de cenário.
- [x] CSP via `<meta>` (`default-src 'self'`, sem `unsafe-inline` em scripts).
- [x] Gitleaks (histórico completo) + Trivy + `npm audit` no CI.
- [x] Dependabot (npm + GitHub Actions).
- [x] SECURITY.md com canal de reporte.
- [x] Testes automatizados de "cenário vencível" e de teto da multa (R$ 50 mi).
