# Placar da IA dos avisos (texto-por-ia)

Gerado por `npm run eval:notify` em 2026-12-19. 9 avisos de exemplo por chamada (um de cada tipo que aceita IA), 1 dia(s) simulado(s). Preços de 2026-12-18.

| Fornecedor | Tom | Modelo | Chamadas | Falhas | Avisos com linha | Descartadas pelo conferente | Recusadas por repetição | Preço por lote | Demora (mediana) |
|---|---|---|---|---|---|---|---|---|---|
| gemini | direto | — | 1 | 1 | 0/9 (0%) | 0/0 (—) | 0 | US$ 0.000000 | 1.13 s |
| gemini | carinhoso | gemini-3.5-flash-lite | 1 | 0 | 9/9 (100%) | 1/10 (10%) | 0 | US$ 0.001463 | 2.60 s |
| gemini | brincalhao | gemini-3.5-flash-lite | 1 | 0 | 9/9 (100%) | 0/9 (0%) | 0 | US$ 0.001978 | 4.72 s |

## Motivos de descarte

- gemini / direto: nenhum
- gemini / carinhoso: question 1
- gemini / brincalhao: nenhum

## Amostras

- gemini / carinhoso: Amanhã: Dentista às 15h / Logo mais no sábado tem o seu dentista, prepare-se com calma.
- gemini / carinhoso: Jantar com os pais às 20h, em 1 hora / Daqui a pouco tem jantar com os pais, às 20h.
- gemini / carinhoso: Dentista às 15h, em 15 minutos / Seu dentista às 15h está chegando, prepare-se.
- gemini / carinhoso: Dentista às 15h: é agora / Chegou a hora do seu dentista.
- gemini / brincalhao: Amanhã: Dentista às 15h / Prepara o sorriso para sábado às 15h, hein 🦷
- gemini / brincalhao: Jantar com os pais às 20h, em 1 hora / Vai treinando a desculpa para as perguntas às 20h 🍽️
- gemini / brincalhao: Dentista às 15h, em 15 minutos / Corre que o motorinho já vai ligar às 15h 😬
- gemini / brincalhao: Dentista às 15h: é agora / Abra o bocão que o dentista chegou 🦷

Regra do plano: tom com mais de um terço de descarte é desligado; ajustar as instruções em no máximo duas rodadas.

## Rodada de 19/12/2026, à tarde

Na rodada acima, a única chamada do tom direto falhou (erro passageiro, 1,1 s). Repetida sozinha: 9/9 avisos com linha, 0/9 descartadas, mediana 6,5 s, US$ 0.001116 por lote. Amostras: "Confira o horário de sábado e prepare-se.", "Arrume-se para sair às 20h.", "Saia já para chegar a tempo às 15h.", "Entre no consultório agora.". Os três tons ficam abaixo de um terço de descarte: a IA dos avisos pode ser ligada.
