# Redesenho "Lagoa" — plano

Referência: `opcoes/opcao-3.html` (escolhida em 20/12/2026, ver `opcoes/opcoes.md`).
Regra: só visual. Comportamento e lógica das telas não mudam. Cada passo termina com
`npm run build` e `npx vitest run` passando e um commit `feat(redesenho): ...`.

1. **Tokens e fontes.** Fredoka (títulos) e Mulish (texto) servidas pelo próprio app
   (`@fontsource`), sem a folha do Google Fonts. Paleta da Lagoa calculada da cor de cada tema
   (musgo, lago, vitória-régia, broto, creme, cartão, seixo, tinta) por um script que grava os
   valores prontos em `tokens.css` e confere contraste AA nos 10 temas × claro/escuro.
   Tokens existentes (`--color-bg`, `--color-surface`, `--color-primary`...) passam a apontar
   para a Lagoa; raios maiores, sombras macias; saem a trama do linho, a tela de ponto-cruz e o
   pesponto tracejado.
2. **Casca.** Barra inferior com pílula no celular (Início, Agenda, Hábitos, Contas, Mais), barra
   de cima com botões redondos de 44 px, gaveta lateral no tom da Lagoa, títulos de página em
   Fredoka na cor do musgo, botões em pílula, campos e modais arredondados (modal vira folha
   que sobe no celular).
3. **Início e conversa.** Topo curvo no musgo com o casal, sino, saudação, data, resumo do dia,
   o sapo numa vitória-régia e a barra de progresso; "Hoje" em cartão com bolinhas de feito;
   atalhos redondos (seixos); "Fale com o sapo" no rodapé; conversa aberta como folha creme
   que sobe da lagoa com o sapo na borda. Fecha a Missão 18 de chat-inicio e o visual da
   folha de emoções (Missão 11 de emocoes-popup).
4. **Hábitos.** Cartão redondo com a sequência num círculo e a semana em pílulas.
5. **Calendário.** Grade do mês sem a tela de ponto-cruz, hoje marcado no musgo, pílulas com
   alvo de 44 px no celular, filtros em pílulas (pendências visuais de calendario-enxuto).
6. **Tarefas.** Listas em cartão redondo, bolinha de feito no lago.
7. **Demais telas.** Financeiro, veículos, watchlist, emoções, configurações, login/cadastro e
   o modal de juntar o casal: herdam os tokens; acertos pontuais onde o Bordado tinha enfeite
   próprio.
8. **Capturas e fechamento.** Capturas em `capturas/` (Início, conversa, hábitos, calendário,
   tarefas, configurações × Índigo claro, Verde claro, Verde escuro, Preto & Verde), API
   simulada no Playwright; trackers de chat-inicio, emocoes-popup e calendario-enxuto
   atualizados.
