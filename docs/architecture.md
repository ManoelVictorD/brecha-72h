# Brecha 72h — Arquitetura

> Método em 4 passos (system-design-primer): contexto → containers →
> componentes → decisões (ADRs).

## 1. Contexto

**Problema:** resposta a incidente se aprende em PDF. Equipes brasileiras
nunca treinam o relógio legal da LGPD sob pressão — comunicar a ANPD e os
titulares, preservar evidência, conter o dano — com o prazo correndo.

**Usuário:** qualquer pessoa que precise entender (ou treinar) resposta a
incidente com dados pessoais no Brasil — estudantes, profissionais de
segurança, DPOs, gestores.

**Restrições:**

- 100% local: sem backend, sem conta, sem custo, sem dado pessoal saindo do
  navegador (o jogo lida com um tema sensível — LGPD — e não pode ele mesmo
  coletar dado nenhum).
- pt-BR em tudo que o usuário vê; código e nomes técnicos em inglês.
- Jogável no celular e no desktop; GitHub Pages como hospedagem gratuita.

## 2. Containers

```
┌─────────────────────────────┐
│  Navegador do jogador       │
│  ┌───────────────────────┐  │
│  │  Brecha 72h (SPA)     │  │
│  │  Vite + TypeScript    │  │
│  │  DOM (UI) + Canvas 2D │  │
│  │  (relógio/linha tempo)│  │
│  └───────────┬───────────┘  │
│              │ localStorage │
│              ▼              │
│  Recordes (brecha72h:records)│
└─────────────────────────────┘
        ▲
        │ (nenhuma rede após o carregamento)
   GitHub Pages (estático)
```

Um único container: a SPA servida pelo GitHub Pages. Não há servidor, API,
banco ou serviço externo em runtime.

## 3. Componentes

```
src/
├─ engine/               # Motor do jogo — PURO, sem DOM/Canvas
│  ├─ types.ts           # Estado, Carta, Evento, Cenário, Relatório
│  ├─ engine.ts          # createGame, applyDecision, availableCards,
│  │                      #   evaluateEnd, computeScore, buildReport,
│  │                      #   findWinningPath, stateBeforeDecision
│  ├─ fine.ts            # Calculadora de multa (LGPD art. 52 +
│  │                      #   Res. CD/ANPD nº 4/2023) — centavos inteiros
│  ├─ scenarios.ts       # Esquema Zod dos cenários + validação
│  └─ __tests__/         # engine.test.ts, fine.test.ts, scenarios.test.ts
├─ data/scenarios/       # ransomware.json, ex-funcionario.json, bucket.json
├─ render/
│  └─ clock.ts           # Canvas 2D: relógio circular + linha do tempo
├─ ui/
│  ├─ app.ts             # Telas (home, jogo, relatório) + calculadora
│  └─ records.ts         # Recordes em localStorage
├─ main.ts + style.css
```

### O motor é puro — decisão arquitetural central

`applyDecision(estado, carta) → novoEstado` é função pura: mesmas entradas,
mesma saída, sem mutação do estado de entrada. Isso permite:

- **testar 100% sem navegador** (51 testes, incluindo busca em profundidade
  de caminho de vitória);
- **modo "rever decisão"**: reconstruir o estado antes de qualquer decisão
  (`stateBeforeDecision`) e simular a carta alternativa
  (`simulateAlternative`) — o "e se eu tivesse feito diferente?" é só
  re-aplicar a função pura;
- **balanceamento verificável**: o teste "cenário vencível" prova que existe
  ao menos um caminho de vitória em cada cenário.

### Cenários em JSON

Conteúdo separado do código: um novo cenário é um novo JSON, validado por
Zod no carregamento (esquema em `scenarios.ts`). Custos de horas e efeitos
são ajustáveis sem tocar no código. Regras do esquema: 3–4 cartas por evento,
toda carta com consequência e ao menos uma referência legal, custo total
mínimo ≤ 72h, ids únicos, flags condicionais sempre definidas por alguma
carta.

### Regras do jogo

- Relógio de 72h: cada decisão consome horas. Zerar antes do último evento =
  derrota por tempo.
- Medidores 0–100: contenção, evidência, reputação. Começam em 10/10/70.
- Vitória ao fim dos eventos: contenção e evidência mínimas (por cenário) +
  ANPD e titulares comunicados (LGPD, art. 48) + reputação mínima.
- Pontuação 0–1000: tempo restante (250) + contenção (250) + evidência (200)
  + reputação (100) + comunicação (200 — mais pontos quando feita em até 24h).
- Multa estimada: calculada do estado da partida
  (`estimateFineCents`) — grau e dano do cenário + atenuantes/agravantes
  acumulados pelas decisões.

### Canvas só para o visual

Canvas 2D desenha apenas o relógio circular e a linha do tempo das decisões.
Toda interação (cartas, botões, formulário) é DOM — acessível por teclado e
por leitor de tela, e testável sem renderização.

## 4. Decisões (ADRs)

### ADR-001 — Sem framework de UI (DOM + CSS puro)

**Contexto:** cartas, painéis e formulários são DOM simples; Canvas só para
o relógio. **Decisão:** sem React/Vue — menos dependência, build menor,
nenhum risco de hidratação. **Consequência:** a UI é código imperativo
(`ui/app.ts`); aceitável para o tamanho do jogo.

### ADR-002 — Sem engine de jogo (Canvas 2D, não Godot/Unity)

**Contexto:** jogo de decisão por turnos, sem física nem animação complexa.
**Decisão:** TypeScript + Canvas 2D + Vite. **Consequência:** jogo leve
(~130 kB JS), roda em qualquer navegador, sem instalação.

### ADR-003 — Dinheiro em centavos inteiros

**Contexto:** a calculadora de multa lida com valores até R$ 50 milhões.
**Decisão:** todo cálculo monetário em centavos inteiros (nunca float).
**Consequência:** sem erro de arredondamento; testes usam valores exatos.

### ADR-004 — Relógio de 72h como simplificação de treino

**Contexto:** a regra real brasileira é 3 dias úteis (Res. CD/ANPD nº
15/2024, art. 6º), não 72h corridas — os 72h são do GDPR europeu.
**Decisão:** o jogo usa 72h corridas como relógio de treino (equivalente
aproximado a 3 dias) e explica a regra real no jogo e no README.
**Consequência:** o jogo é honesto sobre a simplificação e ensina a regra
real junto com a mecânica.

### ADR-005 — Dosimetria com alíquota interpolada

**Contexto:** o Apêndice I da Res. CD/ANPD nº 4/2023 traz a alíquota como
faixa por grau e grau do dano, não um valor único.
**Decisão:** interpolar linearmente dentro da faixa conforme o grau do dano
(0→mínimo, 3→máximo) e documentar como aproximação didática.
**Consequência:** a calculadora é "estimativa educativa", nunca parecer
jurídico — disclaimer no jogo, no README e no código (`fine.ts`).

### ADR-006 — Tudo local, sem backend

**Contexto:** custo zero e privacidade (tema LGPD).
**Decisão:** sem servidor, sem analytics, sem conta. Recordes em
localStorage. **Consequência:** sem multiplayer, sem sincronização — fora
da v1 por decisão deliberada.

## Próximos passos / Roadmap (v2)

- **Editor de cenários:** criar/editar cenários no navegador (JSON com
  validação visual) e compartilhar por arquivo.
- **Mais cenários:** vazamento por fornecedor (operador), incidente em órgão
  público (sem multa pecuniária — só sanções não pecuniárias, art. 52, §3º),
  ataque à cadeia de suprimentos.
- **Modo treino guiado:** após cada decisão, explicação do porquê (hoje o
  "porquê" aparece no relatório final).
- **Modo cronometrado real:** o relógio corre em tempo real (1 segundo de
  jogo = 1 minuto de incidente), com pausa.
- **Acessibilidade:** modo alto contraste e narração das cartas.
- **PWA:** instalável e offline (o jogo já é 100% local; falta o manifest).
- **Cenários gerados por IA:** fora da v1 — só com revisão humana de cada
  afirmação legal, para não inventar artigo nenhum.
