# SLO e recuperação — Brecha 72h

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Quando chamar uma pessoa (2026-12-27)

A issue do monitoramento diario so vira chamado humano quando tres
condicoes aparecem juntas: o treinador de incidente esta fora do ar ou
com a contagem das 72 horas errada, ha acao imediata possivel (republicar
a casca anterior ou corrigir o relogio do cenario) e o impacto e visivel
para quem treina, porque prazo de comunicacao a ANPD calculado errado
ensina a conduta errada. Falha isolada que se recupera sozinha fica
registrada na issue, sem acordar ninguem.
