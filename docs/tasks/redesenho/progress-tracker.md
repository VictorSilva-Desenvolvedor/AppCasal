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

## 22/12/2026: Meu dia por faixa, barras, hábitos do par

Pedidos do dono: "Meu dia" separado pela faixa do dia + o que sobrou; barra de progresso nos itens com quantidade; criar e apagar hábitos que não foram criados por si, além de arquivar. Depois vieram: barra inferior fixa, avisos do celular saindo da tela e o "Atalhos" com só "Novo evento".

- **Faixas**: os mesmos cortes dos avisos de período (`services/notify/timetable.js`): manhã até 12h, tarde até 18h, noite depois; madrugada conta como manhã. Hora de São Paulo, renovada a cada minuto na tela (`periodAt`, `dayBands` em `inicioUtils.js`, com testes).
- **O que entra na faixa atual**: os itens dela (feitos seguem riscados) e, antes deles, os das faixas anteriores ainda não feitos, com a marca "da manhã"/"da tarde". Feito de faixa anterior some. **Compromisso que já passou não vira sobra** (não tem "feito"). Item com faixa (tarefa) usa a faixa; senão a hora (compromisso, rotina, hábito com lembrete); sem nenhuma, a faixa atual. As faixas seguintes ficam em "Depois: noite · 4", recolhidas até o toque.
- **Hora do hábito**: `/api/today` passou a mandar `reminderTime` (teste em `today.test.js`).
- **Barra de progresso**: um componente só, `components/ui/ProgressBar.jsx` (conta em `progress.js`, com testes), trilho no broto e cheio no lago (par lago × broto ≥ 4,5:1 nos 10 temas × claro/escuro, já conferido pelo `lagoa-paleta.mjs`). O texto "3/8 copos" fica junto; `role="progressbar"` com valor, mínimo, máximo, `aria-valuetext` e rótulo. Dentro de um botão (item do Início, subtarefas do colaborativo) ela é decorativa e o botão diz o número. Entrou em: Início (hábito de quantidade), cartão do hábito (quantidade de hoje, meta "x vezes por semana", subtarefas do colaborativo, semana da rotina) e contagem dos grupos de Tarefas. **Ficaram de fora**: o "x de y feitos" do topo do Início (já tinha barra, no musgo), o desafio de recuperação (já é barra, em tom de alerta) e as metas do Financeiro (valor em reais, não quantidade).
- **Hábitos do par**: qualquer pessoa do casal arquiva, reativa e apaga o hábito que o outro criou. **Apagar fica ao lado de arquivar** (lixeira no cartão ativo, mesma confirmação), sem precisar arquivar antes; hábito de rotina continua sem apagar. Quem criou recebe "hábito apagado" no agrupado "o par fez" (`E.parceiro-fez`, fato `habit-deleted`; nenhum tipo novo de aviso). **Editar continua só com quem criou** (não foi pedido; o botão some para o outro). Criar para o par já existia (Individual + "De quem é esse hábito"; Sincronizado/Espelhado/Colaborativo são dos dois); agora o dono escolhido precisa ser do casal.
- **Barra inferior fixa**: ela não existia no Início (a tela fica fora da casca). Agora aparece lá também; o "Mais" do Início abre "A casa". Fixa no pé, a página tem respiro embaixo, a conversa aberta para acima dela; com campo de texto em foco (teclado) ela sai e a folha desce até o pé. Conferido no `capturas.py` (pé da barra = altura da tela depois de rolar; barra escondida com o campo em foco).
- **Avisos no celular**: o painel do sino ficava preso ao sino (no Início, à esquerda) e saía pela borda. No celular vira folha de largura total abaixo do topo e acima da barra inferior. Conferido no Início e nos Hábitos (painel dentro da tela e com ≥ 85% da largura).
- **"Atalhos" com só "Novo evento"**: era a seção da lateral na Agenda. Virou o botão "Novo evento" direto, só no computador; no celular a Agenda já tem o botão flutuante. Os atalhos do Início (Compromisso, Tarefa, Gasto, Como estou) não mudaram.
- **Capturas**: `inicio-manha-*`, `inicio-tarde-*` (14h30, com a sobra da manhã e o "Depois" aberto), `habitos-barra-*` em Verde claro e Preto & Verde; `habitos-rolada-green-light`, `avisos-aberto-green-light`, `avisos-aberto-habitos-green-light`, `conversa-teclado-green-light`, `agenda-desktop-green-light`.

## 22/12/2026: versão web

Pedido do dono: "o design da versão web tem que ser completamente diferente da mobile; existe uma diferença na visão que a versão web não tem e fica incongruente na web". Feito com o skill impeccable (adapt, modo Operate, dentro da Lagoa; o `DESIGN.md` ainda descreve o Bordado e não foi mexido). Diagnóstico: o Início no computador era a coluna do celular centralizada, sem a lateral; as outras telas tinham a lateral, mas com o voltar e o menu do celular no topo e cartões esticados.

- **Ideia**: no celular o musgo é o topo curvo; na tela larga ele vira a **margem da lagoa**, a lateral fixa à esquerda. O resto é o creme, com o conteúdo em colunas.
- **Três arranjos** (`hooks/layout.js` + `useLayout`, com testes): celular até 768 px (o mesmo corte de sempre da barra inferior), tablet de 769 a 1023, computador a partir de 1024. Todo o CSS novo fica em `styles/web.css`, preso às classes `is-web`/`is-tablet`/`is-desktop`, que só existem fora do celular.
- **Casca**: lateral no musgo com as bolhas do topo, "Início" no começo da lista, módulo aberto em vitória-régia com o texto no musgo (o par do botão de enviar), foco em vitória-régia. O botão de recolher fica no topo da lateral e deixa só os ícones (antes ela sumia de vez e só o menu de cima a trazia). Na Agenda continuam "Novo evento" (vitória-régia) e "Próximos eventos". Cabeçalho enxuto: sem o voltar e o menu do celular; à direita o sino, o tema e o casal (bolinhas e nomes). Busca da Agenda na primeira linha, filtros numa segunda linha sem cartão.
- **Sino**: o painel se ancora no sino pela direita e cabe na altura da tela (antes, na web, a regra da lista de busca o empurrava para fora pela direita; o `capturas.py` agora confere isso também no computador).
- **Início**: entra na casca (no celular ela o deixa sozinho, como antes). A saudação vira o título da página, com o progresso do dia e o "Confira" à direita, no creme (broto e lago). A conversa é uma coluna alta encaixada (`Conversa docked`): inteira, rolando por dentro, campo sempre no pé, o sapo na borda; sem "Ver tudo" nem folha. A partir de 1024 px "Meu dia" (a mesma lógica por faixa) e os atalhos vão para a coluna do lado (380 px) e a conversa acompanha a rolagem. "A casa" e a barra inferior continuam só no celular.
- **Tablet**: a mais simples coerente: a mesma casca, com a lateral sempre só nos ícones e o conteúdo numa coluna (no Início a conversa e depois o dia).
- **Telas**: a partir de 1280 px Hábitos em dois cartões por linha, Tarefas com os grupos (diária, semanal...) lado a lado e o cabeçalho em cima, Configurações em duas colunas de cartões. Agenda e Financeiro já usavam a largura (grade do mês, resumo em quatro); ficaram como estavam, com a casca nova.
- **Modais**: a partir de 768 px já eram centrados e com 420 px; não mudaram. **Painel de detalhe ao lado no lugar de modal ficou de fora**: mudaria o comportamento das telas (abrir/fechar, foco), não só o arranjo.
- **Contraste**: pares novos da lateral (texto e texto suave sobre o musgo com véu de 10%, vitória-régia de foco) entraram no `lagoa-paleta.mjs`: 654 pares, nenhum abaixo do AA. Alvos de 44 px na lateral e no cabeçalho (o recolher tem 36 px, aceito no computador); `prefers-reduced-motion` tira as transições da lateral. O detector do impeccable não achou nada.
- **Celular igual**: capturas do celular feitas no código de antes (worktree no commit `9ebb743`) e no novo, 12 telas × Verde claro e Preto & Verde: as 24 idênticas pixel a pixel. Refeitas em `capturas/` as do Início e dos Hábitos.
- **Capturas web**: `capturas/web/{tela}-{tema}-{1440|1280}.png` (Início, Agenda, Hábitos, Tarefas, Contas, Configurações, sino aberto × Verde claro, Índigo claro, Preto & Verde). O `capturas.py` ganhou `--largura LxA`.
