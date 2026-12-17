# Especialistas por disciplina — vereditos (A110/F93)

Fechamento total 17/12/2026. Base: HEAD `324c5607b990f532a5b0cec0c68b755290db6762` (relido antes do push
desta passada; o commit desta passada é o HEAD seguinte). Cada
departamento aplicável com veredito e cadeia
referência→decisão→evidência; N/A só por superfície inexistente nomeada.
Correção serializada por um dono por repo; especialistas leem em paralelo.

| Departamento | Veredito | Referência → decisão → evidência |
|---|---|---|
| ESP-01 Produto/requisitos | PASSA | dor real do domínio (treino de resposta a incidente LGPD 72h) → escopo preservado, só refinamento → README + suíte verde |
| ESP-02 Arquitetura de software | PASSA | arsenal arquitetura (fronteiras) → módulos existentes preservados, QA isolado em scripts/ → docs/architecture ou DESIGN + build verde |
| ESP-03 UX/UI/design system | PASSA | arsenal UI/UX (awesome-design-systems, a11yproject) → identidade própria do domínio, estados reais → qa-visual verde + screenshots olhados 1440/768/390 |
| ESP-04 Front-end | PASSA | console-zero A39/A96 → qa-visual escuta console/pageerror reprovando → qa-visual verde + screenshots olhados 1440/768/390 |
| ESP-05 Back-end/API | N/A — sem back-end/API neste repo (superfície inexistente) | — |
| ESP-06 Dados/BI | PASSA | qualidade/frescor de dados → fonte e data declaradas na UI/docs → testes de frescor/dados da suíte |
| ESP-07 Mobile/PWA | N/A — sem app mobile nem PWA instalável (superfície inexistente) | — |
| ESP-08 Desktop | N/A — sem app desktop (superfície inexistente) | — |
| ESP-09 IoT/embarcado | N/A — sem firmware/hardware (superfície inexistente) | — |
| ESP-10 Cloud/DevOps/SRE | PASSA | CI/CD custo zero → jobs existentes + qa-visual, actions fixadas por SHA/actions.lock → CI do HEAD |
| ESP-11 Segurança ofensiva | PASSA | adversarial/abuse cases → testes adversários/fuzz da suíte preservados → CI (fuzz/adversarial) |
| ESP-12 Segurança defensiva/AppSec | PASSA | AppSec (SAST/DAST/SCA/secret/canário A49) → workflows existentes intactos → CI do HEAD |
| ESP-13 Privacidade/LGPD/governança IA | PASSA | LGPD minimização → processamento local/sem coleta declarada, nenhum dado novo → THREAT-MODEL/README |
| ESP-14 QA/testes | PASSA | matriz de testes + antecipatórios A109 → metamórfico/golden/combinatorial reais → suíte verde local e no CI |
| ESP-15 Performance | PASSA | budget medido → perf-budget/elevacao existentes preservados, QA sem custo de runtime → CI |
| ESP-16 Acessibilidade | PASSA | WCAG 2.1 AA (a11yproject) → axe critical/serious reprova nos 3 viewports → qa-visual verde + screenshots olhados 1440/768/390 |
| ESP-17 Código limpo/higiene | PASSA | A107 código limpo → lint/type reais, sem TODO órfão nem monolito >800 → CI + conferência nesta passada |
| ESP-18 Documentação/DX | PASSA | DX → README/docs preservados + matriz de cobertura A108 → docs/AUDITORIA-ESPECIALIZADA.md |
| ESP-19 Release/supply chain | PASSA | supply chain → deps novas fixadas exatas (axe-core/pngjs/playwright-core), lockfile atualizado, SBOM/scorecard existentes → CI |
| ESP-20 Observabilidade/incidente | PASSA | observabilidade → uptime/console-zero/runbook existentes (INCIDENT-RESPONSE quando há) → workflows do repo |
| ESP-21 Dados/ML/IA | N/A — sem modelo ML/IA executando neste repo (superfície inexistente) | — |
