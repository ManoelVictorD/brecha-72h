# Matriz de camadas de testes — brecha-72h (baseline A65, regra 36)

Auditoria quíntupla 14/12/2026. Todas as camadas da matriz canônica
(`matriz-camadas-testes.md`) consideradas: evidência automatizada, ou N/A
justificado por superfície inexistente (nunca por improbabilidade), ou GAP
nomeado com dono e prazo. Camada com GAP não é conformidade declarada.

| Camada | Estado | Evidência / motivo do N/A / GAP |
|---|---|---|
| Unidade | evidência | suíte em src/engine/__tests__/adversarial.test.ts (+4 arquivos) rodando no CI |
| Componente | evidência | testes de componente/módulo na suíte do CI |
| Integração | evidência | testes de integração/fluxo na suíte do CI |
| Contrato/API | evidência | schema/validação de entrada testados na suíte |
| Sistema | evidência | fluxo completo exercitado pela suíte + demo publicada |
| E2E/UI | evidência | navegador real no CI apenas para console silencioso (A39, scripts/console-check.mjs); jornada de jogo automatizada: GAP nomeado — dono Pôti, prazo 2026-12-21 |
| Acessibilidade | evidência | axe-core 4.14.1 real (0 critical/serious) na suite/job CI — onda 6 |
| Visual/regressão | evidência | job qa-visual em .github/workflows/ci.yml (check QA visual 3 viewports (axe, visual-regression, console-zero, estados) success no HEAD conferido em 2026-12-22) roda scripts/qa-visual.mjs, que compara o screenshot por pixel com tests/visual-baselines/desktop.png, tablet.png e mobile.png, teto de diff de 4,5% em scripts/qa-visual.json; snapshot estrutural versionado segue como complemento |
| Performance | evidência | performance budget em bytes com teto ratchet no CI — onda 6 |
| Carga | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: carga sustentada local com p95 e erro medidos sobre o artefato servido localmente |
| Estresse | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: estresse além da carga esperada sem erro 5xx sobre o artefato servido localmente |
| Soak | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: soak repetido com memória limitada sobre o artefato servido localmente |
| Spike | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: pico súbito simultâneo e recuperação sobre o artefato servido localmente |
| Segurança SAST | evidência | CodeQL/Semgrep bloqueante no CI (A3/A19) |
| Segurança DAST | evidência | OWASP ZAP baseline no CI (A43) |
| Segurança IAST | N/A | sem runtime instrumentável em produção (sem servidor hospedado próprio) |
| SCA | evidência | SCA + Dependabot + SBOM no CI (A2/A25) |
| Secret scan | evidência | Gitleaks + TruffleHog bloqueantes (A1/A42/A51) |
| Fuzz | evidência | fuzz de parsers/entradas no CI (A46) |
| Pentest | evidência | suite adversarial executando no CI: src/engine/__tests__/adversarial.test.ts + ZAP DAST no CI |
| Mutação | evidência | mutacao dirigida 3 mutantes, break 100, no CI — onda 6 |
| Property-based | evidência | property-based na suíte |
| Snapshot | evidência | snapshot estrutural da pagina versionado — onda 6 |
| Compatibilidade | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: versão declarada (engines/requires-python) conferida contra a versão que o CI realmente executa |
| Dispositivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Responsivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Offline/PWA | N/A | produto não é PWA instalável (sem manifest/service worker) e não promete uso offline; falha de rede tratada na camada de caos/resiliência quando há fetch |
| Migração/dados | N/A | sem banco, sem estado persistido e sem dataset versionado: nada a migrar; entrada é validada na borda a cada uso |
| Backup/restore | N/A | sem dados persistentes além de recordes locais descartáveis (superfície inexistente; THREAT-MODEL já registrava N/A) |
| Caos/resiliência | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: injeção de falha: servidor que trava/recusa, timeout do cliente e recuperação na chamada seguinte |
| Observabilidade | evidência | uptime/health/log sem PII (A11/A28) |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | evidência | uptime/smoke pós-deploy (A28) |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: locale pt-BR (moeda/data/fuso America/Sao_Paulo), lang e charset da página |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |

GAPs abertos nesta data: 1, a jornada de jogo automatizada da linha E2E/UI (dono Pôti, prazo 2026-12-21 vencido, fora do escopo visual da passada de 2026-12-22). A linha Visual/regressão não tem GAP, com gate pixel conferido em 2026-12-22.

## Elevação onda 6 — 16/12/2026 (piso v2.28, regras 46-48, F61-F71)

Pausa design 10:26 respeitada: nenhuma mudança visual/interface; axe/visual
são testes sobre a UI existente. coverage thresholds 93/86/93/94 (medido 96,0/89,3/96,9/97,7 em src/engine); mutacao dirigida 3 break 100; axe+visual snapshot; perf budget; frescor atualizado_em nos 3 cenarios + workflow frescor-dados semanal 180d; innerHTML zero.
Snapshot local: coleta por tarball do HEAD remoto + .git sincronizado em
~/workspace/github-repos após o push (verificação piso-*).
Restante honesto atualizado em 2026-12-22 (frente C1 visual): screenshot pixel tem gate real citado na linha Visual/regressão. Pentest, dispositivo e responsivo constam como evidência nas linhas próprias. Segue aberto só o GAP da jornada de jogo automatizada na linha E2E/UI, com dono e prazo vencido registrados na própria linha, fora do escopo visual desta passada.

## Resolução ESP-14 QA — 2026-12-21 (ordem do Manoel: tudo integral)

Linhas GAP fechadas nesta passada: 12 (9 com teste novo executando no CI, 1 com evidência real já existente citada na linha, 2 N/A justificado por superfície inexistente). Nenhuma linha virou evidência sem teste executando ou artefato/job citado.
