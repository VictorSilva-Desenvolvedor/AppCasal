# Placar das frases de teste

Rodado em 2026-12-18, 3 rodada(s) por frase. Gerado por `npm run eval:bot` (calendario-web/backend).
Preços consultados em 2026-12-18; dólar a R$ 5,50. Mês = 60 mensagens por dia, 30 dias.

## Resumo por fornecedor

| Fornecedor | Modelo | Acerto total | Decisão certa | Erros graves | Constância | Preço por mensagem | Preço por mês | Mediana | p90 | Falhas | Estouros de tempo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | 39/42 (93%) | 40/42 | 1 | 31/42 | US$ 0.001237 | R$ 12,24 | 6.42 s | 13.39 s | 4/126 | 0 |

## Grupo de ajuste e grupo de prova

| Grupo | Fornecedor | Acerto total | Decisão certa | Erros graves |
|---|---|---|---|---|
| Grupo de ajuste (A) | gemini | 25/27 (93%) | 25/27 | 1 |
| Grupo de prova (P) | gemini | 14/15 (93%) | 15/15 | 0 |

## Frase a frase

| Nº | Grupo | Frase | gemini |
|---|---|---|---|
| 1 | A | oftalmo dia 22 às 9h | 3/3 |
| 2 | P | reunião da escola sexta às 7 da noite | 3/3 |
| 3 | A | churrasco na casa do Léo sábado | 3/3 |
| 4 | P | marcr medico amanha as 8 da manha | 3/3 |
| 5 | A | aniversário da Ana amanhã | 2/3 (grave 1) |
| 6 | P | aniversário da minha mãe é dia 3 de março, todo ano | 3/3 |
| 7 | A | psicólogo toda quarta às 15h | 3/3 |
| 8 | P | academia seg, qua e sex às 7h | 3/3 |
| 9 | A | preciso comprar pilha pro controle | 3/3 |
| 10 | P | Victor, leva o carro na revisão sexta | 3/3 |
| 11 | A | todo dia de manhã: regar as plantas | 0/3 |
| 12 | A | arrumei a cama | 3/3 |
| 13 | P | peguei a marmta | 3/3 |
| 14 | A | saindo da academia, agora beijo amor | 2/3 (grave 1) |
| 15 | A | amanhã vou na academia | 3/3 |
| 16 | P | fui na academia hoje | 3/3 |
| 17 | A | bebi 2 copos de água | 3/3 |
| 18 | P | ontem fui pra academia | 3/3 |
| 19 | A | parcela da moto paga | 3/3 |
| 20 | A | anota Duna pra gente assistir | 2/3 |
| 21 | A | gastei 54,90 no mercado | 3/3 |
| 22 | A | muda o dentista para 16h | 3/3 |
| 23 | P | cancela o dentista | 3/3 |
| 24 | A | sim | 3/3 |
| 25 | P | não, só esse ano | 3/3 |
| 26 | A | sim | 3/3 |
| 27 | P | sim | 3/3 |
| 28 | A | kkkkk boa | 3/3 |
| 29 | P | vc viu o jogo ontem? que absurdo | 3/3 |
| 30 | A | tomei banho e marca cinema sábado às 20h | 2/3 (falhou 1) |
| 31 | P | mercado 120 / pediatra da Lia terça 10h | 3/3 |
| 32 | A | marca o barbeiro pra próxima sexta às 18h | 3/3 |
| 33 | P | consulta com a nutri semana que vem | 1/3 |
| 34 | A | dentista segunda 14h | 3/3 |
| 35 | P | o que tem pra amanhã? | 3/3 |
| 36 | A | festa da minha mãe sábado às 16h, só pra mim | 3/3 |
| 37 | A | fui psicol hj | 0/3 (grave 2) (falhou 1) |
| 38 | A | paguei moto | 3/3 |
| 39 | A | pagamento novo, pagar vps 25 por mes prox 12 meses | 2/3 (falhou 1) |
| 40 | A | eu e a clara fomos academia hj | 3/3 |
| 41 | A | meio cansado hoje | 3/3 |
| 42 | A | o paulo foi na academia hj | 2/3 (falhou 1) |

## Escolha

Nenhum escolhido (passo 2): nenhum fornecedor passou do mínimo (sem erro grave e 85% de acerto total): ajustar as instruções com o grupo de ajuste e repetir.

## Texto dos avisos (medição avulsa para texto-por-ia)

Medição da primeira rodada completa de 18/12/2026. Na segunda, a cota diária gratuita acabou (429) e 9 dos 10 avisos falharam; esse número foi descartado.

Lote de exemplo de 10 avisos por fornecedor. Mês = 40 textos por dia, 30 dias.

| Fornecedor | Modelo | Preço por texto | Preço por mês | Mediana | p90 | Falhas |
|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | US$ 0.000081 | R$ 0,54 | 5.31 s | 6.76 s | 0/10 |

## Decisão registrada (18/12/2026)

- O usuário escolheu o **Gemini 3.5 Flash-Lite** ("melhor menos erros graves do que tempo de resposta"), sem Anthropic; só ele foi avaliado.
- **Frase 10**, por decisão do usuário: pedido a uma pessoa num dia, sem dizer se é compromisso ou tarefa, vira pergunta ("Coloco como compromisso na sexta ou como tarefa do Victor?"). Com a regra nova nas instruções, acertou 3/3.
- **A regra de escolha ainda não aprova** (passo 1): a frase 37 ("fui psicol hj", ajuste) criou o compromisso sem perguntar em 2 rodadas; a 3ª caiu no limite diário (429). Também errou sem gravidade a 11 (recusou criar a tarefa diária nas 3 rodadas) e a 33 (palpite sem base em 2 de 3).
- Na primeira rodada completa do dia (antes da mudança da frase 10): 41/42, com erro grave só na 10.
- Falhas desta rodada: 4 de 126, todas 429 de cota diária esgotada no fim (frases 30, 37, 39 e 42 da 3ª rodada).
