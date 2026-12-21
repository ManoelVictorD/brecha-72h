# Produto — Brecha 72h

Treine resposta a incidente com o relógio legal da LGPD — 72 horas, ANPD, titulares, preservação de evidência. Jogo em pt-BR.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Árvore de oportunidade e solução (OST)

Método de Teresa Torres (Product Talk), registrado em 2026-12-21 na
passada ESP-01. A North Star já declarada neste documento é a tarefa
principal concluir sem erro e sem vazamento; neste jogo ela se mede,
como definição registrada e sem telemetria, por partidas completas até
o relatório final em sessões de teste acompanhadas e pela suíte verde
no CI. Recordes ficam no navegador de quem joga e não são coletados.

Resultado mensurável buscado: quem responde por incidente treina, sob
pressão do relógio, a ordem das decisões de contenção, evidência,
comunicação à ANPD e aos titulares, e sai sabendo onde a própria
sequência falharia no prazo real.

Oportunidades do cliente, derivadas da dor documentada no README:

1. Resposta a incidente se aprende em PDF, sem treino do relógio legal
   sob pressão.
2. Comunicar a ANPD, avisar titulares e preservar evidência competem
   entre si, e a equipe só descobre o conflito no incidente real.
3. O custo do erro é abstrato: sem estimativa de multa, a decisão lenta
   parece gratuita durante o treino.

Soluções comparadas para a oportunidade principal (a primeira):

| Solução | Como atacaria | Decisão e motivo |
|---|---|---|
| Jogo de cartas de decisão com relógio de 72 horas e estado da resposta (adotada) | Cada carta custa horas e move contenção, evidência, reputação e multa estimada em 3 cenários | Adotada: coloca o prazo dentro da decisão, roda 100% local e o relatório final explica acerto e erro com referência legal |
| Curso em vídeo com prova ao final | Aulas sobre a LGPD e questionário de fixação | Descartada: informa sem pressão de tempo; quem assiste não sente a competição entre comunicar e preservar |
| Simulado de mesa conduzido por facilitador | Exercício presencial com roteiro e cronômetro humano | Descartada como produto: depende de agenda e facilitador, não escala para treino individual repetido; o jogo pode alimentar esse formato depois |

Teste de suposição antes da próxima evolução: a suposição mais arriscada
é que perder para o relógio ensina a priorizar, e não só frustra. Antes
de criar cenário novo, observar sessões de teste nos 3 cenários atuais
e registrar se a segunda partida muda a ordem das primeiras decisões.
Limiar declarado como hipótese, antes do teste: pelo menos 7 de 10
participantes melhoram a pontuação ou o tempo restante na segunda
partida e apontam, no relatório, uma decisão que fariam diferente no
trabalho real. Abaixo disso, ajusta-se a explicação do relatório antes
de ampliar conteúdo.

## Classificação de Kano das funcionalidades

Método de Kano e outros (1984), baseline A158. Origem: hipótese
registrada com evidência do README e do jogo real, sem amostra de
jogadores; coeficientes só com amostra futura. Regra de decisão:
obrigatória incompleta reprova o lançamento; indiferente e reversa não
entram sem justificativa registrada.

| Funcionalidade | Classe | Justificativa |
|---|---|---|
| Relógio de 72 horas visível, com custo em horas por decisão e derrota ao zerar | Obrigatória | Sem o relógio, o jogo vira questionário e perde a dor que promete treinar |
| Cartas com pré-requisito, como restaurar backup só após isolar a rede | Obrigatória | A ordem das ações é o conteúdo ensinado; carta fora de ordem ensinaria errado |
| Explicação da regra real (3 dias úteis da Resolução CD/ANPD nº 15/2024) ao lado do relógio de treino | Obrigatória | Treinar prazo errado seria dano, não simplificação |
| Calculadora de multa pela metodologia da Resolução CD/ANPD nº 4/2023 | Desempenho | Quanto mais fiel a estimativa, mais concreta fica a consequência da demora |
| Relatório final com linha do tempo, acertos, erros e referências legais | Desempenho | É onde o treino vira aprendizado transferível |
| Rever decisão no relatório, vendo o que a outra carta teria feito | Atrativa | Ninguém espera o contrafactual; ele transforma arrependimento em estudo |
| Recordes locais por cenário | Atrativa | Convida a repetir sem conta nem ranking público |
| Ranking público com nome de quem joga | Reversa | Expõe quem treinou mal justamente no tema em que a empresa quer sigilo; fora |
| Trilha sonora e efeitos de alarme contínuos | Indiferente | Não muda a qualidade da decisão treinada; fora sem evidência de demanda |
