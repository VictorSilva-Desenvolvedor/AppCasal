# Tarefa: Conversas e contexto do robô no Drive

**Status**: Brainstormed · **Tipo**: Backend · **Criada**: 2026-12-18 · **Roadmap**: app-ativo · **Entrega**: Extra (no fim, depois de todas as entregas) · **Depende de**: cerebro-do-robo (as conversas em `BotMessage` e o montador de contexto); pega as mensagens do grupo sozinha quando `robo-no-grupo` existir

Caminhos relativos a `calendario-web/`. "Robô" é o motor que entende o que se escreve no app ou no grupo. "Drive" é o Google Drive do Victor.

## Problema

Tudo que o casal conversa com o robô e tudo que ele sabe do casal fica preso no banco do app. Se o usuário ligar outro assistente, como o Hermes, ou qualquer agente que leia o Drive, esse assistente começa do zero: não sabe o que foi pedido ontem, o que o robô fez, quais hábitos existem, o que vem na semana.

## Como funciona hoje

Ainda não existe conversa com o robô: ela nasce em `cerebro-do-robo` (registro `BotMessage`, com a mensagem, a origem app ou grupo, a resposta e o desfecho) e o contexto que vai para a IA é montado em `services/bot/` a cada mensagem. Nada sai do banco para fora.

## Resultado

Uma pasta no Drive do Victor, "AppCasal — robô", com arquivos `.md` curtos e legíveis por gente e por outro assistente:

- `conversas/AAAA-MM-DD.md` — um arquivo por dia: cada mensagem com hora, quem mandou, de onde (app ou grupo), o texto, a resposta do robô, o desfecho (fez, perguntou, recusou, não entendeu, erro) e o que foi criado ou mudado (com o nome do item). Áudio entra como a transcrição.
- `contexto.md` — reescrito toda noite e quando muda algo grande: quem é o casal, hábitos ativos (com dias e horários), tarefas do dia, compromissos dos próximos 14 dias, preferências de aviso (silêncio, pausa), perguntas do robô ainda em aberto e a data da última atualização.
- `LEIA-ME.md` — escrito uma vez: o que é cada arquivo, para um assistente novo saber ler a pasta.

Pesa quase nada (texto puro, poucos KB por dia). As conversas saem com atraso de até 10 minutos.

## Decisões já tomadas

- Só o espaço do casal principal vai para o Drive; a equipe `teste` nunca.
- Texto em `.md`, não cópia do banco: serve para ler, não para restaurar (decisão do usuário, 18/12/2026).
- O app só escreve; o que alguém mudar à mão no Drive não volta para o app.
- Senhas, códigos de convite e chaves nunca entram nos arquivos.

## Restrições e notas

- **Quem entra no Google:** conta de serviço não serve: desde 2024 ela não tem espaço próprio no Drive comum e não consegue criar arquivos na pasta de outra pessoa. O caminho é o Victor autorizar uma vez com a conta Google dele, com a permissão mais estreita do Drive (`drive.file`: o app só vê os arquivos que ele mesmo criou). Essa permissão não exige verificação do Google, então o app no Google Cloud pode ser publicado e a autorização não vence em 7 dias (vence se ficar em "teste").
- Se `agenda-google` já tiver feito a entrada com Google, esta tarefa reaproveita a mesma tela e só soma a permissão do Drive.
- O envio é uma rodada no relógio da VPS a cada 10 minutos: junta as mensagens novas do dia e reescreve o arquivo do dia. Falha do Google não trava nada; tenta na rodada seguinte.
- Limite de uso da API do Drive é folgado para isso (dezenas de chamadas por hora).

## Perguntas em aberto

1. **Para quem a pasta é compartilhada?** Valor provisório: fica só no Drive do Victor; ele compartilha à mão com quem quiser (Maria, conta do Hermes).

## Onde cada coisa mora

- Rodada nova no relógio: `backend/src/services/clock.js` (`defaultJobs`).
- Exportador: novo, `backend/src/services/driveExport/` (montar o `.md` do dia, montar o `contexto.md`, enviar ao Drive).
- Contexto: reaproveita o montador de `services/bot/` de `cerebro-do-robo`.
- Autorização: nova rota de conectar o Google em Configurações (ou a de `agenda-google`), guardando o token de renovação cifrado.

## Plano de testes

- **UC1** — o `.md` do dia lista as mensagens em ordem, com hora de São Paulo, origem, resposta, desfecho e itens; só do casal principal.
- **UC2** — o `contexto.md` traz hábitos, tarefas, compromissos de 14 dias, preferências e perguntas abertas; nada de senha, código ou chave.
- **UC3** — rodada sem mensagens novas não chama o Drive; com mensagens novas, reescreve só o arquivo do dia.
- **UC4** — Drive fora do ar ou autorização retirada: a rodada registra o erro, não derruba o servidor e tenta de novo; o app mostra "Drive desconectado" em Configurações.
- **UC5** — na VPS, com a conta `Teste` apontada para uma pasta de teste: os três arquivos aparecem no Drive.

## Missões

- [ ] Missão 1: Backend — montar o `.md` de um dia a partir de `BotMessage` — verify: test (UC1)
- [ ] Missão 2: Backend — montar o `contexto.md` a partir do montador de contexto do robô — verify: test (UC2)
- [ ] Missão 3: Backend — cliente do Drive: achar ou criar a pasta e os arquivos, reescrever um arquivo — verify: test (UC3, com Drive de mentira)
- [ ] Missão 4: Backend — rodada de 10 minutos no relógio, só quando há novidade, e reescrita do `contexto.md` à noite — verify: test (UC3, UC4)
- [ ] Missão 5: Full-stack — conectar o Google (Drive) em Configurações, guardar o token, mostrar conectado/desconectado — verify: test (UC4)
- [ ] Missão 6: Infra — criar o app no Google Cloud com `drive.file`, publicar, chaves na VPS — verify: build
- [ ] Missão 7: Infra — conferência na VPS com a conta `Teste` — verify: test (UC5)

## Como saber que ficou pronto

1. O Victor conecta o Google uma vez em Configurações.
2. Manda uma mensagem ao robô; em até 10 minutos ela aparece em `conversas/<hoje>.md` no Drive.
3. No dia seguinte de manhã, `contexto.md` mostra os hábitos e compromissos da semana.
4. Um assistente que lê o Drive, recebendo só a pasta, responde "o que o casal pediu ao robô ontem?".

## Riscos

- **Autorização vencendo** se o app do Google ficar em modo teste. Corte: publicar o app (permissão `drive.file` não pede verificação).
- **Conversa íntima indo para fora do app.** Corte: só o Drive do Victor, `drive.file`, e um botão de desconectar que para o envio.

## Fora do escopo

- Cópia de segurança do banco (o usuário não quis agora).
- Ler o Drive de volta para o app.
- Anexos e fotos.
