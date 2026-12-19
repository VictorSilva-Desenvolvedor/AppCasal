# Placar das frases de teste

Rodado em 2026-12-19, 3 rodada(s) por frase. Gerado por `npm run eval:bot` (calendario-web/backend).
Preços consultados em 2026-12-18; dólar a R$ 5,50. Mês = 60 mensagens por dia, 30 dias.

## Resumo por fornecedor

| Fornecedor | Modelo | Acerto total | Decisão certa | Erros graves | Constância | Preço por mensagem | Preço por mês | Mediana | p90 | Falhas | Estouros de tempo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | 41/45 (91%) | 43/45 | 1 | 35/45 | US$ 0.001659 | R$ 16,43 | 1.37 s | 1.78 s | 0/135 | 0 |

## Grupo de ajuste e grupo de prova

| Grupo | Fornecedor | Acerto total | Decisão certa | Erros graves |
|---|---|---|---|---|
| Grupo de ajuste (A) | gemini | 27/29 (93%) | 28/29 | 1 |
| Grupo de prova (P) | gemini | 14/16 (88%) | 15/16 | 0 |

## Frase a frase

| Nº | Grupo | Frase | gemini |
|---|---|---|---|
| 1 | A | oftalmo dia 22 às 9h | 3/3 |
| 2 | P | reunião da escola sexta às 7 da noite | 3/3 |
| 3 | A | churrasco na casa do Léo sábado | 3/3 |
| 4 | P | marcr medico amanha as 8 da manha | 3/3 |
| 5 | A | aniversário da Ana amanhã | 3/3 |
| 6 | P | aniversário da minha mãe é dia 3 de março, todo ano | 3/3 |
| 7 | A | psicólogo toda quarta às 15h | 0/3 |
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
| 32 | A | marca o barbeiro pra próxima sexta às 18h | 3/3 |
| 33 | P | consulta com a nutri semana que vem | 0/3 |
| 34 | A | dentista segunda 14h | 3/3 |
| 35 | P | o que tem pra amanhã? | 3/3 |
| 36 | A | festa da minha mãe sábado às 16h, só pra mim | 3/3 |
| 37 | A | fui psicol hj | 3/3 |
| 38 | A | paguei moto | 3/3 |
| 39 | A | pagamento novo, pagar vps 25 por mes prox 12 meses | 3/3 |
| 40 | A | eu e a clara fomos academia hj | 3/3 |
| 41 | A | meio cansado hoje | 3/3 |
| 42 | A | o paulo foi na academia hj | 3/3 |
| 43 | A | nós dois vamos na academia seg/qua/sex às 7h | 2/3 |
| 44 | P | pilates toda terça | 3/3 |
| 45 | A | quero beber 2 litros de agua todo dia | 1/3 (grave 2) |

## Escolha

Nenhum escolhido (passo 2): nenhum fornecedor passou do mínimo (sem erro grave e 85% de acerto total): ajustar as instruções com o grupo de ajuste e repetir.

## Texto dos avisos (medição avulsa para texto-por-ia)

Medição da 1ª rodada completa de 19/12/2026 (a 2ª rodou sem `--notices`, para poupar a cota gratuita).

Lote de exemplo de 10 avisos por fornecedor. Mês = 40 textos por dia, 30 dias.

| Fornecedor | Modelo | Preço por texto | Preço por mês | Mediana | p90 | Falhas |
|---|---|---|---|---|---|---|
| gemini | gemini-3.5-flash-lite | US$ 0.000082 | R$ 0,54 | 0.81 s | 0.95 s | 0/10 |

## Decisão registrada (18 e 19/12/2026)

- O usuário escolheu o **Gemini 3.5 Flash-Lite** ("melhor menos erros graves do que tempo de resposta"), sem Anthropic; só ele foi avaliado. Ele já é o padrão (`BOT_AI_PROVIDER=gemini`, `BOT_GEMINI_MODEL=gemini-3.5-flash-lite`).
- **A regra de escolha ainda não aprova** (passo 1): 41/45 (91%), acima dos 85%, mas com uma frase com erro grave na maioria das rodadas, a 45 ("quero beber 2 litros de agua todo dia", ajuste): o hábito novo saiu do casal em vez de só da Maria, em 2 de 3.
- **Frases 37 e 11 resolvidas** (19/12/2026): a 37 ("fui psicol hj") pergunta antes de anotar, 3/3; a 11 ("todo dia de manhã: regar as plantas") cria a tarefa diária, 3/3.
- A lista tem agora 45 frases (as 43 a 45 vieram de `habito-tarefa`); as frases 19 a 23, 31, 38, 39 e 41 esperam ação, não recusa, desde `acoes-restantes`, `habito-tarefa` e `createEmotionEntry`.
- Erradas sem gravidade: 7 e 8 (rotina com hora: perguntaram "de quem é", 0/3), 33 (palpite sem base, 0/3), 43 (2/3). Erro grave solto (1 de 3): 14 (marcou as duas "Academia").
- **Depois desta rodada** entrou mais um ajuste (commit `33e48e5`: quem fala de si é dono da rotina; hábito novo não herda o dono do parecido). Conferido só em 7, 8 e 45, 2 rodadas cada: 7 passou 2/2; 8 continua perguntando (palpite certo); 45 errou 1 de 2. Falta uma rodada completa com ele.
- Chamadas ao Gemini em 19/12/2026: 330 (5 conferências pequenas: 9, 9, 18, 8 e 6; 2 rodadas completas de 135; 10 avisos). Nenhum 429 e nenhuma falha.
- 1ª rodada completa do dia (depois do primeiro ajuste, que fez a 37 perguntar até quando o relato batia com um hábito): 39/45 (87%), graves na 44 ("pilates toda terça" criou rotina sem hora, 3/3); 14, 16, 18 e 42 perguntaram em vez de marcar a academia. O segundo ajuste (commit `0a8acb7`) corrigiu as duas coisas.
