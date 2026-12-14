# Modelo de ameaças — brecha-72h

O modelo de ameaças completo vive em [`docs/THREAT-MODEL.md`](docs/THREAT-MODEL.md)
(fonte única; este arquivo existe para a conferência explícita da baseline
A49/A56 na raiz do repositório).

## Canary token (A49)

Tripwire de detecção do tipo URL plantado em 11/12/2026 — URL: https://canarytokens.com/feedback/stuff/94ob3nqdeps9tfo84ry7iyqn9/contact.php

Nunca acessar a URL do canário para testar; nunca canary do tipo credencial
(tripularia o A1/Gitleaks).

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026, revisada em 14/12/2026 (frente 1, bloco A)

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web estática (TypeScript/Vite no GitHub Pages) 100% local com recordes em localStorage. Sem app mobile, sem backend, sem conta, sem chamada externa.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; fuzz em CI; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | Prevenção: cenários JSON validados por Zod strict com tetos (src/engine/scenarios.ts) e recordes saneados em src/ui/records.ts. Detecção: fuzz fast-check (fuzz/fuzz-scenarios.ts) e CodeQL/Semgrep. Teste/evidência: src/engine/__tests__/adversarial.test.ts e scenarios.test.ts. |
| 3 | Supply chain/pacote malicioso | aplicável | Prevenção: package-lock.json com npm ci; build sem sourcemap de produção (vite.config.ts). Detecção: Trivy, Socket, dependency-review e Dependabot npm+actions. Teste/evidência: jobs trivy/socket/dependency-review em ci.yml. |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | Prevenção: UI só com textContent (src/ui/app.ts), CSP script-src 'self' e connect-src 'self' em index.html, frame-buster com try/catch em src/main.ts. Detecção: console-check real via CDP e ZAP. Teste/evidência: job console em ci.yml e adversarial.test.ts. |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | Prevenção: jogo de treino sem login, sem pedido de credencial e sem link de pagamento — o conteúdo ensina a reconhecer phishing, não o pratica. Detecção: canário A49 nominal e security.txt público. Teste/evidência: canary-trava.yml e SECURITY.md. |
| 9 | Segredo vazado | aplicável | Prevenção: nenhum segredo no cliente; recordes locais não contêm credencial. Detecção: Gitleaks + TruffleHog (secret-scan.yml) e pre-commit. Teste/evidência: job gitleaks em ci.yml com .gitleaks.toml useDefault. |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | aplicável | Prevenção: cenários com tetos de tamanho/quantidade no schema Zod e motor com passos limitados pelas 72h do jogo; sem servidor para sobrecarregar. Detecção: fuzz de cenários com entradas extremas. Teste/evidência: fuzz/fuzz-scenarios.ts e engine.test.ts. |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | Prevenção: actions por SHA + actions.lock, permissões mínimas, sem pull_request_target. Detecção: zizmor, Scorecard e lockfile em CI. Teste/evidência: jobs zizmor/lockfile em ci.yml. |
| 20 | Conta bot/GitHub roubada | aplicável | Prevenção: publicação só pelo pages.yml; CODEOWNERS define dono. Detecção: canário A49, uptime da página e ZAP. Teste/evidência: docs/INCIDENT-RESPONSE.md. |
| 21 | KEV sem patch | aplicável | Prevenção: lockfile congelado e npm ci reproduzível. Detecção: Trivy + Dependabot npm/actions e KEV×inventário acima; bump major de TS/Vite aguarda decisão registrada na auditoria. Teste/evidência: job trivy em ci.yml. |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente: sem app mobile nem loja de aplicativos — é web estática no navegador; storage local coberto na linha 29 — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | Prevenção: mantenedor único em CODEOWNERS; nenhum dado de jogador entra no repo. Detecção: Gitleaks no histórico. Teste/evidência: revisão de PR com dependency-review. |
| 28 | Físico: tela/dispositivo | aplicável | Prevenção: recordes ficam no navegador do jogador; tela exposta mostra só pontuação local, sem conta. Detecção: não há sessão para sequestrar. Teste/evidência: records.ts grava só melhor pontuação por cenário. |
| 29 | Privacidade/LGPD/RIPD | aplicável | Prevenção: nenhum dado pessoal é coletado — recordes são pontuação por cenário em localStorage, sem nome, sem envio (connect-src 'self'). Detecção: CSP e ausência de chamada externa conferidas no build. Teste/evidência: records.ts saneia e bloqueia chaves __proto__/constructor/prototype. |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | aplicável | Prevenção: estado da partida é síncrono e local; gravação de recorde é leitura-saneamento-escrita numa única função sem concorrência de rede. Detecção: testes de recorde adulterado. Teste/evidência: adversarial.test.ts (recordes) e records.ts:14-71. |
| 32 | DNS takeover/email spoof | aplicável | Prevenção: site no github.io padrão, sem domínio próprio nem DNS do projeto. Detecção: uptime.yml e canário A49. Teste/evidência: ausência de CNAME no repo. |
| 33 | Localhost/dev server exposto | aplicável | Prevenção: vite.config.ts sem host/allowedHosts — dev server só em loopback por padrão. Detecção: revisão de config e zizmor. Teste/evidência: vite.config.ts conferido na auditoria 14/12/2026. |
| 34 | Extensão editor/navegador maliciosa | aplicável | Prevenção: CSP script-src 'self' bloqueia script de extensão na página do jogo. Detecção: console-check via CDP falha com mensagem estranha. Teste/evidência: job console em ci.yml. |
| 35 | Malware que chama LLM/agente atacante | aplicável | Prevenção: sem LLM/agente no jogo; cenário é dado validado por schema, nunca instrução. Detecção: Zod strict rejeita campo inesperado. Teste/evidência: scenarios.test.ts e fuzz de cenários. |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente: sem servidor nem log central; recordes locais não são log — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | Prevenção: jogo em pt-BR com botões reais e textos de tela inicial verificados no console-check; relógio em canvas tem equivalente textual na tela. Detecção: console silencioso via CDP e ZAP. Teste/evidência: docs/MATRIZ-TESTES.md (axe/visual como gap declarado). |
