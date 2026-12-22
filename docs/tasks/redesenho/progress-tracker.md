# Tarefa: Redesenho "Lagoa" no app inteiro

**Status**: Feito no código (falta conferir em aparelho) · **Tipo**: Frontend (só visual) · **Criada**: 2026-12-20 · **Roadmap**: app-ativo
**Plano**: [plano.md](plano.md) · **Referência**: [opcoes/opcao-3.html](opcoes/opcao-3.html)

## Passos

- [x] 1. Tokens e fontes — paleta gerada por `calendario-web/frontend/scripts/redesenho/lagoa-paleta.mjs` (597 pares de contraste conferidos, nenhum abaixo do AA)
- [x] 2. Casca — barra inferior nova no celular (Início, Agenda, Hábitos, Contas, Mais = a gaveta de sempre); botões em pílula, botões redondos de 44 px, campos com contorno 3:1, modal vira folha com alça no celular
- [x] 3. Início e conversa — topo curvo no musgo com saudação, sapo na vitória-régia e progresso; "Hoje" em cartão com hora na pedrinha e bolinha de feito; atalhos em seixos; conversa fechada vira a barra "Fale com o sapo", aberta vira folha que cobre a tela (Esc e voltar do Android recolhem)
- [x] 4. Hábitos — abas em seixo, cartão redondo, sequência em pedrinha de broto, semana em pílulas cheias na cor de quem fez (o X de ponto-cruz saiu; legenda "cheio = feito"), "feito" no lago
- [x] 5. Calendário — mês num cartão creme redondo (sem a tela de ponto-cruz), hoje em broto com o número no musgo, Mês/Agenda em seixo, setas redondas; botões com 44 px (a pendência dos 42 px de calendario-enxuto); busca e filtros em pílulas
- [x] 6. Tarefas — abas em seixo, cada tipo num cartão redondo, bolinha de feito no lago, botões de 44 px; os botões flutuantes de calendário, hábitos e tarefas sobem acima da barra inferior
- [x] 7. Demais telas — herdam os tokens; saíram os enfeites do Bordado (pesponto nas abas do Financeiro, no cartão da Watchlist e no código do casal; bastidor de madeira no login virou vitória-régia); folha de emoções no tom da Lagoa (alça, folha de 34 px, fechar/voltar redondos de 44 px, véu no musgo)
- [x] 8. Capturas e fechamento — 24 capturas em `capturas/` (6 telas × Índigo claro, Verde claro, Verde escuro, Preto & Verde), API simulada no Playwright por `calendario-web/frontend/scripts/redesenho/capturas.py`; trackers de chat-inicio (Missão 18), emocoes-popup (Missão 11) e calendario-enxuto atualizados

## Decisões e o que não coube

- **Cores prontas em vez de `oklch(from ...)`**: o protótipo calcula a lagoa no navegador; no app as cores saem de um script (`scripts/redesenho/lagoa-paleta.mjs`) e ficam em hex no `tokens.css`, para não depender do suporte do WebView a cor relativa e para o contraste ser conferido (597 pares, AA). `--color-primary` virou o musgo (claro) e o lago clareado (escuro), então todo botão cheio do app já fica na Lagoa.
- **Barra inferior** (não existia): Início, Agenda, Hábitos, Contas e "Mais" (abre a gaveta de sempre, com todos os módulos e Sair). Só no celular (até 768 px); no computador fica a barra lateral. Com ela, "voltar ao início" e o menu da barra de cima somem no celular. O Início não tem barra (como no protótipo): lá a casa continua no botão de menu.
- **Chips "Meu dia / Do casal"** do protótipo não entraram: mudariam o comportamento da faixa (hoje mostra as duas listas, "Meu dia" e "Dia de Clara"). Ficaram as duas listas em cartões.
- **Feito**: o X de ponto-cruz do Bordado virou bolinha cheia no lago (Início e Tarefas) e, nos Hábitos, pílula cheia na cor de quem fez (metade de cada cor quando os dois fizeram), para não perder o "quem fez". Legenda "cheio = feito".
- **Conversa**: fechada é o sapo + "Abrir conversa" + a barra "Fale com o sapo…"; aberta cobre a tela (folha creme sobre o musgo, sapo na borda). Comportamento novo só o necessário para uma folha de tela cheia: Esc e o voltar do Android recolhem, e o foco não se perde. Título "Sapo", "Anota para os dois".
- **Saudação** ("Bom dia!/Boa tarde!/Boa noite!") por hora de São Paulo, com teste (`greeting`, inicioUtils).
- **Pessoas**: as cores de cada pessoa (`--color-person-*`) continuam as mesmas; não mudam com o tema.
- **Fontes**: Fredoka e Mulish pelo `@fontsource` (no pacote do app); saiu o link do Google Fonts.
- **Não conferido**: aparelho Android (teclado com a folha da conversa aberta, área segura) e tablet em captura.

## Início com o chat primeiro (22/12/2026)

Pedido do dono: a conversa com o sapo vem primeiro, "Meu dia" sem os itens do par, e o pote sai do "Como estou". Feito com o skill impeccable (modo Operate, refinamento dentro da Lagoa; o `DESIGN.md` ainda descreve o Bordado e não foi mexido).

- **Ordem da tela**: topo enxuto → conversa → aviso do WhatsApp → boas-vindas (sem par) → "Meu dia" → atalhos.
- **Topo enxuto**: casal e botões; "Bom dia!" e a data numa linha; "x de y feitos" com a barra e o "Confira" na mesma linha. O sapo grande e a vitória-régia saíram do topo (o sapo passou para a conversa, para não ter dois sapos).
- **Conversa no próprio Início**: cartão creme que sobe por cima da borda do topo, com o sapo na vitória-régia saindo do cartão. Mostra as 2 últimas falas (cada uma com a resposta do robô) e o campo de digitar sempre à vista. Se uma pergunta do robô segue aberta mais atrás, o recorte começa nela (`previewMessages`, com teste). Sem rolagem dentro do cartão.
- **"Ver tudo"** abre a conversa inteira na folha de tela cheia de antes (Esc e voltar do Android recolhem; o foco volta para o "Ver tudo"). Tocar no campo não abre mais a folha. Responder a uma pergunta só leva o foco ao campo.
- **"Desfazer último"** desce para a linha de baixo do cabeçalho, sem apertar o título. Desfazer por fala, consultas respondidas e o "não entendi" seguem iguais.
- **"Meu dia"**: saiu a lista "Dia de Clara/Victor". Itens do casal (compromisso sem "só de", hábito do casal) continuam em "Meu dia". `buildStrip` não mudou (ainda separa os do par; só não são mostrados). Dia vazio: "Nada seu hoje. Conte ao sapo o que vem por aí."
- **Contraste**: só pares já conferidos pelo `lagoa-paleta.mjs` (musgo-tx sobre broto, texto e texto suave do topo sobre musgo). Alvos de 44 px; com `prefers-reduced-motion` a folha não anima.
- **Capturas**: `capturas/inicio-*`, `capturas/conversa-*` (refeitas) e `capturas/emocao-*` (folha "Como estou"), nos 4 temas. O `capturas.py` abre a conversa pelo "Ver tudo".
