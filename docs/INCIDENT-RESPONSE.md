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
