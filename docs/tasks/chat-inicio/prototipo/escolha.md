# Escolha do dono — tela inicial e rosto do robô

Protótipo descartável da Missão 7 e rosto da Missão 7b de `chat-inicio` (18/12/2026). Dados do
casal de exemplo (Victor e Maria) num banco em memória; nenhuma chamada à IA. Todas as capturas em
390 px (e uma em tablet), tema claro e escuro, em `capturas/`. A tela roda em
`/app/prototipo-inicio?v=a|b|c` (só existe neste ramo e sai depois da escolha).

São duas escolhas independentes: o jeito da tela (A, B ou C) e o rosto do robô (1, 2 ou 3). No
protótipo cada variação aparece com um rosto (A com 1, B com 2, C com 3) só para mostrar os três
em uso; qualquer rosto serve em qualquer tela.

## 1. A tela inicial

| Variação | O que muda | Prós | Contras | Capturas |
|---|---|---|---|---|
| **A — a conversa na frente** | O "hoje" é uma tira baixa no topo ("1 de 5 feitos" e os dois próximos itens); um toque abre a lista. A conversa ocupa o resto; botões rápidos numa fileira que desliza, logo acima do campo. | Parece o aplicativo de mensagens que vocês já usam; a conversa inteira à vista; o campo fica sempre no mesmo lugar (melhor com o teclado). | Marcar uma tarefa pede abrir a tira antes (dois toques); a lista aberta empurra a conversa; os itens do par ficam escondidos até abrir. | `a-claro`, `a-escuro`, `a-aberta`, `a-cheio`, `a-vazio`, `a-enviando`, `a-tablet` |
| **B — o dia na frente** | O cartão "Hoje", com pesponto, ocupa a parte de cima com a lista aberta (meus itens, depois "Da Maria"). Botões rápidos entre o cartão e a conversa. A conversa é um painel embaixo com as duas últimas falas e o campo; tocar na alça ou no campo faz o painel crescer. | Marca com um toque sem abrir nada; a pergunta em aberto do robô aparece no painel mesmo recolhido; ao tocar no campo a conversa já cresce (é o corte previsto para o teclado do Android). | Conversa curta enquanto recolhida (só 2 falas); o painel tem dois tamanhos, um gesto a mais para aprender; com 12 itens a lista rola dentro da metade de cima. | `b-claro`, `b-escuro`, `b-conversa`, `b-cheio`, `b-vazio`, `b-tablet` |
| **C — duas abas** | "Hoje" e "Conversa" em abas no topo; campo e botões rápidos presos embaixo nas duas. Bolinha coral na aba Conversa quando há fala nova. A partir de 768 px as duas viram colunas lado a lado. | A mais simples com uma mão; cada aba tem a tela toda; no tablet é a melhor (as duas colunas). | No celular nunca se vê o dia e a conversa juntos: a resposta do robô fica na outra aba, e quem escreve com a aba "Hoje" aberta não vê a resposta sem trocar. | `c-claro`, `c-escuro`, `c-conversa`, `c-conversa-escuro`, `c-cheio`, `c-vazio`, `c-tablet` |

**Recomendação: B.** É a única em que o "marcar com um toque" e a pergunta do robô ficam à vista ao
mesmo tempo, e o painel que cresce ao tocar no campo já resolve o risco do teclado. Da C, vale levar
as duas colunas para o tablet.

## 2. O rosto do robô

Folha comparando os três: `rosto/folha.png` (claro, escuro, em ponto-cruz e nos tamanhos de uso,
64 px e 32 px). Grade de 32 por 32, 7 cores do `DESIGN.md`, desenhado por código
(`calendario-web/frontend/scripts/robo/rosto.py`); o escuro troca só a paleta.

| Variação | O que é | Prós | Contras |
|---|---|---|---|
| **1 — Bastidor** | Rosto redondo dentro do aro de bordar, com o parafuso do bastidor em cima. | Liga direto ao bastidor do login e do mês; o aro mostarda se destaca nos dois temas. | O parafuso em cima lembra um relógio de bolso; o aro grosso come espaço e o rosto fica menor em 32 px. |
| **2 — Retalho** | Cabeça quadrada de cantos macios (um retalho), antena com nó de linha, pesponto na testa, parafusos nas laterais. | A melhor leitura em 32 px; o pesponto da testa é o mesmo do app; cara de robô sem esforço; funciona como ícone do app e silhueta do aviso. | O mais "robô" e menos "bordado" dos três; no escuro o pesponto da testa quase some. |
| **3 — Novelo** | Novelo de linha com os fios em faixas e uma agulha espetada; rosto pequeno e baixo. | O mais fofo e o mais ligado ao tema de costura. | Em 32 px os fios viram ruído e o rosto some; a agulha fina se perde no ícone pequeno do aviso. |

**Recomendação: 2 (Retalho).** Lê bem no tamanho em que mais vai aparecer (32 px ao lado de cada fala
e o ícone do aviso) e já traz o pesponto do app.

## 3. Pontos que o protótipo responde (valem para qualquer variação)

- **X de "não entendi" × ponto-cruz de "feito":** o X do robô é um círculo fino com um × fino, na tinta
  desbotada ("não entendi") ou no vermelho de perigo ("erro", com "Tentar de novo" logo abaixo). O
  ponto-cruz é quadrado de aida, traço grosso, na cor da pessoa. Ver `a-claro` ("kkkk" e "paguei a luz").
- **"De quem é" no compromisso:** logo abaixo do título, três opções lado a lado ("Dos dois", "Só meu",
  "Só da Maria"), já em "Dos dois". Ver `compromisso`.
- **Bastidor do mês e módulos:** vão para a folha "A casa" (botão ☰ do cabeçalho), com os módulos,
  convidar o par e sair. Ver `casa` (o bastidor ali é esboço; na tela real é o bastidor redondo que já
  existe, `antes-claro`).
- **Faixa com 12 itens:** mostra no máximo 5 abertos, "Ver mais N" e os feitos recolhidos numa linha com
  os pontos-cruz ("3 feitos"). Ver `*-cheio`. **Sem nada:** uma linha com a célula vazia e o convite a
  escrever ou usar um botão. Ver `*-vazio`.
- **Conta sem par:** boas-vindas com "Convidar seu par" e "Tenho um código" acima do dia. Ver `sem-par`.
- **Pergunta em aberto do robô:** a única fala com pesponto e com os botões "Sim" e "Não" (ou escrever).
- **Mensagem enviando:** a fala aparece na hora e o robô mostra "Lendo…" com "às vezes leva uns 10
  segundos" (a IA leva até ~13 s). Ver `a-enviando`.
- **Teclado do Android:** não dá para conferir fora do aparelho. Fica para conferir no celular antes da
  Missão 8; na B, tocar no campo já faz a conversa crescer.

## Antes

`capturas/antes-claro.png` e `antes-escuro.png`: a tela de hoje (`/app`) com os mesmos dados.
