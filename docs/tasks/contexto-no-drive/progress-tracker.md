# Tarefa: Conversas e contexto do robô no Drive

**Status**: Em andamento (Missões 1–5 feitas; 6 e 7 esperam o Google Cloud) · **Tipo**: Backend · **Criada**: 2026-12-18 · **Roadmap**: app-ativo · **Entrega**: Extra (no fim, depois de todas as entregas) · **Depende de**: cerebro-do-robo (as conversas em `BotMessage` e o montador de contexto); pega as mensagens do grupo sozinha quando `robo-no-grupo` existir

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

- [x] Missão 1: Backend — montar o `.md` de um dia a partir de `BotMessage` — verify: test (UC1)
- [x] Missão 2: Backend — montar o `contexto.md` a partir do montador de contexto do robô — verify: test (UC2)
- [x] Missão 3: Backend — cliente do Drive: achar ou criar a pasta e os arquivos, reescrever um arquivo — verify: test (UC3, com Drive de mentira)
- [x] Missão 4: Backend — rodada de 10 minutos no relógio, só quando há novidade, e reescrita do `contexto.md` à noite — verify: test (UC3, UC4)
- [x] Missão 5: Full-stack — conectar o Google (Drive) em Configurações, guardar o token, mostrar conectado/desconectado — verify: test (UC4)
- [ ] Missão 6: Infra — criar o app no Google Cloud com `drive.file`, publicar, chaves na VPS — verify: build
- [ ] Missão 7: Infra — conferência na VPS com a conta `Teste` — verify: test (UC5)

## Como ficou (Missões 1–5, 19/12/2026)

Tudo publicado **desligado**: sem `DRIVE_EXPORT_ENABLED=true` e as quatro chaves do Google, a
rodada não faz nada e o cartão some de Configurações.

- `backend/src/services/driveExport/`: `dayFile` (UC1), `contextFile` (UC2 e LEIA-ME),
  `driveClient` (pasta, subpasta, criar e reescrever), `auth` (conexão), `round` (relógio),
  `config`. Registro novo `DriveLink`. Rotas `/api/google/drive/*`. Cartão "Conversas no Drive"
  em Configurações (`frontend/src/features/settings/DriveExportCard.jsx`), só funcional.
- Testes: `tests/integration/services/driveExport/` (dayFile, contextFile, driveClient, round) e
  `tests/integration/controllers/driveRoutes.test.js`, todos com o Drive de mentira em
  `tests/helpers/fakeGoogle.js`; `frontend/src/features/settings/driveExportUtils.test.js`.

### Decisões tomadas na implementação (o dono pode querer mudar)

1. **Conexão separada da agenda.** `DriveLink`, uma por espaço de casal, e não o `GoogleLink` de
   cada pessoa. Mesmo app do Google e mesmo endereço de retorno; a tela do Google pede só
   `openid email drive.file`, com `include_granted_scopes` (incremental). Quem só usa a agenda
   nunca vê o pedido do Drive.
2. **Dono = quem conectou primeiro.** Só essa pessoa desconecta ou troca a conta; a outra vê o
   estado ("Só Victor pode mudar esta conexão"). Desconectado, qualquer um dos dois pode conectar.
3. **Desconectar não revoga no Google.** A revogação do Google derruba o app inteiro, e levaria
   junto a agenda da mesma pessoa. O app apaga os tokens e para o envio; tirar o acesso de vez é
   em myaccount.google.com/permissions. Pelo mesmo motivo, desconectar o **Google Agenda** (que
   revoga) derruba o Drive se for a mesma conta: o cartão passa a mostrar "reconecte".
4. **Permissão desmarcada.** Se a pessoa desmarcar o Drive na tela do Google, a conexão é recusada
   e volta com "faltou marcar a permissão do Drive".
5. **Equipe `teste`.** Nunca vai, a não ser com `DRIVE_EXPORT_TEAM=teste` (modo de conferência da
   Missão 7). Só um espaço vai por vez; a pasta então se chama "AppCasal — robô (teste)".
6. **O que entra no `.md` do dia.** Mensagens das pessoas e falas do robô ("fala do robô"). A
   mensagem **apagada no grupo não entra** (a pessoa quis apagar); editada ganha "(editada)";
   áudio entra como a transcrição com "(áudio, transcrito)"; ação desfeita ganha "(desfeito
   depois)".
7. **O `contexto.md`.** Casal (com apelidos), hábitos ativos (dias e hora do lembrete), rotinas,
   tarefas em aberto (todas, não só as do dia), compromissos de 14 dias, silêncio e pausa de cada
   um, perguntas do robô em aberto. **Sem dinheiro** (parcelas e contas que o robô recebe ficam de
   fora). Reescrito às 00h30 (depois da virada das tarefas) e também em toda rodada que levou
   mensagem nova (é o "quando muda algo grande": o que o robô fez muda o contexto).
8. **Marcador por `updatedAt`.** Resposta, desfecho ou "desfazer" que chega depois também conta
   como novidade e reescreve o dia. A primeira ida depois de conectar manda **todo o histórico**
   (um arquivo por dia; é pouco). Falha no meio: o marcador não anda e tudo vai de novo na rodada
   seguinte.
9. **Falhas.** Ficam em `DriveLink.lastError`/`failures` e no log (`[drive] rodada falhou`); o
   cartão mostra "falhou N vezes seguidas; tenta de novo sozinho". Autorização recusada (400/401
   na renovação) ou permissão negada (403 `insufficientPermissions`): "precisa reconectar" e para
   de tentar até reconectar. Na VPS, ao conectar, a primeira ida sai logo.
10. **Pasta ou arquivo apagado à mão** no Drive: o app cria de novo (com `drive.file` ele só vê o
    que criou).

### O que falta: Missão 6 (Google Cloud e VPS), passo a passo para o dono

Se o app do Google Agenda (agenda-google) já foi criado, é **o mesmo app**; só somar o Drive:

1. Google Cloud Console → o projeto do AppCasal → "APIs e serviços" → "Biblioteca": ativar a
   **Google Drive API**.
2. "Tela de permissão OAuth" (Google Auth Platform) → "Acesso a dados" → "Adicionar escopos":
   `https://www.googleapis.com/auth/drive.file` (é "não sensível": não pede verificação).
3. "Público": o app precisa estar **publicado** ("Em produção"), não "Em teste" — em teste a
   autorização vence em 7 dias.
4. O endereço de retorno é o mesmo da agenda (`GOOGLE_REDIRECT_URI`); nada novo a cadastrar.
5. Na VPS, no `.env` do backend: `DRIVE_EXPORT_ENABLED=true` (as quatro `GOOGLE_*` já são as da
   agenda; se ainda não existem: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_KEY` com 64 caracteres hexadecimais). Reiniciar o backend.
6. O Victor abre Configurações **no navegador** (não no app Android) → "Conversas no Drive" →
   "Conectar o Drive" → deixa a permissão do Drive marcada.

### O que falta: Missão 7 (conferência na VPS)

1. Pôr `DRIVE_EXPORT_TEAM=teste` na VPS e reiniciar.
2. Entrar com a conta `Teste` no navegador, conectar o Drive com a conta Google de conferência.
3. Mandar uma mensagem ao robô; em até 10 minutos devem aparecer em "AppCasal — robô (teste)":
   `LEIA-ME.md`, `contexto.md` e `conversas/<hoje>.md`.
4. Desconectar no cartão, tirar `DRIVE_EXPORT_TEAM` (volta a `principal`), reiniciar, e o Victor
   conecta com a conta dele.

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
