# Especialistas por disciplina — vereditos (A110/F93)

Fechamento total 17/12/2026. Base: HEAD `9531aac8b8f49b15e78ae888a00984a23570684e` (relido antes do push
desta passada; o commit desta passada é o HEAD seguinte). Cada
departamento aplicável com veredito e cadeia
referência→decisão→evidência, com método nomeado, critério verificável
e ferramenta real; N/A só por superfície inexistente nomeada. Correção
serializada por um dono por repo; especialistas leem em paralelo.
Divergência resolve-se por evidência/critério da disciplina, nunca média.

| Departamento | Veredito | Referência/método → decisão → evidência/critério |
|---|---|---|
| ESP-01 Produto/requisitos | PASSA | método JTBD/critérios de aceite, dor real (treino de resposta a incidente LGPD 72h) → escopo preservado, só refinamento → README + suíte verde |
| ESP-02 Arquitetura de software | PASSA | método fronteiras/ADR (arsenal arquitetura) → módulos preservados, QA isolado em scripts/ → docs de arquitetura/DESIGN + build verde |
| ESP-03 UX/UI/design system | PASSA | método design system por tokens + rubrica personalidade/overflow/sobreposição/corte (arsenal UI/UX: awesome-design-systems, a11yproject, lucide) → identidade própria do domínio, estados reais → qa-visual + screenshots olhados 1440/768/390 |
| ESP-04 Front-end | PASSA | método console-zero A39/A96, critério zero mensagens (Playwright page.on console/pageerror/requestfailed) → qa-visual + screenshots olhados 1440/768/390 |
| ESP-05 Back-end/API | N/A — sem back-end/API neste repo (superfície inexistente) | — |
| ESP-06 Dados/BI | PASSA | método qualidade/frescor de dados, critério fonte+data+validade declaradas → UI/docs + testes de dados da suíte |
| ESP-07 Mobile/PWA | N/A — sem app mobile nem PWA instalável (superfície inexistente) | — |
| ESP-08 Desktop | N/A — sem app desktop (superfície inexistente) | — |
| ESP-09 IoT/embarcado | N/A — sem firmware/hardware (superfície inexistente) | — |
| ESP-10 Cloud/DevOps/SRE | PASSA | método CI/CD custo zero, actions pinadas por SHA + actions.lock, critério CI verde no HEAD → workflows do repo |
| ESP-11 Segurança ofensiva | PASSA | método abuse cases/adversarial (OWASP), critério suíte adversarial/fuzz verde → CI |
| ESP-12 Segurança defensiva/AppSec | PASSA | método AppSec OWASP ASVS (SAST/DAST/SCA/secret-scan/canário A49), critério workflows de segurança verdes → CI do HEAD |
| ESP-13 Privacidade/LGPD/governança IA | PASSA | método LGPD minimização/base legal (ANPD), nenhum dado pessoal novo coletado e recordes locais cifrados pelo cofre AES-GCM em `src/ui/cofre.ts` com migração do legado, exportar e apagar provados em `tests/cofre-records.test.ts` |
| ESP-14 QA/testes | PASSA | método matriz 51 camadas + antecipatórios A109 (metamórfico/golden/combinatorial), critério suíte verde local e no CI | resolução ESP-14 2026-12-21: 12 linhas GAP da MATRIZ-TESTES fechadas (9 teste novo no CI, 1 evidência existente citada, 2 N/A por superfície); matriz sem GAP.
| ESP-15 Performance | PASSA | método performance budget medido (bytes/load, ratchet), critério dentro do teto → CI |
| ESP-16 Acessibilidade | PASSA | método WCAG 2.1 AA (a11yproject/W3C), ferramenta axe-core, critério zero critical/serious nos 3 viewports → qa-visual + screenshots olhados 1440/768/390 |
| ESP-17 Código limpo/higiene | PASSA | método A107 (lint/format/type reais, TODO com dono, sem monolito >800), critério CI verde + conferência nesta passada |
| ESP-18 Documentação/DX | PASSA | método DX/onboarding (README, exemplos), critério matriz de cobertura A108 registrada → docs/AUDITORIA-ESPECIALIZADA.md |
| ESP-19 Release/supply chain | PASSA | método supply chain (pinning exato, lockfile, SBOM/Scorecard), critério deps novas justificadas e fixadas → CI |
| ESP-20 Observabilidade/incidente | PASSA | método SRE observabilidade (uptime, console-zero, runbook), critério workflows ativos → repo |
| ESP-21 Dados/ML/IA | N/A — sem modelo ML/IA executando neste repo (superfície inexistente) | — |

## Elevação aplicada em 2026-12-18 (ESP-01–21 + catálogo de boas práticas)

Aplicado e verificado nesta passada (sem parecer aguardando decisão):
CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, templates de issue/PR, CODEOWNERS,
ADR 0001, docs/PRODUTO, PRIVACY, SLO/ROLLBACK, release fechada por tag
SemVer com SBOM + atestação (actions por SHA), concurrency nos workflows,
ZAP fail_action, npm ci --ignore-scripts, skip link + foco visível +
movimento reduzido + CSP + lang + safe-area, teclado/lint/format
executáveis, lighthouserc CWV, editorconfig/gitattributes, robots/OG
quando há UI, dicionário de dados quando há dados. Via API: vulnerability
alerts, automated security fixes, private vulnerability reporting, secret
scanning + push protection, code scanning, branch protection
anti-force/delete, topics/homepage/descrição coerentes.
CHANGELOG criado (ESP-18/19).
N/A só por superfície inexistente, registrado no relatório do grupo 3.

## Onda G1 2026-12-19 — classes novas (wf-codeql-linguagens, gh-workflows-ativos)

- Causa/correcao: gh-workflows-ativos: workflow CI estava disabled_manually e foi reativado via API (PUT actions/workflows/<id>/enable, HTTP 204) antes deste push; preventivo race de caminho em scripts/format-check.mjs, scripts/lint-real.mjs: Dirent (withFileTypes), symlink nao seguido, leitura por fd com fstatSync/O_NOFOLLOW, mesmo comportamento e saida.
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.

## Correção ESP-13 em 2026-12-21 (frente B, passada das 13:30)

Veredito ESP-13 no HEAD deste commit: PASSA. A varredura semanal das
06:45 apontou recordes locais por cenário persistido em claro no navegador a partir do
HEAD anterior `ec1125446858595bc36fa257f664486199edbb49`. Correção aplicada nesta passada: cofre local
WebCrypto em `src/ui/cofre.ts` (AES-GCM 256, chave gerada no aparelho, não
extraível, guardada no IndexedDB, no padrão provado em agenda-simples
e simples-hibrido), migração do dado legado em claro na primeira
carga, fail-closed sem WebCrypto/IndexedDB (nada gravado em claro),
exportar legível por ação da pessoa e apagar que remove o cifrado e a
chave. Prova automatizada em `tests/cofre-records.test.ts`: cifra sem vazar texto claro,
migração do legado, exportar, apagar com cópia antiga indecifrável e
degradação sem gravar em claro. Interface e identidade visual sem
mudança de desenho; só o botão de apagar dados do aparelho foi
acrescentado onde faltava, nas classes já existentes.

## ESP-20: runbook e taxa de queima (2026-12-22)

Procedimento de incidente deste projeto em [`docs/RUNBOOK.md`](RUNBOOK.md): sintomas reais da stack, onde olhar logs, métricas e health, diagnóstico passo a passo, mitigação, rollback, alerta por taxa de queima do orçamento de erro do SLO de 99% (14,4x em 1 h/5 min e 6x em 6 h/30 min, com a tradução para a medição real do projeto), escalação e pós-incidente. Gate executável no CI em `tests/runbook-esp20.test.ts` cobra as seções obrigatórias e os limiares numéricos.

## ESP-17 Código limpo: knip como gate (2026-12-23)

- Veredito: PASSA. Código morto e dependência sem uso viraram gate
  executável: knip 6.57.0 fixado em devDependencies, configuração em
  `knip.json` com as entradas reais do projeto, script `npm run knip` e
  passo próprio no CI (`.github/workflows/ci.yml`) que reprova em
  qualquer achado. Gate rodado localmente com dependências instaladas
  antes do commit.
- Achados da primeira rodada e destino de cada um: 2 dependências apontadas, playwright-core e pngjs, carregadas fora de import nos scripts de QA visual, exceções nomeadas em ignoreDependencies ao lado de k6 (binário externo do teste de carga); 1 dependência não declarada, @eslint/js importada em eslint.config.js e presente só como transitiva, agora declarada na versão já resolvida, 9.39.5. 7 exports mortos e 6 tipos exportados mortos: simulateAlternative sem nenhum uso, declaração removida com o comentário dela; TOTAL_HOURS, MAX_SCORE, cardIsAvailable, FINE_MAX_PERCENT_BPS, WAIVE_APPEAL_DISCOUNT_PERCENT, scenarioSchema, Effects, CardCondition, CardQuality, WinCriteria, LogEntry e GameStatus com uso interno mantido e export removido. Build e suíte completa verdes após a limpeza.
- Exceção nomeada na configuração, quando existe, é só para dependência
  carregada fora de import (leitura do arquivo em `node_modules` ou
  `requireTools`), uso real que o knip não enxerga. Nenhum achado foi
  silenciado sem justificativa e o gate não foi enfraquecido.

## ESP-08 a ESP-14, passada de 2026-12-25 (baseline A175)

HEAD base conferido local e remoto antes da aplicacao: `4c73a5f82770f3c9f3085238196800e5341bb6ba`.
Veredito por disciplina, com referencia, decisao e evidencia. N/A so por
superficie inexistente nomeada, nunca por improbabilidade.

- **ESP-08 Abertura externa validada: N/A.** Sem aplicativo desktop e sem
  Electron neste repositorio, nao ha `shell.openExternal` nem abertura de
  destino externo pelo sistema operacional para validar. Referencia da
  pratica: documentacao de seguranca do Electron.
- **ESP-09 Divulgacao de vulnerabilidade IoT: N/A.** sem firmware, sem aparelho IoT e sem rede de casa: jogo estatico no navegador.
- **ESP-10 Comando de incidente: PASSA.** Secao de comando de incidente
  com comandante, operacoes e comunicacao nomeados e documento vivo do
  estado acrescentada a `docs/INCIDENT-RESPONSE.md`, especifica do cenario deste projeto.
  Referencia: Google SRE Workbook.
- **ESP-11 Injecao no cabecalho Host: N/A.** sem servidor proprio, sem hospedagem virtual, sem link absoluto gerado, sem cache compartilhado e sem redefinicao de senha: pagina estatica no GitHub Pages.
  Referencia: OWASP WSTG-INPV-17.
- **ESP-12 Configuracao segura por padrao: PASSA.** Linha de base por
  ajuste conferida contra o codigo nesta data, na tabela abaixo.
  Referencia: NIST SSDF PW.9.
- **ESP-13 Direitos do titular sem custo: PASSA.** Secao de direitos do
  artigo 18 da LGPD com canal nomeado, sem custo e registro acrescentada
  a `PRIVACY.md`, especifica do dado deste projeto.
- **ESP-14 Tabela de decisao: PASSA.** Teste executavel novo em
  `tests/tabela-decisao-esp14.test.ts` exercendo as colunas viaveis da regra central: aliquota da multa estimada por grau de infracao e grau do dano (`rateBpsFor`).
  Cobertura medida pelas colunas da tabela declarada no proprio teste,
  sem coluna viavel de fora. Referencia: ISTQB, tecnica de tabela de
  decisao, secao 4.2.3.

### Linha de base de configuracao segura por padrao (ESP-12)

| Ajuste | Valor por padrao conferido | Motivo |
| --- | --- | --- |
| CSP da pagina (`index.html`) | `default-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; form-action 'none'` | jogo nao chama rede nem envia formulario |
| Armazenamento local | cofre AES-GCM 256 com chave nao extraivel no IndexedDB; sem WebCrypto ou IndexedDB nada grava em claro | falha fechada, sem texto claro de reserva |
| Dependencias de runtime | nenhuma dependencia de producao no `package.json`, so ferramentas de desenvolvimento | superficie minima publicada |

## ESP-15 a ESP-21 em 2026-12-27

Conferencia das sete praticas no treinador de incidente com prazo de
72 horas. Imagem de conteudo nao existe na tela do cenario, entao
srcset e sizes ficam sem superficie (ESP-15 N/A). O titulo da unica
pagina nomeia o treinador e o prazo (ESP-16). A navegacao abortada de
proposito no roteiro visual ganhou justificativa no proprio catch, e a
varredura nao achou outro bloco vazio (ESP-17). Nasceu o .env.example
com as variaveis dos scripts e do fuzz, sem valor real (ESP-18). A
revisao de dependencias do pull request passou a reprovar severidade
alta, nao apenas listar (ESP-19). O SLO ganhou o criterio de chamado
humano amarrado a contagem errada do prazo (ESP-20). Nao ha treino nem
inferencia: o cenario e regra deterministica (ESP-21 N/A).
