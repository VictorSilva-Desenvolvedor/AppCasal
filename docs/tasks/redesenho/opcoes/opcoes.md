# Redesenho — 5 caminhos visuais

Cada opção tem um `opcao-N.html` (abre no navegador) e um `opcao-N.png` com três telas em 390 px:
início, conversa com o robô e hábitos. `comparativo.png` mostra o Início das cinco lado a lado.
As cores seguem os temas do app: cada opção lê `data-color-theme` e `data-theme` no `<html>` (ou `?cor=green&modo=escuro` na URL)
e a `index.html` tem as 10 bolinhas de cor e o botão Claro/Escuro. O padrão das capturas é Índigo claro; o Fliperama é sempre escuro.
O sapo é o mesmo em todas (desenhos em `sapo/`, cópia de `docs/tasks/chat-inicio/prototipo/rosto/desenhado/`).

| # | Nome | Ideia | O que muda no app | Custo | Para quem / sensação |
|---|---|---|---|---|---|
| 1 | Bastidor | O bordado atual levado a sério: linho com trama, pesponto anil, "feito" em X de ponto-cruz, sapo num bastidor de madeira. | Troca a fonte dos títulos (Young Serif), ajusta as cores e acrescenta borda pespontada e o X bordado. Formato das telas quase igual. | **Baixo**: mesmos tokens com outros valores e dois ou três enfeites em CSS. | Quem gosta do que já existe; artesanal e caseiro, porém mais calmo. |
| 2 | Caderno do casal | Um caderno pautado que os dois escrevem: caneta azul, fita adesiva, post-it verde do sapo. | Fundo pautado com margem, letra de mão (Caveat) em datas, nomes e títulos, atalhos como adesivos, respostas do robô como bilhetes. | **Médio-alto**: a pauta precisa casar com alturas variáveis, a letra de mão pede cuidado de leitura e os detalhes tortos multiplicam ajustes por tela. | Íntimo e afetivo, "nosso caderninho"; charmoso, mas menos sóbrio. |
| 3 | Lagoa | O app é a lagoa onde o sapo mora: musgo profundo em cima, creme macio embaixo, tudo arredondado. | Topo verde-escuro curvo com o sapo numa vitória-régia, cartões e atalhos redondos, conversa como folha que sobe da lagoa, barra inferior com pílula. Fontes Fredoka + Mulish. | **Médio**: tokens novos e cabeçalho novo no Início, mas os componentes continuam cartões e listas comuns; o tema escuro sai fácil do próprio musgo. | Aconchegante e calmo, de manhã e à noite; o sapo vira o centro sem infantilizar. |
| 4 | Diário do casal | O dia como primeira página de jornal: papel, tinta preta, réguas finas, um vermelho; o sapo é o colunista. | Tipografia serifada grande (Newsreader), quase sem caixas, réguas no lugar de cartões, conversa como transcrição, hábitos em tabela. | **Médio**: CSS simples, mas pede muito acerto de tipografia e espaço em todas as telas para não ficar vazio. | Adulto, sóbrio, elegante; menos fofo, menos "casal". |
| 5 | Fliperama noturno | O sapo é um robô de fliperama: fundo escuro, verde LED da carinha dele, placar e "combo" nos hábitos. | Tema escuro como padrão, letra de pixel (Silkscreen) em rótulos curtos, cantos retos, "P1 Victor / P2 Clara", barra de progresso do dia. | **Médio-alto**: inverte o tema inteiro (todas as cores e estados), e o tom de jogo precisa ser levado aos textos e avisos. | Divertido e noturno; combina com o robô, menos com o lado íntimo do app. |

## Recomendação: 3 · Lagoa

O verde vem do próprio sapo, então app e personagem viram uma coisa só, com um clima calmo de casal e não de jogo.
É a mais legível e a mais barata entre as que mudam de verdade (cartões e listas comuns, tema escuro quase pronto no musgo).

## Decisão (20/12/2026)

O Victor escolheu a **3 · Lagoa**. Ela vale para todo o app e segue os 10 temas de cor e o claro/escuro já existentes.
