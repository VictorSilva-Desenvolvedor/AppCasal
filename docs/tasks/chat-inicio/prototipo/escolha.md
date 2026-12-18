# Escolha do dono — tela inicial e robô

Protótipo da Missão 7 e rosto da Missão 7b de `chat-inicio` (18/12/2026).

## O que foi mostrado

- Três jeitos de tela inicial: A (conversa na frente, "hoje" numa tira no topo), B (o dia na frente,
  conversa num painel que cresce), C (duas abas, "Hoje" e "Conversa"). Recomendação dada: B.
- Três rostos de robô em ponto-cruz (Bastidor, Retalho, Novelo). Recomendação dada: Retalho.

O protótipo e as capturas das variações foram apagados depois da escolha. Ficaram só as capturas
"antes" (`capturas/antes-claro.png`, `capturas/antes-escuro.png`: a tela de hoje com dados de exemplo).

## O que o dono escolheu

- **Tela:** nenhuma das três. O visual vai ser refeito do zero com as skills de aparência, e o dono
  recebe 5 opções de caminho visual. Até lá a tela inicial é construída pelo funcionamento, com os
  tokens atuais, sem acabamento (partiu da estrutura da B: o dia na frente, a conversa num painel que
  cresce). A Missão 18 espera o redesenho.
- **Robô:** o personagem desenhado pelo dono (`rosto/referencia-do-dono.jpg`), um sapo robô: olhos de
  sapo de vidro azul em cima, telinha preta na frente onde aparecem as expressões em LED verde, corpo
  verde-limão, braços laranja com espiral e parafuso, mãos e pés verdes.

## O robô no app

- Folha de conferência: `rosto/folha.png` (o robô parado em 8x no claro e no escuro, com 2x e 1x, e as
  8 animações quadro a quadro).
- Mestre: `rosto/robo-1x.png` (48x48) e `rosto/robo-8x.png`.
- Animações: `rosto/animacoes/<nome>.png` (tira para o app) e `<nome>.gif` (para conferir): parado,
  lendo, pensando, feito, perguntando, nao-entendi, erro, desfez.
- Programa que gera tudo: `calendario-web/frontend/scripts/robo/rosto.py`.
