# Teste adversário — brecha-72h (A21)

> Executado em 2026-12-07, antes do push da correção da baseline v2.3, como
> suíte automatizada em `src/engine/__tests__/adversarial.test.ts` (29
> vetores). Nenhum vetor burlou uma defesa sem correção — os 29 passam.
> Dois achados reais foram corrigidos na mesma passada (regra 23), antes
> do push — ver "Falhas encontradas".

## Superfície

O app é um jogo estático (sem servidor, sem login, sem dado enviado). A
superfície é o motor do jogo (`applyDecision`), a calculadora de multa da
LGPD (`calculateFine`), o validador de cenários (`parseScenario`, Zod) e os
recordes locais (`localStorage`). A UI constrói todo texto visível com
`textContent` — nunca `innerHTML` com conteúdo de cenário (verificado por
busca no código: zero ocorrências de `innerHTML` em `src/`).

## Vetores tentados e resultado

| # | Vetor | Alvo | Resultado |
|---|---|---|---|
| 1 | Carta com `costHours: -10` construída à mão | `applyDecision` | ⚠️ ENCONTRADO E CORRIGIDO — o relógio inflava para 82h; agora é travado em 0..72h |
| 2 | Carta com `costHours: 1000` | `applyDecision` | ✅ BLOQUEADO — relógio zera, derrota por tempo, sem hora negativa |
| 3 | Efeitos +1000/−1000/500 | `applyDecision` | ✅ BLOQUEADO — medidores travados em 0..100 |
| 4 | Decisão após o fim da partida | `applyDecision` | ✅ BLOQUEADO — lança erro |
| 5 | Carta de outro evento | `applyDecision` | ✅ BLOQUEADO — "não pertence ao evento atual" |
| 6 | Carta condicional sem o pré-requisito | `applyDecision` | ✅ BLOQUEADO — "não está disponível" |
| 7 | Comunicar a ANPD duas vezes | `applyDecision` | ✅ CORRETO — a hora é marcada só na primeira |
| 8 | Estado fabricado (horas 200, medidores 500 / negativos) | `computeScore` | ✅ BLOQUEADO — placar travado em 0..1000 |
| 9 | Rever decisão com índice fora do log (99) | `stateBeforeDecision` | ✅ CORRETO — reexecuta só o que existe, sem quebrar |
| 10 | Cenário sem eventos | `findWinningPath` | ✅ CORRETO — `null`, sem crash |
| 11 | Faturamento nulo, negativo e zero | `calculateFine` | ⚠️ ENCONTRADO E CORRIGIDO — faturamento −1 dava multa final de −1 centavo; agora cai na faixa fixa do Apêndice II (R$ 6.750–15.750) |
| 12 | Faturamento gigante (`MAX_SAFE_INTEGER`) | `calculateFine` | ✅ BLOQUEADO — multa respeita o teto de R$ 50 milhões |
| 13 | Agravantes e atenuantes no máximo, juntos | `calculateFine` | ✅ BLOQUEADO — multa entre 0 e o teto, nunca negativa |
| 14 | Grau `gravissima` | `calculateFine` | ✅ BLOQUEADO — `TypeError` alto, nunca multa silenciosa |
| 15 | Grau do dano 5 (fora de 0..3) | `calculateFine` | ✅ BLOQUEADO — alíquota extrapola, mas o teto legal segura |
| 16 | Vantagem econômica gigante + renúncia ao recurso | `calculateFine` | ✅ BLOQUEADO — multa dentro do teto, nunca negativa |
| 17 | Carta com custo 0/−5/73/1,5 e efeito +101 | `parseScenario` | ✅ BLOQUEADO — Zod rejeita |
| 18 | Ids duplicados; caminho mínimo acima de 72h | `parseScenario` | ✅ BLOQUEADO — Zod rejeita com motivo |
| 19 | Grau/dano fora do permitido; chave desconhecida | `parseScenario` | ✅ BLOQUEADO — Zod rejeita (esquema `strict`) |
| 20 | Menos de 3 eventos; menos de 3 cartas por evento | `parseScenario` | ✅ BLOQUEADO — Zod rejeita |
| 21 | Título `<script>alert(1)</script>` | `parseScenario` + UI | ✅ BLOQUEADO (como execução) — passa na validação como texto; a UI usa `textContent`, sem `innerHTML` |
| 22 | `localStorage` com JSON corrompido, `null`, texto, número e `[]` | `loadRecords` | ⚠️ ENCONTRADO E CORRIGIDO — o array `[]` passava (em JS, array é `object`) e depois perdia os recordes em silêncio; agora devolve `{}` |
| 23 | Recorde adulterado (placar texto, vitórias negativas) | `saveReport` | ⚠️ ENCONTRADO E CORRIGIDO — virava `NaN`; agora os valores são saneados (número finito ≥ 0 ou 0) |
| 24 | Recorde válido | `saveReport` | ✅ CORRETO — melhor placar preservado, contadores somam |
| 25 | Relatório de estado fabricado | `buildReport` | ✅ CORRETO — placar dentro de 0..1000 |

## Falhas encontradas durante o teste (todas corrigidas antes do push)

1. **Relógio inflável (vetor 1)** — `applyDecision` não travava o teto do
   relógio: uma carta com custo negativo (só construível à mão — o
   `parseScenario` rejeita `costHours` fora de 1..72) deixava
   `hoursRemaining` acima de 72h. Corrigido: `hoursRemaining` é travado
   em `0..TOTAL_HOURS` em `src/engine/engine.ts`.
2. **Multa negativa (vetor 11)** — `calculateFine` calculava o teto como
   2% do faturamento mesmo quando ele era ≤ 0: faturamento −1 dava teto
   −1 e multa final de −1 centavo; faturamento 0 dava multa 0. Corrigido:
   sem faturamento apurável (nulo, zero ou negativo), o teto é o limite
   absoluto de R$ 50 milhões (`src/engine/fine.ts`).
3. **Recordes perdidos com array (vetores 22–23)** — `loadRecords`
   aceitava `[]` como recordes válidos e `saveReport` propagava `NaN` de
   valores adulterados. Corrigido: rejeição de array e saneamento dos
   números em `src/ui/records.ts`.

## Risco residual conhecido

- **Recordes são locais e falsificáveis:** quem edita o próprio
  `localStorage` pode forjar um placar — não há servidor para validar.
  Aceito: o recorde é vaidade local, não credencial; a falsificação só
  afeta o navegador de quem falsifica.
- **Cenário com título malicioso passa na validação:** é texto, e a UI o
  renderiza com `textContent`. A defesa é a renderização, não o esquema.
  Gatilho de revisita: qualquer introdução de `innerHTML` no app.

## Como reproduzir

```bash
npm test   # inclui src/engine/__tests__/adversarial.test.ts (29 vetores)
```
