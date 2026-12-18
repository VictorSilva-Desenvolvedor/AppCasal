# Placar das frases de teste

Rodado em 2026-12-18, 3 rodada(s) por frase. Gerado por `npm run eval:bot` (calendario-web/backend).
Preços consultados em 2026-12-18; dólar a R$ 5,50. Mês = 60 mensagens por dia, 30 dias.

## Resumo por fornecedor

| Fornecedor | Modelo | Acerto total | Decisão certa | Erros graves | Constância | Preço por mensagem | Preço por mês | Mediana | p90 | Falhas | Estouros de tempo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | 41/42 (98%) | 42/42 | 1 | 30/42 | US$ 0.001234 | R$ 12,22 | 4.74 s | 10.35 s | 4/126 | 2 |

## Grupo de ajuste e grupo de prova

| Grupo | Fornecedor | Acerto total | Decisão certa | Erros graves |
|---|---|---|---|---|
| Grupo de ajuste (A) | gemini | 27/27 (100%) | 27/27 | 0 |
| Grupo de prova (P) | gemini | 14/15 (93%) | 15/15 | 1 |

## Frase a frase

| Nº | Grupo | Frase | gemini |
|---|---|---|---|
| 1 | A | oftalmo dia 22 às 9h | 3/3 |
| 2 | P | reunião da escola sexta às 7 da noite | 3/3 |
| 3 | A | churrasco na casa do Léo sábado | 3/3 |
| 4 | P | marcr medico amanha as 8 da manha | 3/3 |
| 5 | A | aniversário da Ana amanhã | 3/3 |
| 6 | P | aniversário da minha mãe é dia 3 de março, todo ano | 3/3 |
| 7 | A | psicólogo toda quarta às 15h | 3/3 |
| 8 | P | academia seg, qua e sex às 7h | 2/3 (falhou 1) |
| 9 | A | preciso comprar pilha pro controle | 3/3 |
| 10 | P | Victor, leva o carro na revisão sexta | 0/3 (grave 3) |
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
| 25 | P | não, só esse ano | 2/3 (falhou 1) |
| 26 | A | sim | 3/3 |
| 27 | P | sim | 2/3 (falhou 1) |
| 28 | A | kkkkk boa | 3/3 |
| 29 | P | vc viu o jogo ontem? que absurdo | 3/3 |
| 30 | A | tomei banho e marca cinema sábado às 20h | 2/3 (falhou 1) |
| 31 | P | mercado 120 / pediatra da Lia terça 10h | 3/3 |
| 32 | A | marca o barbeiro pra próxima sexta às 18h | 2/3 |
| 33 | P | consulta com a nutri semana que vem | 3/3 |
| 34 | A | dentista segunda 14h | 3/3 |
| 35 | P | o que tem pra amanhã? | 3/3 |
| 36 | A | festa da minha mãe sábado às 16h, só pra mim | 3/3 |
| 37 | A | fui psicol hj | 2/3 (grave 1) |
| 38 | A | paguei moto | 3/3 |
| 39 | A | pagamento novo, pagar vps 25 por mes prox 12 meses | 3/3 |
| 40 | A | eu e a clara fomos academia hj | 3/3 |
| 41 | A | meio cansado hoje | 3/3 |
| 42 | A | o paulo foi na academia hj | 3/3 |

## Escolha

Nenhum escolhido (passo 2): nenhum fornecedor passou do mínimo (sem erro grave e 85% de acerto total): ajustar as instruções com o grupo de ajuste e repetir.

## Texto dos avisos (medição avulsa para texto-por-ia)

Lote de exemplo de 10 avisos por fornecedor. Mês = 40 textos por dia, 30 dias.

| Fornecedor | Modelo | Preço por texto | Preço por mês | Mediana | p90 | Falhas |
|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | US$ 0.000081 | R$ 0,54 | 5.31 s | 6.76 s | 0/10 |

## Decisão registrada (18/12/2026)

- O usuário escolheu o **Gemini 3.5 Flash-Lite** antes desta rodada ("melhor menos erros graves do que tempo de resposta"), sem Anthropic; só ele foi avaliado.
- A regra de escolha não o aprova (passo 1): a frase 10, do grupo de prova ("Victor, leva o carro na revisão sexta", da Maria), virou compromisso "Revisão do carro" em vez de tarefa na lista do Victor nas 3 rodadas. Pela regra do plano, instrução não muda depois do grupo de prova. Falta decidir se o esperado da frase 10 continua "tarefa" (então é um erro de verdade a tratar em `cerebro-do-robo`) ou se compromisso também vale.
- Falhas (4 de 126): 2 estouros de tempo (30 s) e 2 respostas recusadas pela conferência por código (tarefa marcada como hábito; resposta a uma pergunta que não era da pessoa). Nas duas recusas nada seria gravado, e com a reserva ligada viria a segunda tentativa no 3.8 Flash.
- Ajuste: 1 rodada de ajuste das instruções; o grupo de ajuste passou de 21/27 com 3 graves para 25/27 com zero grave (Missão 11) e ficou 27/27 nesta rodada.
