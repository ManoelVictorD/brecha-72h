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
| Site adulterado (Pages) | Comprometimento da conta GitHub | Baixa | Médio | Deploy só via Actions com `id-token` (OIDC); branch `main` protegida (status checks obrigatórios do CI — lint+testes+build, Gitleaks, Trivy, Semgrep, CodeQL — sem exigência de PR; force-push e deleção bloqueados); sem token de longa duração no repo |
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

## Riscos aceitos (registrados, não ignorados)

1. **@vitest/mocker — MEDIUM (GHSA-82fw-gwwq-j7x9 e GHSA-qxg6-89mg-rqv8).**
   Path Traversal / injeção de mock no vitest 3.2.7 (faixa >= 2.1.0,
   < 4.1.11); o fix exige vitest 4.1.12 (major). Aceito por enquanto: é
   devDependency (só roda nos testes, nunca no site nem no build de
   produção) e o audit bloqueante é só alta/crítica, então não trava o
   CI. Revisitar quando o vitest 4.x for avaliado.
2. **@eslint/plugin-kit 0.2.8 — MEDIUM (GHSA-xffm-g5w8-qvg7).** ReDoS no
   lint. Só afeta `npm run lint` (local/CI). O fix é 0.3.4 (via bump do
   eslint 9.18.0, fixado exato). Aceito; correção via Dependabot.
3. **Advisories MEDIUM/LOW transitórios de dev (minimatch).** Afetam só a
   toolchain de build/teste, nunca o bundle; os fixes exigem majors
   transitórios. Aceito: o audit bloqueante (high+) passa; acompanhamento
   pelo Dependabot.

## Vulnerabilidades HIGH/CRÍTICA — CORRIGIDAS em 06/12/2026

O `npm audit --audit-level=high` do CI passou a cobrir o lockfile inteiro
(antes era `--omit=dev`, que não auditava nada — o repo não tem
dependencies de runtime) e expôs 2 CRITICAL + 2 HIGH nas devDeps. Todos
corrigidos no mesmo padrão já aplicado em preco-certo/repreco-27:

- **tinypool 1.1.1 — 2× CRITICAL RCE (GHSA-5gmw-xhrv-c9v3,
  GHSA-85c8-ppgw-ccpr).** Prototype Pollution gadget em worker options.
  CORRIGIDO: `overrides` no `package.json` fixa tinypool em 2.2.0
  (o vitest 3.2.7 ainda puxa tinypool ^1.1.1 — sem o override o audit
  continuaria vermelho).
- **vitest 3.0.4 — 2× CRITICAL (GHSA-5xrq-8626-4rwp, Vitest UI server;
  GHSA-9crc-q9x8-hgqq, RCE via site malicioso com o dev server aberto).**
  CORRIGIDO: vitest 3.0.4 → 3.2.7 (minor dentro do 3.x; ambas as falhas
  só existem com o servidor de dev/teste aberto, nunca no site publicado).
- **vite 6.0.7 — 2× HIGH (GHSA-587h-7wmj-h5pm, launch-editor no Windows;
  GHSA-p9ff-h696-f583, leitura de arquivo via WebSocket do dev server).**
  CORRIGIDO: vite 6.0.7 → 6.4.6 (minor dentro do 6.x; o mesmo bump
  corrige ainda 13 MEDIUMs/LOWs do vite e o esbuild 0.24.2 → 0.25.12,
  que corrige o GHSA-67mh-4wv8-2f99 — todos só no dev server local).
  Verificado: 51/51 testes, lint e build passam com o bump.
- **zod 3.24.1 — HIGH (GHSA-mrhx-c7xc-m3w5).** Zod < 4.6.6 pode exaurir
  memória validando coleções com restrições oversized. CORRIGIDO: zod
  3.24.1 → 4.6.7 (major 3→4; a API usada — `z.object`, `.parse()`,
  `.safeParse()`, `error.issues` — é idêntica na v4). Verificado:
  typecheck, lint, 51/51 testes e build passam. O advisory é tão recente
  que o Dependabot ainda não o listava quando o audit do CI o expôs — o
  audit do lockfile completo é que o revelou.
