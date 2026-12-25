# Resposta a incidente — brecha-72h (baseline A26)

Plano curto para quando uma vulnerabilidade ou incidente for encontrado
neste repositório. O projeto é um jogo estático publicado no GitHub Pages
(sem servidor, sem conta, sem dado enviado): os únicos dados locais são os
recordes no `localStorage` do navegador de quem joga. O plano é
proporcional a esse escopo.

## 1. Quem age

- **Mantenedor:** Manoel Victor Duarte (victorduarterabelo@gmail.com).
- Reportes chegam por GitHub Security Advisory ou pelo e-mail acima
  (ver `SECURITY.md` — resposta em até 7 dias, correção em até 30 dias).

## 2. Como conter

| Situação | Contenção imediata |
|---|---|
| Segredo commitado por engano | Revogar/girar o segredo no provedor; remover do histórico com `git filter-repo` + force-push via API (nunca só `git revert`); Gitleaks + push protection bloqueiam a reentrada |
| Dependência vulnerável (HIGH/CRITICAL) | Travar a versão no lockfile ou subir para a corrigida; se não houver fix, registrar exceção no THREAT-MODEL (§ "Riscos aceitos") e monitorar o advisory |
| Erro de cálculo (multa ou placar errado) | Corrigir a função em `src/engine/` com teste de regressão que reproduz o caso; avisar na release que os valores da versão afetada devem ser conferidos — a calculadora é educativa, não é parecer jurídico |
| Deploy adulterado (Pages/Actions) | Revogar o deploy (novo push do `main` conhecido-bom); revisar os últimos commits e os runs do CI; girar o `GITHUB_TOKEN` se houver suspeita de vazamento |
| Conteúdo do jogo adulterado (cenário com dado errado) | Corrigir o JSON do cenário + o teste que o cobre; os cenários passam por validação Zod no carregamento (`parseScenario`), então um JSON inválido é erro visível, nunca falha silenciosa |

## 3. Prazos

- **P0 (vazamento de segredo, RCE, cálculo errado em produção):** conter em até **24 h**.
- **P1 (HIGH/CRITICAL em dependência):** corrigir na próxima janela de trabalho.
- **P2 (demais):** próximo ciclo, com registro no THREAT-MODEL.

## 4. Como comunicar

- Jogadores: nota na release + atualização do README/THREAT-MODEL.
- Quem reportou: resposta no canal do reporte (Advisory/e-mail), com
  crédito se desejar, após a correção (divulgação coordenada — ver
  `SECURITY.md`).
- Sem dado de usuário no servidor (o jogo não envia nada), não há
  notificação de titular (LGPD) a fazer.

## 5. Como registrar

- Post-mortem curto no fim de `docs/THREAT-MODEL.md`: o que aconteceu,
  o que foi feito, o que mudou para não repetir. O CI tem que estar
  verde após a correção (A12) antes de qualquer declaração de resolvido.

## Comando de incidente (ESP-10, 2026-12-25)

Referencia: Google SRE Workbook, gestao de incidente com papeis nomeados.
Cenario deste projeto: site do jogo adulterado no GitHub Pages, cenario do jogo com regra legal errada ou segredo de CI vazado.

- **Comandante do incidente:** Manoel Victor Duarte, mantenedor. Decide
  conter, reverter ou despublicar, e declara o fim do incidente. Se ele
  estiver indisponivel, ninguem publica correcao em nome do projeto: o
  estado seguro e conter e aguardar, nunca improvisar publicacao.
- **Operacoes:** quem executa a contencao e a correcao, hoje o proprio
  mantenedor com apoio da Poti. Registra cada acao com horario e HEAD.
- **Comunicacao:** quem avisa quem reportou e, se houver dado de terceiro
  envolvido, prepara a comunicacao devida. Hoje o mantenedor, pelo canal
  do `SECURITY.md`, sem prometer prazo que nao possa cumprir.
- **Documento vivo do estado:** uma unica nota do incidente com sintoma,
  alcance, decisoes, horarios e HEAD afetado e corrigido, atualizada a
  cada mudanca de estado ate o encerramento. Sem documento vivo, o
  incidente nao esta sob comando.
