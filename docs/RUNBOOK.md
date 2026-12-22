# Runbook de operação: Brecha 72h

Superfície: jogo web estático em Vite e TypeScript publicado no GitHub Pages, com motor de cenários em `src/engine/`, cenários em JSON em `src/data/scenarios/` e progresso guardado no cofre local cifrado (`src/ui/cofre.ts`, IndexedDB). Não há servidor próprio nem dado de usuário fora do navegador.

Este runbook é o procedimento de incidente deste projeto (ESP-20,
observabilidade e incidente). O objetivo de disponibilidade e o
orçamento de erro estão em `docs/SLO.md`; a resposta a incidente de
segurança, quando existir, está em `docs/INCIDENT-RESPONSE.md`.

## Sintomas e primeiros sinais

- Site publicado responde 404, tela branca ou HTML sem o bundle, com o workflow de uptime vermelho.
- O relógio das 72 horas anda errado, pula etapa ou não desconta o tempo da decisão, quebrando a regra central do jogo.
- Um cenário (bucket, ex-funcionário ou ransomware) não carrega, carrega vazio ou mostra texto de outro cenário.
- Progresso e registros somem ao recarregar, ou o cofre pede para recomeçar sem motivo: suspeita de falha de IndexedDB ou de migração do dado legado.
- Erro no console do navegador na abertura, mesmo com a página respondendo 200.

## Onde olhar: logs, métricas e health

- Actions do repositório: `uptime.yml` (disponibilidade), `pages.yml` (publicação), `ci.yml` (testes, cobertura, build) e `frescor-dados.yml` (frescor dos cenários).
- Console do navegador na página publicada, com a aba de rede aberta: bundle, CSS e JSON de cenário precisam responder 200.
- Local: `npm run test:coverage`, `npm run build` e `node scripts/console-check.mjs` reproduzem o estado do CI.
- Dado local: IndexedDB e localStorage do navegador afetado, nunca apagados antes de exportar o que der.
- Alerta nunca fecha por silêncio: só fecha com a recuperação
  verificada ao vivo, do mesmo jeito que um usuário veria.

## Diagnóstico passo a passo

1. Confirme ao vivo como espectador: abra o site publicado em janela anônima e jogue a primeira decisão de um cenário.
2. Se o HTML responde mas a tela fica branca, compare o hash do bundle publicado com o do último `pages.yml` verde: divergência indica publicação parcial ou cache.
3. Se o relógio ou a pontuação erra, rode os testes de `src/engine/__tests__/` e isole se o defeito está no motor (`engine.ts`, `fine.ts`) ou no dado do cenário em JSON.
4. Se o progresso some, reproduza em perfil limpo e depois com dado legado: falha só no legado aponta a migração do cofre; falha nos dois aponta a gravação cifrada.
5. Anote o HEAD publicado, o horário da primeira falha e o sintoma exato antes de mexer: sem isso o pós-incidente vira chute.

## Mitigação

- Publicação quebrada: reverta para a última versão boa pelo procedimento de rollback abaixo e só investigue com o site de pé.
- Cenário com dado errado: corrija o JSON, rode a suíte do motor e republica; nunca edite o site publicado na mão.
- Cofre falhando: a degradação correta é não gravar em claro e avisar na tela; se algo gravou em claro, trate como incidente de segurança e siga `docs/INCIDENT-RESPONSE.md`.
- Contenha antes de corrigir a causa: serviço de pé com a última
  versão boa vale mais que diagnóstico rápido com o serviço fora.

## Rollback

O procedimento completo está em `docs/ROLLBACK.md`. Resumo de
incidente: identifique a última versão boa pelo histórico de
publicações e Releases, volte para ela sem apagar dado local de
usuário, confirme ao vivo como espectador e só então investigue a
versão quebrada fora do ar. Rollback não é correção: a causa volta
como item rastreado com teste de regressão antes de republicar.

## Alerta por taxa de queima do orçamento de erro

SLO vigente em `docs/SLO.md`: 99% em janela móvel de 30 dias, ou
seja, orçamento de erro de 1% das verificações. A taxa de queima é
a taxa de erro observada dividida por 1%: queima de 1x consome o
orçamento exatamente no ritmo do mês; acima disso, o orçamento
acaba antes do fim da janela.

SLI medido: verificações do workflow `.github/workflows/uptime.yml` sobre https://manoelvictord.github.io/brecha-72h/ somadas às checagens manuais registradas em incidente.

| Severidade | Queima | Janela longa | Janela curta | Orçamento consumido | Ação |
|---|---|---|---|---|---|
| Página imediata | 14,4x | 1 h | 5 min | 2% em 1 h | acordar o dono e mitigar agora |
| Página | 6x | 6 h | 30 min | 5% em 6 h | mitigar no mesmo turno |
| Ticket | 3x | 24 h | 2 h | 10% em 24 h | corrigir com prazo no dia seguinte |
| Ticket | 1x | 3 dias | 6 h | 10% em 3 dias | planejar a correção na semana |

A janela curta confirma que a queima continua agora e evita alerta
por um pico já resolvido: as duas janelas precisam estar acima do
limiar ao mesmo tempo. Com SLO de 99%, queima de 14,4x significa
taxa de erro de 14,4% sustentada; 6x significa 6%; 3x significa 3%.

Tradução para a medição real deste projeto: o probe atual roda 1 vez ao dia, então uma única falha já consome 1 de cerca de 30 verificações do mês e estoura sozinha o orçamento de 1%: trate qualquer falha do probe diário como alerta rápido até o probe passar a horário, quando valem as janelas da tabela sem tradução.

Orçamento estourado no mês congela publicação de funcionalidade
nova até a confiabilidade voltar: só entra correção de incidente,
segurança e dado errado, registrada no CHANGELOG.

## Escalação

- Dono do projeto: Manoel Victor Duarte. Incidente de página
  imediata, veredito ou dado errado no ar e suspeita de segurança
  sobem para ele na hora, com sintoma, horário da primeira falha,
  HEAD publicado e o que já foi tentado.
- Quem detectar abre issue no repositório com esses quatro dados e
  mantém a issue como registro único do incidente até o fechamento.
- Suspeita de segurança segue também `SECURITY.md` e, quando
  existir, `docs/INCIDENT-RESPONSE.md`, sem esperar o fim do
  diagnóstico de disponibilidade.

## Pós-incidente

Sem culpa e na mesma passada do fechamento: causa, impacto com
horário de início e fim, orçamento de erro consumido, correção
aplicada, teste de regressão que reprova o defeito antigo e trava
nova no checklist ou no CI quando o defeito puder voltar. O resumo
vai para a issue do incidente e para o CHANGELOG quando o usuário
foi afetado. Se o runbook não cobriu o caso, ele é atualizado no
mesmo commit da correção.
