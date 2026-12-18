# Brecha 72h

![CI](https://github.com/ManoelVictorD/brecha-72h/actions/workflows/ci.yml/badge.svg)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)

**Treine resposta a incidente com o relógio legal da LGPD — 72 horas, ANPD, titulares, preservação de evidência. Jogo em pt-BR, 100% local.**

Jogue agora: **https://manoelvictord.github.io/brecha-72h/**

## A dor

Resposta a incidente se aprende em PDF. Ninguém treina o relógio legal da
LGPD sob pressão — e quando o incidente real chega, a equipe descobre na hora
que comunicar a ANPD, avisar os titulares e preservar evidência são decisões
que competem entre si, com o prazo correndo.

## O jogo

Você é o responsável pela resposta. O relógio marca 72 horas. A cada evento,
você escolhe uma carta de decisão — cada uma custa horas e muda o estado da
resposta: **contenção**, **evidência**, **reputação** e a **multa estimada**.

### 3 cenários jogáveis

| Cenário | O incidente | Classificação |
| ------- | ----------- | ------------- |
| **Ransomware na Varejista Prisma** | Criptografia em massa e vazamento de dados de 38 mil clientes | Grave · dano 2/3 |
| **O ex-funcionário** | Acesso indevido ao CRM por credencial de funcionário desligado | Média · dano 1/3 |
| **Bucket aberto na nuvem** | Bucket público expôs dados de 8.200 alunos, incluindo menores | Grave · dano 2/3 |

### O que o jogo tem

- **Relógio de 72h sempre visível** — cada decisão consome horas; zerar o
  relógio antes do fim é derrota.
- **Cartas de decisão** — 3–4 opções por evento, com custo e benefício
  explícitos, e cartas que só aparecem quando o pré-requisito foi cumprido
  (ex.: restaurar o backup só depois de isolar a rede).
- **Calculadora de multa** — estimativa pela LGPD (art. 52, II) com a
  metodologia da Resolução CD/ANPD nº 4/2023: valor-base por alíquota ×
  faturamento, agravantes e atenuantes, teto de 2% do faturamento e de
  R$ 50 milhões por infração. Também disponível avulsa na tela inicial.
- **Relatório final** — pontuação, linha do tempo das decisões, o que você
  acertou e errou (com o porquê), e as referências legais citadas na partida.
- **Rever decisão** — no relatório, veja o que teria acontecido se você
  tivesse jogado a outra carta naquele momento.
- **Recordes locais** — melhor pontuação por cenário, salva no seu navegador.

## Como rodar em 5 minutos

```bash
git clone https://github.com/ManoelVictorD/brecha-72h.git
cd brecha-72h
npm ci       # instala exatamente o package-lock.json
npm test     # suíte Vitest (motor, multa, cenários, adversarial)
npm run dev  # abre em http://localhost:5173
```

Build de produção:

```bash
npm run build   # gera dist/ (typecheck + Vite)
npm run lint    # ESLint
```

Requisitos: Node.js 20+ e npm.

## Regra legal real vs. relógio do jogo

O relógio de **72 horas** é o relógio de treino do jogo. A regra real
brasileira: a LGPD (art. 48) exige comunicar o incidente à ANPD e aos
titulares quando houver risco ou dano relevante, e a **Resolução CD/ANPD
nº 15/2024 (art. 6º)** fixa o prazo em **3 dias úteis** contados da ciência
de que o incidente afetou dados pessoais (complementação em até 20 dias
úteis). O jogo explica isso na tela inicial e no relatório.

## A calculadora de multa (estimativa educativa)

Metodologia verificada na **Resolução CD/ANPD nº 4/2023** (Regulamento de
Dosimetria e Aplicação de Sanções Administrativas), em 4 etapas:

1. **Classificação** — leve, média ou grave.
2. **Valor-base** — alíquota × (faturamento − tributos): leve 0,08%–0,15%;
   média 0,13%–0,50%; grave 0,45%–1,50%, variando pelo grau do dano (0–3).
   Sem faturamento apurável, valem as faixas fixas do Apêndice II.
3. **Ajuste** — valor-base × (1 + % agravantes − % atenuantes):
   reincidência, descumprimento de medidas, cessação voluntária, boas
   práticas e governança (20%), mecanismos internos (20%), cooperação (5%).
4. **Limites** — teto: menor entre 2% do faturamento e R$ 50 milhões por
   infração (LGPD, art. 52, II); piso: dobro da vantagem econômica auferida;
   desconto de 25% por renúncia ao recurso + pagamento em 20 dias úteis.

**Atenção:** o Apêndice I traz a alíquota como faixa, não como valor único —
o jogo interpola linearmente dentro da faixa conforme o grau do dano. É uma
aproximação didática. A ANPD aplica a metodologia completa caso a caso, com
ampla defesa. **A calculadora é uma estimativa educativa, não parecer
jurídico.** Fontes anotadas em `src/engine/fine.ts`.

## Stack

| Peça | Escolha |
| ---- | ------- |
| Linguagem | TypeScript |
| Build | Vite 6 |
| Render | Canvas 2D (só relógio e linha do tempo) + DOM + CSS (toda interação) |
| Dados | Cenários em JSON, validados por Zod |
| Testes | Vitest (51 testes) |
| Hospedagem | GitHub Pages (estático, grátis) |
| CI | GitHub Actions (lint + testes + build + `npm audit` + Gitleaks histórico completo + Trivy) |

## Arquitetura

Ver [`docs/architecture.md`](docs/architecture.md) — método em 4 passos
(contexto, containers, componentes, decisões/ADRs) e o roadmap da v2.
Modelo de ameaça em [`docs/THREAT-MODEL.md`](docs/THREAT-MODEL.md).

O motor do jogo é puro (`applyDecision(estado, carta) → novoEstado`), sem
Canvas — testável 100% sem navegador. Canvas só desenha o relógio e a linha
do tempo.

## Segurança e privacidade

- Jogo 100% local: nenhum dado sai do seu navegador; recordes ficam em
  `localStorage`; sem backend, sem conta, sem analytics.
- Sem segredos no código, no histórico ou nos logs.
- Ver [`SECURITY.md`](SECURITY.md) para reportar vulnerabilidades.

## Próximos passos / Roadmap (v2)

A v1 é a versão recomendada; as expansões abaixo já estão definidas e documentadas (sem promessa de prazo):

- **Editor de cenários** — criar/editar cenários no navegador (JSON com validação visual) e compartilhar por arquivo.
- **Mais cenários** — vazamento por fornecedor (operador), incidente em órgão público (sem multa pecuniária — só sanções não pecuniárias, art. 52, §3º), ataque à cadeia de suprimentos.
- **Modo treino guiado** — após cada decisão, explicação do porquê (hoje o "porquê" aparece no relatório final).
- **Modo cronometrado real** — o relógio corre em tempo real (1 segundo de jogo = 1 minuto de incidente), com pausa.
- **Acessibilidade** — modo alto contraste e narração das cartas.
- **PWA** — instalável e offline (o jogo já é 100% local; falta o manifest).

Detalhes em [`docs/architecture.md`](docs/architecture.md).

## Licença

MIT — ver [`LICENSE`](LICENSE).

Este repositório tem um canário de detecção (tripwire) plantado: https://canarytokens.com/feedback/stuff/94ob3nqdeps9tfo84ry7iyqn9/contact.php


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
