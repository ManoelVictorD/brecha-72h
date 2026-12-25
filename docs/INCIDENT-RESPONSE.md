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

O Brecha 72h é um jogo local de treino do relógio legal da LGPD, publicado
no GitHub Pages, sem servidor, sem conta e com recordes apenas no
`localStorage` do navegador. Por isso, incidente aqui não é vazamento de
base de jogadores: é a página publicada divergir do código revisado, um
cenário ensinar prazo ou dever errado diante da ANPD e dos titulares, ou
credencial de automação aparecer onde não devia. A referência de papéis
nomeados vem do Google SRE Workbook, adaptada a um mantenedor único.

### Quando o relógio deste documento começa

Declara-se incidente se qualquer um destes sinais se confirmar: o
workflow de disponibilidade aponta a página fora ou com conteúdo que não
corresponde ao `main`; a varredura de segredos acusa material novo; um
relato chega para victorduarterabelo@gmail.com com o assunto
`[brecha-72h] Vulnerabilidade de segurança`; ou uma carta de decisão do
jogo passa a premiar conduta contrária à preservação de evidência, à
contenção ou à comunicação no prazo legal treinado. Suspeita ainda não
confirmada vira investigação com hora registrada, não anúncio público.

### Quem faz o quê

Manoel Victor Duarte é o comandante do incidente e a única pessoa que
autoriza despublicar, reverter ou encerrar o caso. Operações fica com o
mantenedor, apoiado pela Pôti na leitura de workflows, comparação de
HEAD e preparo da correção, sem publicar por conta própria. Comunicação
também é do mantenedor: responde a quem relatou em até cinco dias úteis,
como promete o `SECURITY.md`, e separa com clareza o incidente real do
projeto do incidente fictício jogado na tela. Se Manoel estiver
indisponível, contém-se e aguarda-se; ninguém improvisa publicação em
nome do jogo.

### Contenção e volta ao estado bom

Primeiro congela-se nova publicação pelo workflow de Pages e guarda-se o
HEAD suspeito. Se a página estiver adulterada, republica-se a partir do
último commit íntegro conhecido e confere-se a página ao vivo como
visitante, incluindo abertura dos três cenários. Se o erro for de regra
do jogo, corrige-se o JSON do cenário validado por Zod, com teste que
reproduza a decisão errada antes da correção. Segredo exposto é revogado
na origem antes de qualquer limpeza de histórico. A reversão só termina
quando CI, varredura de segredos e leitura da página publicada concordam.

### Documento vivo

O estado fica numa nota única do incidente, aberta na declaração e
atualizada a cada mudança: sinal que disparou, hora, HEAD afetado, carta
ou cenário envolvido, decisão do comandante, contenção aplicada e prova
da página restaurada. Sem essa nota atualizada, o caso não é dado como
sob comando nem como encerrado.
