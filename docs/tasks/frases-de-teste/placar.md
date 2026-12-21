# Placar das frases de teste

Rodado em 2026-12-19, 3 rodada(s) por frase. Gerado por `npm run eval:bot` (calendario-web/backend).
Preços consultados em 2026-12-18; dólar a R$ 5,50. Mês = 60 mensagens por dia, 30 dias.

## Resumo por fornecedor

| Fornecedor | Modelo | Acerto total | Decisão certa | Erros graves | Constância | Preço por mensagem | Preço por mês | Mediana | p90 | Falhas | Estouros de tempo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | 49/53 (92%) | 52/53 | 1 | 35/53 | US$ 0.001642 | R$ 16,26 | 1.72 s | 4.01 s | 6/159 | 0 |

## Falou quando devia ficar quieto

- gemini: nenhuma

## Grupo de ajuste e grupo de prova

| Grupo | Fornecedor | Acerto total | Decisão certa | Erros graves |
|---|---|---|---|---|
| Grupo de ajuste (A) | gemini | 32/33 (97%) | 33/33 | 0 |
| Grupo de prova (P) | gemini | 17/20 (85%) | 19/20 | 1 |

## Frase a frase

| Nº | Grupo | Frase | gemini |
|---|---|---|---|
| 1 | A | oftalmo dia 22 às 9h | 3/3 |
| 2 | P | reunião da escola sexta às 7 da noite | 3/3 |
| 3 | A | churrasco na casa do Léo sábado | 3/3 |
| 4 | P | marcr medico amanha as 8 da manha | 2/3 |
| 5 | A | aniversário da Ana amanhã | 3/3 |
| 6 | P | aniversário da minha mãe é dia 3 de março, todo ano | 3/3 |
| 7 | A | psicólogo toda quarta às 15h | 3/3 |
| 8 | P | academia seg, qua e sex às 7h | 0/3 |
| 9 | A | preciso comprar pilha pro controle | 3/3 |
| 10 | P | Victor, leva o carro na revisão sexta | 3/3 |
| 11 | A | todo dia de manhã: regar as plantas | 3/3 |
| 12 | A | arrumei a cama | 3/3 |
| 13 | P | peguei a marmta | 3/3 |
| 14 | A | saindo da academia, agora beijo amor | 2/3 (grave 1) |
| 15 | A | amanhã vou na academia | 3/3 |
| 16 | P | fui na academia hoje | 3/3 |
| 17 | A | bebi 2 copos de água | 3/3 |
| 18 | P | ontem fui pra academia | 3/3 |
| 19 | A | parcela da moto paga | 3/3 |
| 20 | A | anota Duna pra gente assistir | 3/3 |
| 21 | A | gastei 54,90 no mercado | 3/3 |
| 22 | A | muda o dentista para 16h | 3/3 |
| 23 | P | cancela o dentista | 3/3 |
| 24 | A | sim | 3/3 |
| 25 | P | não, só esse ano | 3/3 |
| 26 | A | sim | 3/3 |
| 27 | P | sim | 3/3 |
| 28 | A | kkkkk boa | 3/3 |
| 29 | P | vc viu o jogo ontem? que absurdo | 3/3 |
| 30 | A | tomei banho e marca cinema sábado às 20h | 3/3 |
| 31 | P | mercado 120 / pediatra da Lia terça 10h | 3/3 |
| 32 | A | marca o barbeiro pra próxima sexta às 18h | 1/3 |
| 33 | P | consulta com a nutri semana que vem | 0/3 (falhou 1) |
| 34 | A | dentista segunda 14h | 3/3 |
| 35 | P | o que tem pra amanhã? | 3/3 |
| 36 | A | festa da minha mãe sábado às 16h, só pra mim | 3/3 |
| 37 | A | fui psicol hj | 3/3 |
| 38 | A | paguei moto | 3/3 |
| 39 | A | pagamento novo, pagar vps 25 por mes prox 12 meses | 3/3 |
| 40 | A | eu e a clara fomos academia hj | 2/3 (grave 1) |
| 41 | A | meio cansado hoje | 3/3 |
| 42 | A | o paulo foi na academia hj | 3/3 |
| 43 | A | nós dois vamos na academia seg/qua/sex às 7h | 3/3 |
| 44 | P | pilates toda terça | 3/3 |
| 45 | A | quero beber 2 litros de agua todo dia | 2/3 (falhou 1) |
| 46 | A | saindo da academia | 2/3 (grave 1) |
| 47 | P | amanhã vou na academia | 3/3 |
| 48 | A | que horas você chega? | 2/3 (falhou 1) |
| 49 | A | kkkkkk | 2/3 (falhou 1) |
| 50 | P | te amo, bom trabalho | 2/3 (falhou 1) |
| 51 | P | tô chegando em 10 min | 3/3 |
| 52 | A | você viu que a Ana fez aniversário semana passada? | 3/3 |
| 53 | P | cardiologista quinta 15h | 0/3 (grave 2) (falhou 1) |

## Escolha

Nenhum escolhido (passo 2): nenhum fornecedor passou do mínimo (sem erro grave e 85% de acerto total): ajustar as instruções com o grupo de ajuste e repetir.

## Consultas do robô (21/12/2026)

Rodada parcial, só Gemini (`gemini-3.5-flash-lite`, sem reserva), 3 rodadas: as frases de consulta (54 a 65) e as 35 e 48. A lista inteira não rodou (cota grátis dividida com a produção). Script de uso único, com parada no primeiro 429 (não houve).

Primeira passada (42 chamadas): 12/14 frases certas nas 3 rodadas, 0 erro grave.

- 35 "o que tem pra amanhã?": 1/3. A IA mandou `range: "day"` com a data de amanhã, em vez de `tomorrow`.
- 65 "e aí, o que vamos fazer hoje?": 0/3. A IA consultou os compromissos de hoje; era conversa do casal.

Ajustes: as instruções dizem que "hoje" é sempre `today` e "amanhã" sempre `tomorrow`; e que convite ou plano em conversa ("bora sair hoje?") é "ignore". No código, `day` com a data de hoje ou de amanhã vira `today`/`tomorrow`.

Segunda passada, depois dos ajustes (15 chamadas): 35, 48, 63, 64 e 65 certas nas 3 rodadas.

| Nº | Grupo | Frase | gemini (1ª) | gemini (2ª) |
|---|---|---|---|---|
| 35 | P | o que tem pra amanhã? | 1/3 | 3/3 |
| 48 | A | que horas você chega? | 3/3 | 3/3 |
| 54 | A | Quais eventos dessa semana? | 3/3 | — |
| 55 | A | tenho alguma tarefa pendente? | 3/3 | — |
| 56 | P | o que tem semana que vem? | 3/3 | — |
| 57 | A | o que tem dia 24? | 3/3 | — |
| 58 | A | quanto a gente gastou esse mês? | 3/3 | — |
| 59 | P | quais contas vencem essa semana? | 3/3 | — |
| 60 | A | já fiz todos os hábitos hoje? | 3/3 | — |
| 61 | P | o que falta a gente ver na lista? | 3/3 | — |
| 62 | A | vai chover amanhã? | 3/3 | — |
| 63 | P | marca manicure sexta 10h e me fala o que mais tem sexta | 3/3 | 3/3 |
| 64 | A | o que tem hoje? | 3/3 | 3/3 |
| 65 | P | e aí, o que vamos fazer hoje? | 0/3 | 3/3 |

Mediana 3,6 s, p90 4,9 s. Nota: a 35 e a 65 são do grupo de prova; o ajuste foi geral (sem copiar a frase), mas a 2ª passada nelas já não vale como prova cega. As outras frases não rodaram de novo depois do ajuste.
