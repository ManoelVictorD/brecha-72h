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

1. **@vitest/mocker — CORRIGIDO em 06/12/2026 (pente fino final).** O item
   acima estava desatualizado: o vitest já está em 5.1.2 (lockfile) e não há
   mais alerta aberto do Dependabot para GHSA-82fw-gwwq-j7x9 nem
   GHSA-qxg6-89mg-rqv8. Verificado: `GET /dependabot/alerts?state=open` = 0.
2. **@eslint/plugin-kit 0.2.8 — LOW (GHSA-xffm-g5w8-qvg7), não MEDIUM.**
   Correção da severidade: o advisory é LOW (ReDoS no parser de comentários
   de configuração, só em `npm run lint`, local/CI). O fix é 0.3.4, via bump
   do eslint 9.18.0 → 10.16.0 (PR #8 aberto; o CI dele falha no step Lint —
   requer avaliação planejada do major do eslint). O Dependabot não abriu
   alerta para ele (o Scorecard/OSV o lista: Vulnerabilities 9). Aceito por
   enquanto: dev-only, sem exposição em runtime. Gatilho de revisita: merge
   do PR #8 (eslint 10). Prazo máximo: 31/12/2026 (revisão mensal).
3. **Advisories MEDIUM/LOW transitórios de dev (minimatch) — CORRIGIDO.**
   O minimatch já está em 11.0.10 (lockfile) e não há mais alerta aberto.
   Verificado: `GET /dependabot/alerts?state=open` = 0.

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

## Conformidade — baseline v2.1 (pente fino final 2026-12-06)

Verificação item a item (A1–A28 + §3) em 2026-12-06. Itens com
ressalva documentada abaixo; o restante passa sem ressalva.

- **Scorecard (A18):** workflow verde; checks abaixo de 10 em 06/12/2026:
  - Maintained 0 — repositório criado há menos de 90 dias; resolve sozinho com o tempo.
  - CodeReview 0 — 0 changesets aprovados por revisão; por decisão (A15: sem exigência de PR, para não quebrar push via API/bot).
  - Fuzzing 0 — N/A: site estático, sem alvo fuzzável (sem servidor nem parser de rede).
  - CIIBestPractices 0 — selo OpenSSF Best Practices não solicitado (P2, processo externo; avaliar depois).
  - PinnedDependencies 8 — `pip install semgrep` sem hash (o Scorecard exige hash); todas as Actions estão fixadas por SHA (A17). Melhoria P2: avaliar instalação do Semgrep com hash.
  - CITests 6 — 4 de 6 PRs mergeados com CI de testes; os 2 restantes são anteriores ao CI atual.
  - Vulnerabilities 9 — 1 advisory LOW aberto no OSV (@eslint/plugin-kit, item 2 acima); nenhum alerta do Dependabot.
- **SBOM (A25):** sem releases no GitHub — o deploy é o build do Pages
  a partir do lockfile versionado, que lista todas as dependências com
  versão e hash de integridade (é o inventário de componentes do artefato
  publicado). Sem artefato de release para anexar SBOM; motivo registrado.
- **Plano de incidente (A26):** ver `SECURITY.md`, seção "Resposta a
  incidente" (quem, conter, prazo, comunicar, registrar).
- **Domínio (A27):** N/A — o projeto não tem domínio próprio (publicado
  no subdomínio padrão do GitHub Pages).
- **Monitoramento (A28):** workflow `.github/workflows/uptime.yml`
  (diário, 07:00 BRT) verifica HTTP 200 do site publicado; falha do run
  notifica o dono do repositório. Alertas do GitHub (Dependabot, code
  scanning, secret scanning) ativos.
- **Padrões não-provedor + validity checks (A5):** tentativa de habilitar
  via API em 06/12/2026 retornou HTTP 200 sem alterar os status
  (continuam `disabled`) — não há padrão customizado definido, então não
  há o que verificar; reavaliar via interface do GitHub se um padrão
  customizado for criado.

## Correção — baseline v2.3 (2026-12-07)

- **A12 (CI "vermelho" — falso positivo da auditoria):** o run de CI com
  falha em 06/12 21:04 (run 47701578831) era um `pull_request` do
  Dependabot ("Bump eslint 9.18.0 → 10.16.0", PR #8), não um push ao
  `main`. O último push ao `main` antes da auditoria (run 47701290525,
  06/12 21:01) estava verde, e lint + 51 testes + build passam
  localmente no HEAD. A causa da falha no PR: o ESLint 10 (major) não é
  suportado pelo `@typescript-eslint` 8.x. Correção: PR #8 fechado e
  major do `eslint` (≥ 10) ignorado no `.github/dependabot.yml` até sair
  um `@typescript-eslint` compatível.
- **A34 (`actions.lock`):** lockfile gerado + job `lockfile` no CI
  (`gh actions-lock --verify`); `zizmor` 1.33.1 no CI (job `zizmor`,
  action `zizmorcore/zizmor-action` v0.9.2 fixada por SHA) e local — 0
  achados após as correções (`persist-credentials: false` em todos os
  checkouts; permissões do Pages no nível do job; cooldown de 7 dias no
  Dependabot).
- **A21 (teste adversário):** suíte em
  `src/engine/__tests__/adversarial.test.ts` (29 vetores) +
  `docs/TESTE-ADVERSARIO.md`, executada localmente. Achados corrigidos
  na mesma passada: relógio inflável com carta de custo negativo
  (`engine.ts`), multa negativa com faturamento ≤ 0 (`fine.ts`) e
  recordes perdidos com `localStorage` em array (`records.ts`).
- **A26 (plano de incidente):** `docs/INCIDENT-RESPONSE.md` criado.
- **A25 (SBOM):** job `sbom` no CI (`npm sbom`, CycloneDX, artefato
  `sbom-cyclonedx`).
- **Scorecard (A18) — re-verificado 2026-12-07:** re-run do Scorecard
  (run 47822112474, 12:38 UTC) concluído com sucesso sobre o HEAD
  7d51f47d. O alerta SASTID FECHOU (SAST agora 10/10). Os demais
  permanecem com o motivo real: PinnedDependencies 9 (`pipx install
  semgrep` sem hash no `ci.yml:102`; todas as Actions fixadas por SHA —
  melhoria: instalar o Semgrep com hash fixo), CITests 6 (4 de 6 PRs
  mergeados com CI de testes — histórico, sobe com novos PRs),
  Vulnerabilities 9 (1 advisory LOW: GHSA-xffm-g5w8-qvg7,
  `@eslint/plugin-kit` ReDoS, só no dev server local; o Dependabot não
  abre alerta para ele — 0 alertas Dependabot abertos), Fuzzing 0,
  CIIBestPractices 0, Maintained 0 e CodeReview 0 (estruturais — ver
  seção v2.1 acima). Nenhum deles é bloqueante: o workflow do Scorecard
  está presente e verde (A18), e as causas estão documentadas aqui.
- **Testes:** 51 → 80 (29 vetores adversários novos).

## Auditoria dupla 09/12 — passada 2 (re-auditoria independente)

- **CITestsID #29 (único alerta não-maturidade, sev low) — causa exata
  identificada ao vivo:** o Scorecard avalia "4 de 6 PRs mergeados com
  CI de testes" (score 6). Os 2 PRs sem teste verde são históricos, de
  06/12: **#1** (bump `actions/deploy-pages` 4.0.5 → 5.0.1, merge
  19:32:25Z) e **#5** (bump `actions/setup-node` 4.4.0 → 7.2.0, merge
  19:33:37Z) — em ambos o check `Lint, testes e build` no head da PR
  está `failure`, e as PRs foram mescladas com bypass de admin na
  época. Os outros 4 PRs mergeados (#4, #12, #14, #16) têm o teste
  verde. O CI atual roda testes em TODA PR (`on: pull_request` no
  `ci.yml`, job `Lint, testes e build` com `npm test`) — não há causa
  no código para corrigir. O probe NÃO está desatualizado: a avaliação
  publicada em `securityscorecards.dev` é de 09/12 12:50:41Z sobre o
  HEAD atual (ae33164) e ainda dá 6 — um novo run do Scorecard não
  mudaria o placar (os dados são os mesmos 6 PRs). O alerta fecha
  sozinho quando essas 2 PRs saírem da janela do probe (ou forem
  diluídas por novos PRs mergeados com teste verde). Não dispensar o
  alerta sem corrigir a causa — a causa é histórica e imutável, e o
  registro aqui é o acompanhamento, não uma exceção.
- **A32 (pages.yml):** o deploy do Pages construía com `node-version:
  22` (flutuante) enquanto o `engines` exige `>=24.22.3` e o CI usa
  24.22.3 — pinado para `24.22.3` nesta passada.
- **A32 (baseline v2.7, 10/12/2026):** mínimos subiram para ≥ 24.24.0 (release de segurança de 09/dez/2026, 17 CVEs); `engines`, CI e `pages.yml` atualizados para `24.24.0` nesta passada.

## Canary token (A49) — plantado 11/12/2026

- **URL:** https://canarytokens.com/feedback/stuff/94ob3nqdeps9tfo84ry7iyqn9/contact.php — alerta para victorduarterabelo@gmail.com. Tipo URL (nunca credencial): se a URL for acessada, um alerta vai para o e-mail de monitoramento.
- **Nunca canary do tipo credencial:** tripularia o A1 (Gitleaks) e enfraqueceria a detecção de segredos reais.

## Auditoria 12/12 (passadas 3/4)
Comunicação depois da hora 72 registra a hora real, não vence e não pontua como no prazo. `applyDecision` usa a carta canônica do evento (carta forjada com id válido não injeta efeitos) e rejeita NaN. Multa sanitiza contagens/vantagem/faturamento. Cenário exige carta incondicional por evento (sem softlock). Recordes adulterados são sanitizados na carga (teto de 1000, sem `__proto__`) e salvar recorde é idempotente por partida.
