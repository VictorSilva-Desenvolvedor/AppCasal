# Perguntas em aberto — AppCasal ativo

Reunidas dos planos em `docs/tasks/`. Cada plano assumiu um **valor provisório** para seguir
sem travar; se você não responder, é ele que vale. Para mudar uma resposta, edite o plano da
tarefa (é a fonte) e avise, para os planos vizinhos serem conferidos.

## Respostas da Entrega 1 (17/12/2026)

Respondidas pelo usuário. **Valem no lugar dos valores provisórios abaixo.** Os dez planos da
Entrega 1, o roadmap e `costuras.md` já foram atualizados com elas (conferido em 17/12/2026).
Os planos das Entregas 2 e 3 ainda não: o que muda neles está listado em
[continuar-aqui.md](continuar-aqui.md).

| Tarefa | Pergunta | Resposta |
|---|---|---|
| acoes-do-robo | 1. Prazo para desfazer | Com um toque por 3 dias; depois disso ainda dá, mas o app mostra o que vai mudar e pede confirmação. (confirmado) |
| acoes-do-robo | 2. Aviso ao par sobre tarefa | Tarefa criada para o par avisa na hora. Tarefa concluída não avisa uma a uma: sai um aviso só quando o bloco do dia (manhã, tarde ou noite) fecha. (confirmado) |
| acoes-do-robo | 3. Empurrãozinho pelo robô | Sim, igual ao app. |
| avisos-essenciais | 1. Quem recebe avisos de compromisso | Acaba a mecânica de convite. Todo compromisso é dos dois, menos os que forem ditos como de uma pessoa só ("festa da minha mãe, só pra mim"). |
| avisos-essenciais | 2. Fechamento do dia | 21h45. |
| avisos-essenciais | 3. Aviso "foi?" | Vai para a Entrega 2, junto com a rotina, já completo. Regra geral dada pelo usuário: o que só funciona bem numa entrega futura fica para ela; prazo não importa. |
| avisos-essenciais | 4. Hábito sem horário | O app olha a hora e o dia em que o hábito costuma ser marcado e avisa perto disso. Sem histórico ainda: resumo da manhã e aviso das 21h. (a parte "sem histórico" é suposição minha) |
| botoes-no-aviso | 1. Instalar o APK | Assinatura fixa, por não custar dinheiro. |
| botoes-no-aviso | 2. Hábito de quantidade | Botão "Abrir". |
| botoes-no-aviso | 3. "Feito" sem internet | As duas coisas: avisa que não registrou e tenta de novo sozinho quando a internet voltar. |
| cerebro-do-robo | 1. Espera da pergunta | 1 hora. |
| cerebro-do-robo | 2. Mensagem não entendida | Sem resposta em texto: só uma marca de X na mensagem quando deu erro ou não entendeu. |
| cerebro-do-robo | 3. Quem desfaz | Qualquer um dos dois. |
| chat-inicio | 1. Tarefas da faixa | Diárias e avulsas abertas. |
| chat-inicio | 2. "Foi" no compromisso da faixa | Não; só lembrete. |
| chat-inicio | 3. Sino na tela inicial | Sim, o mesmo sino. |
| entrega-de-avisos | 1. Celular e navegador | Só no celular; navegador é reserva. |
| fila-de-avisos | 1. Intervalo mínimo | 5 minutos; hora marcada passa na frente. |
| fila-de-avisos | 2. Hora marcada no silêncio | Silêncio das 22h às 4h30. Só os avisos de hora marcada (antes e na hora) tocam dentro do silêncio. (confirmado) |
| fila-de-avisos | 3. Lista do sino | Todos os avisos; mostra os 30 mais recentes e um "listar mais" para os antigos. |
| frases-de-teste | 1. Frases | O usuário revisa a lista (cerca de 10 frases reais). |
| frases-de-teste | 2. Critério | Acerto. |
| frases-de-teste | 3. Teto de gasto | Sem teto no primeiro mês; criar uma aba em Configurações que mostra o uso da IA. |
| servidor-na-vps | 1. Endereço | O nome da Hostinger (`srv2286044.hstgr.cloud`). |
| servidor-na-vps | 2. Região | Não perguntada: a VPS já foi contratada. |
| servidor-na-vps | 3. Alerta de queda | Sem alerta. |
| sessao-login | 1. Sessão | 90 dias. |

### Perguntas novas depois das respostas

Surgiram ao aplicar as respostas nos planos. Cada plano segue pelo valor provisório.

**acoes-do-robo — Nova 1. Marcação de hábito feita pelo robô: dá para desfazer depois que o dia virou?** A sequência é fechada à 00:05 e, hoje, não é refeita.

- **A. Não nesta entrega; só no mesmo dia.** O desfazer de 3 dias para hábito chega na Entrega 2, com o recálculo da sequência. Custo: nenhum; quem percebe o erro no dia seguinte apaga a marcação pela tela de Hábitos.
- **B. Sim, já: desfaz e refaz a sequência daquele hábito.** Custo: 2 a 3 missões a mais na Entrega 1.
- **C. Sim, mas sem refazer a sequência.** Custo: nenhum; o app fica mostrando uma sequência errada.
- **Recomendação**: A. **Valor provisório**: A.

**avisos-essenciais — Nova 1. Tarefas que não têm bloco: concluir avisa o par?** Ficam de fora dos blocos as diárias de "o dia todo", as avulsas, as semanais e as mensais.

- **A. Não avisam.** Custo: nenhum; o par não fica sabendo que a avulsa que ele pediu foi feita, a não ser abrindo o app.
- **B. "O dia todo" vira um quarto bloco, e a avulsa criada pelo par avisa quando é concluída.** Custo: uma regra a mais; de 1 a 3 avisos a mais por dia.
- **C. Um aviso só no fim do dia, quando tudo fecha, como hoje.** Custo: nenhum; contraria "um aviso por bloco".
- **Recomendação**: A agora; B se o par sentir falta. **Valor provisório**: A.

**avisos-essenciais — Nova 2. Existe um aviso na hora do compromisso, além dos de 1 hora e de 15 minutos antes?** A resposta sobre o silêncio fala em avisar "antes e na hora".

- **A. Sim, para todo compromisso com hora que não repete por dia ou por semana** ("Dentista: é agora"). Custo: um aviso a mais por compromisso, que agora chega para os dois.
- **B. Só para compromisso dentro do silêncio da noite.** Custo: uma regra a mais.
- **C. Não; "na hora" quer dizer os avisos de hora marcada que já existem.** Custo: nenhum.
- **Recomendação**: A. **Valor provisório**: A.

**avisos-essenciais — Nova 3. Hábito sem horário e ainda sem histórico: quando avisa?**

- **A. Entra no resumo da manhã e no aviso das 21h, mesmo sem sequência.** Custo: nenhum.
- **B. Só no resumo da manhã.** Custo: nenhum; o hábito novo fica com um lembrete só.
- **C. Avisa num horário padrão (por exemplo 9h) até aprender.** Custo: pequeno; o app chuta um horário que a pessoa não escolheu.
- **Recomendação**: A. **Valor provisório**: A.

**cerebro-do-robo — Nova 1. Quando o robô entendeu o pedido mas não vai fazer, ele responde em texto ou só marca o X?** Casos: ação que só chega na Entrega 2 ("parcela da moto paga"), hábito colaborativo, compromisso que já existe.

- **A. Responde uma linha explicando** ("Ainda não faço isso por aqui", "Já está marcado"). Custo: nenhum.
- **B. Só o X.** Custo: nenhum; a pessoa não sabe se o robô não entendeu ou se entendeu e não pôde.
- **C. Um X com o motivo ao tocar nele.** Custo: um toque a mais e uma peça de tela a mais.
- **Recomendação**: A. **Valor provisório**: A.

**Decisão minha a confirmar (não é pergunta de três opções).** A aba "Uso da IA" e a retirada do convite ficaram na Entrega 1, dentro de `chat-inicio`: a aba, porque sem teto de gasto é ela que mostra a conta desde o primeiro mês; o convite, para as telas e o servidor saírem juntos, sem um período com tela de convite que não faz nada. Com isso `chat-inicio` passou de 19 para 22 missões. Se preferir, as duas coisas podem ir para a Entrega 2.

**Ainda sem acordo entre planos:** quem pode responder uma pergunta do robô. Em `cerebro-do-robo`, só o dono da pergunta; em `robo-no-grupo`, quem citar a pergunta.

## Respostas da terceira rodada (18/12/2026)

| Plano | Pergunta | Resposta |
|---|---|---|
| resumo-no-grupo, whatsapp-na-vps | Enquete de tarefas exige guardar mensagens | **Guarda por 24 horas e manda uma enquete nova no outro dia** (resposta escrita; nenhuma das três opções). A confirmar na pesquisa da Evolution se dá para guardar só o grupo |
| botoes-no-aviso | Marca dos celulares | Um Xiaomi e um Samsung; os dois aceitam APK |
| botoes-no-aviso | Como o app foi instalado | O assistente gera o APK; o usuário manda pelo WhatsApp ou por e-mail |

## Respostas da segunda rodada (17/12/2026)

Dadas pelo usuário pela ferramenta de perguntas. Regra que ele deu junto: **não separar as
escolhas por entrega**; o que vale é como o produto final se comporta. Em que entrega cada
peça entra é decisão do assistente. Os planos **já foram atualizados** com esta tabela (missões e
casos de teste); cada plano tem um bloco de respostas no começo de "Perguntas em aberto".

| Plano | Pergunta | Resposta |
|---|---|---|
| acoes-do-robo | Nova 1: desfazer marcação de hábito depois que o dia virou | No produto final funciona: desfaz em até 3 dias e refaz a sequência. Fica onde já está planejado (`habito-tarefa`) |
| avisos-essenciais | Nova 1: tarefa sem bloco avisa o par ao ser concluída? | **Avisa quando é feita** (resposta escrita pelo usuário). Vale para "o dia todo", avulsa, semanal e mensal: um aviso por tarefa. As de bloco seguem só com `E.bloco-fechado` |
| avisos-essenciais | Nova 2: aviso na hora do compromisso | A: sim, sempre (`A.na-hora`) |
| avisos-essenciais | Nova 3: hábito sem horário e sem histórico | A: resumo da manhã e aviso das 21h |
| cerebro-do-robo | Nova 1: entendeu mas não pode fazer | A: explica em uma linha |
| cerebro-do-robo, robo-no-grupo (3) | Quem responde a pergunta do robô | O par também pode, citando a pergunta (no app, tocando nela). Fecha a divergência entre os dois planos |
| roadmap | Contagem regressiva | **10, 5, 3 e 1 dia** (o usuário acrescentou os 10 dias) |
| acoes-restantes | 1: parcela do veículo e Financeiro | C: liga as duas coisas |
| acoes-restantes | 2: "cancela o psicólogo" em série | B: oferece "só a próxima" ou "todas" |
| acoes-restantes | 3: categoria do gasto dito no chat | B: a IA escolhe; sem certeza, sem categoria |
| ajustes-de-avisos | 1: aviso de compromisso durante a pausa de 2h | (a): sai sem som |
| ajustes-de-avisos | 2: níveis | (a): Completo, Médio e Essencial |
| calendario-enxuto | 1: visões | A: mês e agenda |
| calendario-enxuto | 2: edição de compromisso que se repete | A: "só este dia" e "este e os próximos" |
| calendario-enxuto | 3: arrastar na tela larga | A: sim, corrigido; o que se repete não arrasta |
| catalogo-completo | 1: como o aviso fala do humor | **(c): a IA concorda pelo nome** (não era a recomendada) |
| catalogo-completo | 2: o que do humor aparece no aviso | **(b): emoção e motivo** (não era a recomendada) |
| catalogo-completo | 3: aviso perguntando o humor | (a): manhã, tarde e noite |
| catalogo-completo | 4: fatos acabam antes do piso | (a): manda menos e registra o dia |
| catalogo-completo | 5: onde ler o resumo da semana | (a): na conversa com o robô |
| emocoes-popup | 1: app aberto de madrugada | **Resposta escrita: existe uma pergunta "de madrugada", a mais, só dentro do app; não gera aviso nenhum** (nem para a pessoa nem para o par) |
| emocoes-popup | 3: o que continua dando para ver | **C: a tela de Emoções continua, só que mais escondida** (fora da lista de módulos) |
| enxugar-modulos | 1: simulações salvas do Financeiro | **C: a tela sai e os dados ficam no banco**, sem exportar nem apagar |
| enxugar-modulos | 3: quando a tela Resumo sai | A: só depois que o resumo novo existir |
| habito-tarefa | 1: semana da rotina | B: segunda a domingo |
| habito-tarefa | 2: o que a sequência conta | A: semanas cheias seguidas |
| habito-tarefa | 3: marcar com atraso | A: dentro da semana atual |
| habito-tarefa | 4: pedido dos dois | **B: cria duas rotinas, uma para cada** (não era a recomendada) |
| habito-tarefa | 5: rotina recebe o "foi?" | A: só se não foi marcada até 1 hora depois |
| medir-avisos | 1: o motor muda sozinho? | (a): muda, conta na conversa e deixa desfazer |
| medir-avisos | 2: bloco "Como estão meus avisos" | **(b): só a lista de mudanças e o interruptor, sem números** |
| medir-avisos | 3: o que conta como ignorado | (a): não tocou, não abriu o app em 10 min e não fez nada ligado |
| sem-vez-alternada | 1: destino dos hábitos de vez alternada | A: Sincronizado |
| texto-por-ia | 1: tom padrão | (a): carinhoso |
| texto-por-ia | 2: humor para a IA de fora | (a): só o nome da emoção |
| watchlist-enxuta | 1: adicionar pela tela | B: campo de uma linha |
| watchlist-enxuta | 2: "em andamento" | A: seção "Vendo" |
| agenda-google | 1: o Google também avisa? | A: só o app avisa |
| agenda-google | 2: duração do compromisso | A: sempre 1 hora |
| agenda-google | 4: quem entra no Google | **C: cada um conecta a própria conta e o app escreve nas duas agendas** (não era a recomendada; muda o desenho do plano) |
| agenda-google | 3: o que vai dos compromissos que já existem | B: só o que ainda vem, mais as séries que continuam valendo |
| agenda-google | 5: compromisso só de uma pessoa | Refeita depois da resposta 4: **vai só para a agenda do dono**; o que é dos dois vai para as duas |
| resumo-no-grupo | 1: o que vai ao grupo | **B mais as tarefas** (resposta escrita): resumo da manhã, resumo da semana, cobrança de conta às 18h e as tarefas |
| resumo-no-grupo | 3: como as tarefas aparecem | **Resposta escrita: no formato de lista/enquete do WhatsApp; responder a um item quer dizer "fiz essa tarefa hoje"**. A confirmar na pesquisa se a Evolution envia enquete e entrega o voto |
| resumo-no-grupo | 2: resumo no celular e no grupo | A: os dois ficam |
| robo-no-grupo | 1: áudio | **B: sim, o áudio é transcrito por IA** (não era a recomendada; 3 a 4 missões a mais) |
| robo-no-grupo | 2: marca do robô | **Emoji 🤖 mais um nome trocável em Configurações** (resposta escrita; junta A e C) |
| robo-no-grupo | 4: mensagem editada | A: desfaz e refaz; se alguém mexeu no item, marca "confira" |
| robo-no-grupo | 5: não entendeu ou deu erro no grupo | A: sem reação quando não entendeu; ❌ quando deu erro |
| whatsapp-na-vps | 1: cadastro do grupo | **B: escolher numa lista de grupos** (não era a recomendada). Ajuste do assistente: quem é quem não sai do número de telefone (num grupo o WhatsApp pode esconder o número); o dono toca em quem é quem na lista de participantes do grupo |
| whatsapp-na-vps | 2: aviso "robô sem sinal" | A: sem som, mais a faixa na tela inicial |
| whatsapp-na-vps | 3: se um núcleo não bastar | **C: manter um núcleo e aceitar o atraso** (não era a recomendada) |

Três perguntas técnicas não foram levadas ao usuário; o assistente ficou com a recomendada:
`ajustes-de-avisos` 3 (a: quem silenciou "lembretes de hábito" começa com a família Hábitos
desligada), `emocoes-popup` 2 (A: "já perguntei nesta faixa" fica guardado no aparelho) e
`enxugar-modulos` 2 (B: cópia completa mais planilha, para Doces e Atualizações).

A pergunta `texto-por-ia` 3 já estava respondida pela decisão "sem teto de gasto".

## Entrega 1

As opções abaixo ficam registradas para consulta; o que vale é a tabela de respostas acima.

### acoes-do-robo

Plano: [progress-tracker.md](../../tasks/acoes-do-robo/progress-tracker.md)

**1. Até quando dá para desfazer uma ação do robô?**
- (a) Só nos primeiros 5 minutos. Custo: simples e seguro, mas quem vê o erro uma hora depois precisa corrigir à mão.
- (b) Até o fim do dia (meia-noite de São Paulo), enquanto ninguém mexeu no item. Custo: nenhum a mais; casa com o prazo natural do hábito. **Recomendada.**
- (c) Sempre, enquanto ninguém mexeu no item. Custo: desfazer coisas antigas pode surpreender (um compromisso de semanas some) e complica a sequência de hábitos.
- Valor provisório: (b).

**2. Quando o robô cria ou conclui uma tarefa na lista do par ("Victor, leva o carro na revisão"), o par recebe aviso já na Entrega 1?**
- (a) Sim, o mesmo aviso que o app manda hoje nesses casos. Custo: nenhum; depois migra para a fila junto com os outros. **Recomendada.**
- (b) Não; aparece só na conversa do casal. Custo: o par pode não ver que ganhou uma tarefa.
- (c) Esperar a fila ficar pronta. Custo: esta tarefa passaria a depender de `fila-de-avisos`.
- Valor provisório: (a). Só o aviso "Novo evento" é cortado para o robô, como está em `costuras.md`.

**3. O empurrãozinho de hábito ("Victor já fez Academia hoje. Sua vez!") sai também quando a marcação veio do robô?**
- (a) Sim, igual a marcar pelo app. Custo: nenhum. **Recomendada**, porque o par não sabe por onde o outro marcou.
- (b) Não, até a fila existir. Custo: marcar pelo robô fica mais "mudo" do que marcar pelo app.
- (c) Só nos hábitos de casal, não nos colaborativos. Custo: uma regra a mais para explicar.
- Valor provisório: (a).

### avisos-essenciais

Plano: [progress-tracker.md](../../tasks/avisos-essenciais/progress-tracker.md)

**1. Quem recebe os avisos de um compromisso?**

- **A. Quem criou e quem aceitou convite** (como hoje). Custo: nenhum; um compromisso dos dois criado por um só avisa só quem criou, a menos que haja convite.
- **B. Os dois, sempre.** Custo: pequeno; cada um recebe "faltam 15 minutos" do dentista do outro, o que dobra o ruído de hora marcada.
- **C. Quem criou recebe tudo; o outro recebe só a véspera e a linha no resumo.** Custo: médio, uma regra a mais por tipo.
- **Recomendação**: A agora. A pergunta "é dos dois?" cabe ao robô (`cerebro-do-robo`) e pede um campo novo no compromisso.
- **Valor provisório**: A.

**2. O fechamento do dia está previsto para 22h, e o silêncio começa às 22h. Como fica?**

- **A. Fechamento às 21h45.** Custo: nenhum; fica 45 minutos depois do aviso de sequência em risco.
- **B. Fechamento às 22h e silêncio padrão a partir de 22h30.** Custo: pequeno; meia hora a mais de avisos à noite para todos os tipos.
- **C. Fechamento às 22h, fora da regra do silêncio**, por chegar sem som. Custo: uma exceção a mais na fila; se outro aviso ocupar a vez, ele atrasa e some.
- **Recomendação**: A.
- **Valor provisório**: A (21h45).

**3. O que o "foi?" faz com a resposta na primeira entrega?** O compromisso não tem "feito", e a rotina conectada (que ligaria a resposta ao hábito) é da Entrega 2.

- **A. Só registra a resposta no próprio aviso.** Custo: nenhum; a resposta ainda não muda nada no app, mas fica guardada para a rotina e para a medição.
- **B. "Não fui" faz o robô perguntar se remarca.** Custo: depende de `cerebro-do-robo` e do tipo de pergunta de `catalogo-completo`.
- **C. Deixar o "foi?" para a Entrega 2, junto com a rotina.** Custo: nenhum agora; um tipo a menos por compromisso no dia.
- **Recomendação**: A.
- **Valor provisório**: A.

**4. Hábito sem horário de lembrete: quando avisa?**

- **A. Não tem aviso "na hora"**; entra no resumo da manhã e, se tiver sequência, no aviso das 21h. Custo: nenhum; menos avisos para quem não preencheu horário.
- **B. Horário padrão por tipo de hábito** (por exemplo, 9h para os de saúde). Custo: pequeno; o app passa a chutar um horário que a pessoa não escolheu.
- **C. Pedir o horário ao criar ou editar o hábito.** Custo: mudança na tela de hábitos e nos hábitos que já existem.
- **Recomendação**: A agora; C quando a tela de hábitos for mexida.
- **Valor provisório**: A.

### botoes-no-aviso

Plano: [progress-tracker.md](../../tasks/botoes-no-aviso/progress-tracker.md)

**1. Como o APK novo chega nos dois celulares?**

- **A. Desinstalar e instalar de novo a cada versão.** Custo: nenhum agora; a cada atualização os dois entram de novo na conta e o celular se registra de novo.
- **B. Assinatura fixa no fluxo que gera o APK.** Custo: uma configuração única (criar a chave e guardá-la nos segredos do GitHub, cerca de uma hora, com um passo feito pelo usuário); depois, cada APK instala por cima do anterior. A primeira troca ainda exige desinstalar.
- **C. Loja do Google, em teste interno.** Custo: taxa única da conta de desenvolvedor e a revisão da loja; atualização automática.
- **Recomendação**: B.
- **Valor provisório**: B (Missão 13).

**2. Hábito de quantidade (por exemplo, copos de água): o que o botão do aviso faz?**

- **A. "Abrir"**: leva ao hábito no app. Custo: nenhum; não resolve com um toque.
- **B. "+1"**: soma uma unidade. Custo: pequeno; fica estranho para unidades como minutos ou mililitros.
- **C. "Responder" com o número.** Custo: maior; depende do campo de resposta, que nem todo navegador tem.
- **Recomendação**: A agora; B depois, só para hábitos em que a pessoa escolher.
- **Valor provisório**: A.

**3. Tocou "Feito" sem internet. O que acontece?**

- **A. O aviso fica na tela dizendo "não deu para registrar; toque para abrir".** Custo: nenhum a mais.
- **B. O celular tenta de novo sozinho quando a internet voltar.** Custo: uma peça nativa a mais e mais casos para testar em aparelho; a pessoa não sabe na hora se valeu.
- **C. Abre o app na hora.** Custo: nenhum; contraria a ideia de agir sem abrir.
- **Recomendação**: A na primeira versão; B se o teste em aparelho mostrar que a falha é comum.
- **Valor provisório**: A.

### cerebro-do-robo

Plano: [progress-tracker.md](../../tasks/cerebro-do-robo/progress-tracker.md)

**1. Quanto tempo o robô espera a resposta de uma pergunta antes de gravar o palpite?**
- (a) 15 minutos. Custo: quem saiu do app por um instante volta e já encontra o palpite gravado; e não cabe o aviso de "vou gravar em 30 min".
- (b) 1 hora. Custo: nenhum a mais; dá tempo de responder e o item ainda entra no mesmo dia. **Recomendada.**
- (c) Até o fim do dia. Custo: um compromisso de hoje à tarde pode ficar sem ser marcado a tempo.
- Valor provisório: (b), num número fácil de trocar.

**2. No chat do app, o que o robô faz com uma mensagem que não entendeu ou que não é para ele ("kkk", "sim" solto)?**
- (a) Fica em silêncio. Custo: nenhum; mas no chat, onde a pessoa fala direto com o robô, parece que travou.
- (b) Responde uma linha curta, do tipo "Não anotei nada disso". No grupo de WhatsApp, quando chegar, continua em silêncio. Custo: uma regra por origem. **Recomendada.**
- (c) Pergunta de volta "o que você quis dizer?". Custo: gasta a única pergunta em aberto da pessoa com conversa fiada.
- Valor provisório: (b).

**3. Quem pode desfazer o que o robô fez a partir de uma mensagem?**
- (a) Só quem mandou a mensagem. Custo: se o Victor marcou errado algo da Maria, ela precisa pedir a ele ou corrigir à mão.
- (b) Qualquer um dos dois. Custo: nenhum; é a regra que as tarefas já seguem (qualquer um do casal marca e desmarca). **Recomendada.**
- (c) Quem mandou e o dono do item. Custo: uma regra a mais para explicar e testar.
- Valor provisório: (b).

### chat-inicio

Plano: [progress-tracker.md](../../tasks/chat-inicio/progress-tracker.md)

**1. O que entra em "tarefas do dia" na faixa?**
- (a) Só as diárias. Custo: "Comprar ração", que é avulsa, não aparece; a pessoa precisa ir à tela de Tarefas.
- (b) As diárias e as avulsas ainda abertas. Custo: a faixa cresce se as avulsas acumularem; resolve-se mostrando as cinco primeiras e um "ver todas". **Recomendada.**
- (c) Tudo o que está aberto, incluindo semanais e mensais. Custo: a faixa vira a tela de Tarefas inteira; a semanal hoje não tem dia e ficaria ali a semana toda.
- Valor provisório: (b).

**2. O compromisso da faixa pode ser marcado como "foi"?**
- (a) Não; ele só aparece com a hora e esmaece depois que passa. Custo: nenhum. **Recomendada.**
- (b) Sim, guardando o "foi" de cada dia. Custo: um registro novo no servidor e regra para compromisso repetido; faz mais sentido junto do aviso "foi?" da tarefa `catalogo-completo`.
- (c) Sim, mas só escondendo da faixa neste aparelho. Custo: o par não vê, e a marca se perde ao reinstalar.
- Valor provisório: (a).

**3. A tela inicial nova tem o sino de avisos?**
- (a) Sim, o mesmo sino das telas internas, no cabeçalho. Custo: quase nenhum; o componente já existe. **Recomendada.**
- (b) Não; o que pede resposta aparece na conversa e no contador "confira". Custo: avisos que não são do robô (contas, lembretes) ficam sem lugar na tela inicial.
- (c) Um sino só com os avisos que pedem ação e ainda estão sem resposta. Custo: lista nova com filtro no servidor; é a opção C que a tarefa `fila-de-avisos` deixou para cá.
- Valor provisório: (a).

### entrega-de-avisos

Plano: [progress-tracker.md](../../tasks/entrega-de-avisos/progress-tracker.md)

**1. Quem tem o app no celular e também ativou avisos no navegador do computador: o aviso toca nos dois?**

- **A. Só no celular** (o navegador vira reserva: só é usado por quem não tem o app, ou quando o celular falhou). Custo: nenhum a mais; no computador não aparece aviso para quem tem o app.
- **B. Em todos os aparelhos.** Custo: nenhum de código; quem tem o app e o Chrome no mesmo celular com avisos ativados recebe em dobro, e com 30 a 40 avisos por dia o computador toca o dia todo.
- **C. Escolha por aparelho** em Configurações ("este aparelho recebe avisos"). Custo: um campo a mais no registro do aparelho e uma tela; pertence melhor a `ajustes-de-avisos`.
- **Recomendação**: A agora; C quando `ajustes-de-avisos` chegar.
- **Valor provisório**: A.

### fila-de-avisos

Plano: [progress-tracker.md](../../tasks/fila-de-avisos/progress-tracker.md)

**1. Qual a distância mínima entre dois avisos para a mesma pessoa?**

- **A. 2 minutos.** Custo: rajadas quase coladas quando várias coisas caem juntas; mais chance de o Android reduzir o som.
- **B. 5 minutos**, com exceção para hora marcada ("faltam 15 minutos" não espera). Custo: num minuto cheio, o terceiro aviso sai 10 minutos depois.
- **C. 10 minutos.** Custo: com 30 a 40 avisos por dia, avisos de baixa prioridade passam a vencer na espera.
- **Recomendação**: B.
- **Valor provisório**: 5 minutos, hora marcada passa na frente.

**2. Compromisso cedo ou tarde (por exemplo 6h30 ou 23h): o aviso de "1 hora antes" cai dentro do silêncio. O que acontece?**

- **A. Hora marcada fura o silêncio**, com som. Custo: pode tocar de madrugada, mas só para algo que a própria pessoa marcou.
- **B. Nunca fura**; o compromisso aparece só no resumo da véspera. Custo: a pessoa pode perder a hora.
- **C. Fura sem som** (chega em silêncio). Custo: uma regra a mais; aviso que não toca de madrugada ajuda pouco.
- **Recomendação**: A.
- **Valor provisório**: A, só para os tipos de hora marcada.

**3. O sino dentro do app passa a mostrar os avisos da fila?**

- **A. Não nesta entrega**; o sino continua com o que o parceiro fez. Custo: nenhum; o aviso perdido no celular não fica listado no app.
- **B. Sim, todos.** Custo: uma tela de lista nova e 30 a 40 linhas por dia no sino.
- **C. Só os que pedem ação e ainda estão sem resposta.** Custo: a lista nova, com filtro; faz mais sentido junto de `chat-inicio`, que redesenha a tela inicial.
- **Recomendação**: A agora; C quando `chat-inicio` for planejada.
- **Valor provisório**: A.

### frases-de-teste

Plano: [progress-tracker.md](../../tasks/frases-de-teste/progress-tracker.md)

**1. As frases são as do plano ou as reais de vocês?** O roadmap fala em "mensagens reais". As 35 acima foram escritas para cobrir os casos, não copiadas de conversas.
- (a) Usar a lista como está. Custo: zero. Risco: não refletir o jeito de vocês escreverem.
- (b) Você revisa a lista e troca ou acrescenta umas 10 frases do jeito que vocês escrevem de verdade, e ajusta os hábitos e tarefas do cenário para os reais. Custo: uns 30 minutos seus. **Recomendada.**
- (c) Exportar uma conversa de WhatsApp e tirar de lá 100 frases ou mais. Custo: horas de triagem, e expõe a conversa privada, que o roadmap deixou fora do escopo.
- Valor provisório: (a), a lista do plano.

**2. O que pesa mais na escolha?**
- (a) Acerto acima de tudo; preço e demora só desempatam. Custo: pode sair alguns reais mais caro por mês. **Recomendada**, porque um robô que grava errado custa mais confiança do que dinheiro.
- (b) O mais barato, desde que passe do mínimo de 85%. Custo: aceita mais erros leves.
- (c) O mais rápido, desde que passe do mínimo. Custo: aceita mais erros leves e pode sair mais caro.
- Valor provisório: (a), que é a regra de escolha escrita acima.

**3. Existe um teto de gasto mensal com IA?** Serve para eliminar um fornecedor e para a tarefa `texto-por-ia`.
- (a) Até R$ 10 por mês. Custo: pode obrigar a cortar o texto por IA dos avisos.
- (b) Até R$ 30 por mês. Custo: nenhum corte previsto. **Recomendada.**
- (c) Sem teto; decidir vendo o placar. Custo: uma rodada a mais de conversa depois.
- Valor provisório: (b).

### servidor-na-vps

Plano: [progress-tracker.md](../../tasks/servidor-na-vps/progress-tracker.md)

**1. Qual vai ser o endereço do servidor?** O certificado (o cadeado) exige um nome de site.

- **Domínio próprio (recomendado)** — custo: cerca de R$ 40 por ano num `.com.br` e alguns
  minutos de configuração. É estável, é seu, e serve depois para a tela de autorização do Google
  e para o WhatsApp.
- **Subdomínio gratuito de um serviço de terceiros** — custo: zero em dinheiro; depende de um
  serviço que pode sair do ar ou mudar as regras, e o nome aparece estranho na tela do Google.
- **O nome que a Hostinger dá à máquina** — custo: zero; fica a confirmar se ele aceita
  certificado, e o nome muda se a máquina for trocada.

Valor provisório: **domínio próprio**. O plano escreve "o endereço da VPS" até o nome existir.

**2. Em que região a VPS é contratada?**

- **Na mesma região do banco Atlas (recomendado)** — custo: se o banco estiver nos Estados
  Unidos, o celular fala com um servidor um pouco mais longe; em troca, servidor e banco ficam
  lado a lado e cada tela carrega mais rápido.
- **São Paulo** — custo: se o banco não estiver em São Paulo, cada consulta atravessa o
  continente e as telas com muitas consultas ficam lentas. Só é a melhor opção se o banco também
  estiver lá.
- **A mais barata disponível** — custo: pode ficar longe dos celulares e do banco ao mesmo tempo.

Valor provisório: **mesma região do Atlas**, a confirmar no painel do Atlas antes de contratar.

**3. Por onde chega o alerta de "servidor fora do ar"?** Não pode ser pelo próprio app, que
depende do servidor.

- **E-mail (recomendado para começar)** — custo: zero; pode demorar a ser visto.
- **Aplicativo de mensagens com notificação (Telegram, por exemplo)** — custo: criar conta e
  configurar; toca no celular na hora.
- **Sem alerta** — custo: zero trabalho; a queda só é descoberta quando os avisos param.

Valor provisório: **e-mail do usuário**.

### sessao-login

Plano: [progress-tracker.md](../../tasks/sessao-login/progress-tracker.md)

**1. Quanto tempo a pessoa pode ficar sem abrir o app antes de precisar digitar a senha de novo?**

- **30 dias** — custo: quem viajar ou ficar um mês usando só os botões das notificações cai na
  tela de entrar; um celular perdido fica logado por até 30 dias.
- **90 dias (recomendado)** — custo: um celular perdido fica logado por até 90 dias, e hoje não
  existe "sair de todos os aparelhos". Na prática a pessoa quase nunca vê a tela de entrar.
- **1 ano** — custo: o mesmo risco, por um ano; em troca, praticamente nunca pede senha.

Recomendação: 90 dias. Valor provisório que o plano assume: **90 dias**, guardado num ponto só,
de forma que trocar depois seja mudar um número.

## Entrega 2

### acoes-restantes

Plano: [progress-tracker.md](../../tasks/acoes-restantes/progress-tracker.md)

**1. Marcar a parcela do veículo como paga também mexe no Financeiro?** Vale para o robô e para o botão da tela de Veículos, que passam a usar a mesma regra.

- **A. Não; só a parcela muda, como hoje.** Custo: nenhum. O gasto com a moto não aparece no Financeiro, a menos que o casal lance à parte.
- **B. Sempre lança uma despesa nova, já paga, no Financeiro.** Custo: 2 missões. Se o casal já mantém "Parcela da moto" como despesa fixa, o gasto passa a contar em dobro.
- **C. Liga as duas coisas:** se existe no Financeiro uma despesa em aberto daquele mês com o mesmo valor, marca essa como paga; se não existe, lança uma nova. Desfazer desfaz os dois lados. Custo: 2 missões (9 e 10), mais o risco de casar com a despesa errada quando há duas de mesmo valor (nesse caso, não casa e lança nova).
- **Recomendação**: C. Resolve o achado do roadmap sem contar em dobro.
- **Valor provisório**: C. Se a resposta for A, as missões 9 e 10 saem.

**2. "Cancela o psicólogo", quando o compromisso se repete: o que o robô faz?**

- **A. Pergunta "apago todas as vezes?" e, com o "sim", apaga a série.** Custo: nenhum a mais.
- **B. Oferece "só a próxima" ou "todas".** Custo: depende da lista de datas puladas de `habito-tarefa`; sem ela, não dá para fazer.
- **C. Não apaga série pelo chat; manda abrir o calendário.** Custo: nenhum; o pedido mais comum ("essa semana não tem") fica sem resposta.
- **Recomendação**: A agora; B quando a lista de datas puladas existir.
- **Valor provisório**: A.

**3. Gasto dito no chat: em que categoria entra?**

- **A. Sem categoria.** Custo: nenhum; os relatórios por categoria ficam com um bloco "sem categoria" crescendo. (A confirmar se o lançamento aceita ficar sem categoria.)
- **B. A IA escolhe entre as categorias que o casal já tem; sem certeza, fica sem categoria.** Custo: pequeno; às vezes a categoria vem errada e precisa de correção na tela.
- **C. O robô sempre pergunta a categoria.** Custo: uma pergunta a cada gasto, que cansa.
- **Recomendação**: B.
- **Valor provisório**: B.

### ajustes-de-avisos

Plano: [progress-tracker.md](../../tasks/ajustes-de-avisos/progress-tracker.md)

1. **Durante a "pausa de 2 horas", o aviso de compromisso com hora marcada sai?**
   - (a) Sai, mas em silêncio. Custo: uma regra a mais na fila; a pessoa pode não ver.
   - (b) Não sai; se ainda valer quando a pausa acabar, sai depois. Custo: risco de perder a hora de algo que ela mesma marcou.
   - (c) Sai com som, como no silêncio da noite. Custo: a pausa deixa de ser sossego garantido.
   - Recomendação: (a). **Valor provisório: (a).**
2. **Os três níveis e seus nomes servem?**
   - (a) Completo, Médio e Essencial, como na tabela. Custo: nenhum.
   - (b) Só dois: Completo e Essencial. Custo: quem acha 30 demais cai direto para menos de 10.
   - (c) Um controle de número ("quero até N por dia"). Custo: o app corta por ordem de prioridade e a pessoa não sabe o que deixou de receber.
   - Recomendação: (a). **Valor provisório: (a).**
3. **O que fazer com as escolhas antigas de quem silenciou "lembretes de hábito"?** A caixa antiga só calava o lembrete na hora; a família Hábitos nova tem também sequência em risco, marcos e parciais.
   - (a) Desliga a família inteira. Custo: a pessoa não vê os tipos novos até religar.
   - (b) Desliga só "na hora" e "sequência em risco". Custo: quem tinha pedido silêncio passa a receber marcos e parciais sem ter pedido.
   - (c) Ignora as chaves antigas e começa todo mundo no padrão. Custo: desrespeita uma escolha já feita.
   - Recomendação: (a). **Valor provisório: (a).**

### calendario-enxuto

Plano: [progress-tracker.md](../../tasks/calendario-enxuto/progress-tracker.md)

**1. Quais visões o Calendário mantém?**

- **A. Mês e agenda.** Custo: pequeno (apagar duas visões). No celular o mês já é uma lista; a agenda mostra os próximos 60 dias.
- **B. Só o mês.** Custo: pequeno. Para ver "o que vem", a pessoa rola o mês ou usa a faixa "hoje" e os avisos.
- **C. As quatro, como hoje.** Custo: nenhum agora; a tela continua com quatro telas para manter, e a correção do arrastar precisa ser feita em duas.
- **Recomendação**: A.
- **Valor provisório**: A.

**2. Num compromisso que se repete, o que a edição por toque oferece?**

- **A. "Só este dia" e "este e os próximos"**, para mudar e para apagar. Custo: 3 missões no servidor (2, 3 e 4) e 1 de tela (9).
- **B. Só "apagar este dia"; mudar vale sempre para "este e os próximos".** Custo: 2 missões no servidor. Para mudar um dia só, a pessoa apaga aquele dia e cria um avulso.
- **C. Como hoje: toda mudança vale para a série inteira**, com um aviso escrito. Custo: nenhum; o achado do roadmap fica sem solução e o passado continua sendo reescrito.
- **Recomendação**: A.
- **Valor provisório**: A; se o prazo apertar, cai para B.

**3. Arrastar um compromisso para outro dia continua existindo na tela larga?**

- **A. Sim, corrigido** (passa a mudar só o dia). Custo: 1 missão pequena (a 11).
- **B. Não; mudar o dia é só pela edição simples ou pelo chat.** Custo: pequeno (apagar o arrastar); perde-se um atalho no computador.
- **C. Sim, e em compromisso que se repete pergunta o alcance.** Custo: a opção A mais a pergunta no soltar.
- **Recomendação**: A, sem arrastar compromisso que se repete.
- **Valor provisório**: A.

### catalogo-completo

Plano: [progress-tracker.md](../../tasks/catalogo-completo/progress-tracker.md)

1. **Como o aviso fala do humor, se a conta não guarda gênero?**
   - (a) Criar o campo "como tratar" (ele ou ela) na conta, preenchido em Configurações. Custo: um campo e uma linha de tela; as frases ficam naturais ("Maria está cansada").
   - (b) Frase neutra, sem concordância: "Humor da Maria nesta tarde: 😴 Cansado". Custo: nenhum; soa menos natural.
   - (c) Deixar a IA concordar pelo nome. Custo: nenhum; pode errar, e contraria "o fato vem do banco".
   - Recomendação: (a). **Valor provisório: (b).**
2. **O que do registro de humor aparece no aviso, que pode ser lido na tela bloqueada?**
   - (a) Só a emoção e a intensidade. Custo: nenhum.
   - (b) Emoção e motivo (trabalho, família, namorado...). Custo: nenhum; o motivo "namorado" na tela bloqueada pode constranger.
   - (c) Emoção, motivo e a nota escrita. Custo: nenhum; expõe texto livre.
   - Recomendação: (a). **Valor provisório: (a).**
3. **A pergunta de humor por faixa do dia vira aviso ("Como você está nesta tarde?"), até 3 por dia?** Ela não está na lista do roadmap, mas alimenta o aviso de humor do parceiro.
   - (a) Sim, nas três faixas. Custo: uma missão.
   - (b) Só à noite. Custo: o mesmo; menos avisos em dia parado.
   - (c) Não; fica só o popup ao abrir o app. Custo: nenhum; o dia parado perde até 3 avisos.
   - Recomendação: (a). **Valor provisório: (a).**
4. **Quando os fatos acabam antes do piso, o que o app faz?**
   - (a) Fica abaixo do piso e registra o dia. Custo: nenhum; em casal com pouco cadastrado o piso não é atingido.
   - (b) Desagrupa mais: cada linha do resumo da manhã e da prévia vira um aviso. Custo: uma missão; mais avisos com os mesmos fatos, cada um dito uma vez.
   - (c) Completa com frases da IA sem fato. Custo: baixo; contraria a decisão já tomada.
   - Recomendação: (a), com (b) como passo seguinte se os números reais mostrarem falta. **Valor provisório: (a).**
5. **Onde a pessoa lê o resumo da semana inteiro, já que a tela Resumo sai?**
   - (a) Como mensagem do robô na conversa; o aviso abre a conversa. Custo: pequeno; a conversa já aceita fala iniciada pelo robô (`announce`, de `cerebro-do-robo`).
   - (b) Só no aviso, em texto expandido. Custo: nenhum; cabe pouco.
   - (c) Manter uma página simples de resumo. Custo: contraria "a tela sai".
   - Recomendação: (a). **Valor provisório: (a)**, agora que `announce` existe (antes era (b)).

### emocoes-popup

Plano: [progress-tracker.md](../../tasks/emocoes-popup/progress-tracker.md)

**1. E quando o app é aberto de madrugada (entre meia-noite e 5h)?**

- **A. Pergunta, como "manhã" do dia novo.** Custo: nenhum; à 1h da manhã o app pergunta "como você está nesta manhã?" e gasta a pergunta da manhã.
- **B. Não pergunta de madrugada.** Custo: nenhum a mais; a pergunta da manhã fica para quando a pessoa acordar.
- **C. Pergunta, mas como "noite" do dia anterior.** Custo: médio; muda a regra de dia e faixa do registro e os testes que existem.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. Onde fica guardado que o app já perguntou nesta faixa?**

- **A. No aparelho.** Custo: nenhum no servidor. Quem usa celular e navegador vê a folha uma vez em cada, a menos que já tenha respondido (aí não vê em nenhum).
- **B. No servidor, por pessoa.** Custo: 2 missões a mais (campo novo nas preferências e a rota aceitar). Dispensar no celular vale também para o navegador.
- **C. Em lugar nenhum; a folha aparece em toda abertura até a pessoa responder.** Custo: nenhum; contraria "some com um toque", porque volta na abertura seguinte.
- **Recomendação**: A.
- **Valor provisório**: A.

**3. Sem a tela de Emoções, o que continua dando para ver?**

- **A. Nada além do popup.** Os registros ficam guardados e alimentam os avisos e o resumo da semana. Custo: o menor; some o histórico, o registro do par e a frase de apoio.
- **B. A folha ganha um "meu dia e histórico" simples**, só de leitura, e o registro do par abre com a frase de apoio. O pote sai. Custo: 1 missão (a 7), reaproveitando peças que já existem.
- **C. A tela continua existindo**, fora da lista de módulos, aberta por um link na folha. Custo: nenhum agora; contraria "Emoções deixa de ser tela" e mantém o pote e as abas para cuidar.
- **Recomendação**: B.
- **Valor provisório**: B.

### enxugar-modulos

Plano: [progress-tracker.md](../../tasks/enxugar-modulos/progress-tracker.md)

**1. As simulações salvas do Financeiro: o que fazer com os dados?** O roadmap diz que as simulações saem, sem falar dos dados.

- **A. Exportar junto com Doces e Atualizações e apagar.** Custo: quase nenhum; a rota de exportação e o comando já existem para os outros dois.
- **B. Apagar sem exportar.** Custo: nenhum; contraria a regra de copiar antes de apagar.
- **C. Tirar a tela e deixar os dados no banco, sem uso.** Custo: nenhum agora; fica um registro órfão no banco e o modelo precisa continuar no código ou vira lixo sem dono.
- **Recomendação**: A.
- **Valor provisório**: A.

**2. Em que formato sai o arquivo de cópia?**

- **A. Só a cópia completa** (um arquivo de dados, fiel ao banco, que serve para restaurar). Custo: o menor; difícil de ler por uma pessoa.
- **B. A cópia completa e uma planilha simples por módulo**, para abrir e ler. Custo: 1 missão a mais (a 12).
- **C. Só a planilha.** Custo: igual ao da B; não serve para restaurar com segurança.
- **Recomendação**: B.
- **Valor provisório**: B.

**3. Quando a tela Resumo sai?** Esta tarefa depende só de `chat-inicio`, mas o aviso semanal que substitui a tela é de `catalogo-completo`.

- **A. Só depois que o aviso semanal existir.** Custo: nenhum; a missão 10 espera aquela tarefa, e o resto desta segue.
- **B. Agora, mesmo sem o aviso.** Custo: nenhum; o casal fica sem resumo da semana até o aviso chegar.
- **C. Agora, mas com um link para o resumo dentro de Configurações até o aviso existir.** Custo: pequeno; uma tela a mais para tirar depois.
- **Recomendação**: A.
- **Valor provisório**: A.

### habito-tarefa

Plano: [progress-tracker.md](../../tasks/habito-tarefa/progress-tracker.md)

**1. Quando começa a semana da rotina?** Hoje o hábito conta de domingo a sábado e a tarefa, de segunda a domingo.

- **A. Domingo a sábado.** Custo: nenhum no hábito; a tarefa da rotina "vira" num dia diferente das outras tarefas semanais, e o resumo semanal (segunda a domingo, no plano de `catalogo-completo`) corta a semana no meio.
- **B. Segunda a domingo.** Custo: nenhum a mais, porque a rotina tem a sua própria conta de semana; fazer no domingo ainda salva a semana.
- **C. Sete dias a partir do dia marcado** (quarta a terça). Custo: médio; cada rotina teria a sua semana, e rotina de três dias fica sem regra clara.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. O que o número da sequência conta numa rotina?**

- **A. Semanas cheias seguidas** ("Psicólogo: 12 semanas"). Custo: nenhum; numa rotina de três dias, fazer dois de três fecha a semana incompleta e zera.
- **B. Vezes feitas seguidas** ("Academia: 36 vezes"). Custo: pequeno; número maior e mais animador, mas uma semana pulada no meio fica difícil de explicar.
- **C. Semanas, aceitando uma falta por semana em rotinas de três dias ou mais.** Custo: pequeno; uma regra a mais para explicar.
- **Recomendação**: A.
- **Valor provisório**: A.

**3. Até quando dá para marcar com atraso?** O roadmap supõe "qualquer dia da semana corrente".

- **A. Qualquer dia da semana corrente, até hoje.** Custo: nenhum a mais; é a suposição do roadmap.
- **B. A semana corrente e a anterior.** Custo: pequeno; uma semana já fechada como incompleta pode "voltar a valer" dias depois, e a sequência muda para trás.
- **C. Só hoje e ontem, como hoje.** Custo: nenhum; contraria "fazer em outro dia da mesma semana conta" para quem esquece de marcar.
- **Recomendação**: A.
- **Valor provisório**: A.

**4. E quando o pedido é dos dois ("nós dois vamos na academia seg/qua/sex 7h")?** O roadmap supõe rotina de uma pessoa só nesta versão.

- **A. Cria para quem pediu e o robô diz que o par pede a dele.** Custo: nenhum; o par precisa mandar uma mensagem.
- **B. Cria duas rotinas, uma para cada.** Custo: pequeno; o calendário mostra o mesmo compromisso duas vezes.
- **C. Rotina de casal de verdade** (um compromisso, um hábito Sincronizado, uma tarefa dos dois). Custo: alto, cerca de 6 missões a mais; o roadmap deixou fora do escopo.
- **Recomendação**: A.
- **Valor provisório**: A.

**5. Uma rotina também recebe o "foi?"?** Pergunta nova (17/12/2026): o "foi?" veio para esta tarefa, e a decisão anterior era "a rotina gera um aviso só".

- **A. Sim, mas só se ela não foi marcada até 1 hora depois do horário.** "Fui" marca o hábito. Custo: 1 missão; quem não marca recebe dois avisos por rotina no dia.
- **B. Não; rotina fica só com o aviso de 1 hora antes.** Custo: nenhum; quem esquece de marcar só é lembrado no fechamento do dia.
- **C. Sim, no lugar do aviso de 1 hora antes.** Custo: 1 missão; a rotina perde o lembrete antes do horário.
- **Recomendação**: A, porque é o caso em que a resposta vira "feito" de verdade.
- **Valor provisório**: A.

### medir-avisos

Plano: [progress-tracker.md](../../tasks/medir-avisos/progress-tracker.md)

1. **O motor muda sozinho ou pergunta antes?**
   - (a) Muda sozinho, conta na conversa e deixa desfazer. Custo: às vezes muda algo de que a pessoa gostava; um toque desfaz.
   - (b) Pergunta antes ("Posso parar de mandar o placar?"). Custo: mais uma pergunta por semana, e quem ignora avisos tende a ignorar a pergunta; o motor fica parado.
   - (c) Só sugere, na página "Avisos". Custo: quase ninguém abre a página; na prática nada muda.
   - Recomendação: (a). **Valor provisório: (a).**
2. **O bloco "Como estão meus avisos" entra?**
   - (a) Bloco pequeno na página "Avisos": números da semana, mudanças do motor e interruptor. Custo: duas missões de tela.
   - (b) Só a lista de mudanças e o interruptor, sem números. Custo: uma missão; a pessoa não vê por que o motor agiu além da frase do motivo.
   - (c) Tela própria com gráficos por tipo e por hora. Custo: quatro ou cinco missões e um protótipo.
   - Recomendação: (a). **Valor provisório: (a), com corte previsto para (b).**
3. **Num aviso que só informa (placar, parcial, sugestão de filme), o que conta como "ignorado"?**
   - (a) Não tocou, não abriu o app em 10 minutos e não fez nada ligado a ele. Custo: quem lê na tela bloqueada e segue a vida aparece como "ignorou".
   - (b) Só "não tocou". Custo: o motor fica agressivo e põe em descanso avisos que eram lidos.
   - (c) Esses tipos nunca entram em descanso; só mudam de horário. Custo: o tipo que ninguém quer continua chegando até a pessoa desligá-lo à mão.
   - Recomendação: (a), com o descanso sempre contado na conversa. **Valor provisório: (a).**

### sem-vez-alternada

Plano: [progress-tracker.md](../../tasks/sem-vez-alternada/progress-tracker.md)

**1. Para que tipo vão os hábitos que hoje são de vez alternada?**

- **A. Sincronizado** (no código, `casal`): cada um faz e marca o seu, todo dia. Custo: baixo. A regra fica mais exigente do que era: antes bastava um dos dois marcar no dia; depois, o dia só conta quando os dois marcam. Em compensação, o robô e a faixa "hoje" marcam esse tipo com um toque.
- **B. Individual, de quem está na vez agora.** Custo: baixo. O hábito passa a ser só de uma pessoa; a outra deixa de participar e não consegue mais marcar.
- **C. Colaborativo com uma etapa só**, que qualquer um dos dois marca. Custo: médio. É o que mais se parece com a regra antiga ("basta um fazer no dia"), mas a conversão precisa criar a etapa em cada hábito, os dias antigos podem aparecer como "parcial" no desenho da semana (a confirmar), e o robô e a faixa "hoje" não marcam hábito colaborativo com um toque.
- **Recomendação**: A. É a conversão mais simples e a única que deixa o hábito marcável pelo robô e pela faixa. Se a lista da missão 2 mostrar algum hábito que não combina com "os dois fazem todo dia" (por exemplo, uma tarefa de casa em revezamento), o dono arquiva esse hábito pela tela antes da conversão e recria como tarefa.
- **Valor provisório**: A.

### texto-por-ia

Plano: [progress-tracker.md](../../tasks/texto-por-ia/progress-tracker.md)

1. **Qual o tom de quem ainda não escolheu?**
   - (a) Carinhoso. Custo: nenhum; combina com a personalidade do app.
   - (b) Direto. Custo: nenhum; mais seco, menos risco de soar forçado.
   - (c) Brincalhão. Custo: nenhum; é o tom em que a IA mais erra a mão.
   - Recomendação: (a). **Valor provisório: (a).**
2. **O humor do casal pode ir para a IA de fora?** Sem ele a IA não sabe que a pessoa está cansada.
   - (a) Só o nome da emoção. Custo: um dado sensível sai do servidor a cada lote.
   - (b) Nada de humor. Custo: os textos ficam menos personalizados; o aviso de humor do parceiro sai só com texto fixo.
   - (c) Emoção e motivos. Custo: mais exposição, para pouco ganho de texto.
   - Recomendação: (a) se o fornecedor escolhido não usar os dados para treinar; senão (b). **Valor provisório: (a).**
3. **Quanto do teto mensal de IA os avisos podem usar?** **Respondida em 17/12/2026** pela decisão "sem teto de gasto no primeiro mês": vale a (c), com um limite técnico de 80 chamadas por dia. Não precisa ser perguntada de novo.
   - (a) O que sobrar do robô, com um teto diário de chamadas. Custo: num dia de muita conversa com o robô, os últimos avisos saem com texto fixo.
   - (b) Metade fixa para cada um. Custo: pode sobrar de um lado e faltar do outro.
   - (c) Sem teto para os avisos; decidir vendo o placar. Custo: a conta só aparece no fim do mês.
   - Decisão: (c).

### watchlist-enxuta

Plano: [progress-tracker.md](../../tasks/watchlist-enxuta/progress-tracker.md)

**1. Dá para adicionar um item pela própria tela?**

- **A. Não; só pela conversa.** A tela tem um botão "Adicionar pelo chat", que leva à tela inicial. Custo: nenhum; sem o robô (IA fora do ar), não há como adicionar.
- **B. Um campo de uma linha na tela:** título e tipo, e o servidor completa a capa. Custo: 1 missão (a 7) mais a 3 no servidor. Funciona mesmo sem o robô.
- **C. Manter o formulário atual com a busca de capa.** Custo: nenhum agora; a tela não fica enxuta e continuam dois jeitos completos de fazer a mesma coisa.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. O estado "em andamento" continua aparecendo?**

- **A. Sim, como uma seção "Vendo"**, entre "Para ver" e "Vistos". Custo: nenhum; útil para séries e jogos.
- **B. Não; só "Para ver" e "Vistos".** Quem está em andamento aparece em "Para ver" com uma marca. Custo: pequeno; perde-se o "estamos na metade".
- **C. Só para séries e jogos**; filme vai direto de "para ver" a "visto". Custo: pequeno; uma regra a mais por tipo.
- **Recomendação**: A.
- **Valor provisório**: A.

## Entrega 3

### agenda-google

Plano: [progress-tracker.md](../../tasks/agenda-google/progress-tracker.md)

1. **O Google também avisa, ou só o app avisa?** O roadmap diz que o Google "serve de aviso", mas o app passou a mandar o aviso de 1 hora e de 15 minutos antes.
   - A. Lembretes do Google desligados (recomendado). Custo: nenhum. Sem aviso em dobro; o Google vira o lugar de ver. Se o push do app falhar, não há reserva.
   - B. Um lembrete do Google 30 minutos antes dos compromissos com hora. Custo: quase nenhum. Avisa em dobro com o app em todo compromisso.
   - C. Interruptor "o Google também avisa" em Configurações, desligado de fábrica. Custo: mais uma missão de tela e servidor.
   - Valor provisório: A. Lembrando que, em qualquer opção, o par decide os lembretes dele no próprio Google Agenda.
2. **Quanto dura um compromisso, já que o app não guarda a hora de fim?**
   - A. Sempre 1 hora (recomendado). Custo: nenhum.
   - B. Campo opcional "até" na edição simples, e o robô entende "das 15h às 16h30". Custo: 2 a 3 missões a mais, mexendo no calendário enxuto e no robô.
   - C. Duração por categoria (saúde 1h, trabalho 1h, aniversário o dia todo). Custo: 1 missão; a regra é arbitrária e alguém vai estranhar.
   - Valor provisório: A.
3. **O que vai para o Google dos compromissos que já existem?**
   - A. Tudo, inclusive o passado. Custo: primeiro envio mais longo; a agenda nasce cheia de coisa velha.
   - B. Só o que ainda vai acontecer, mais todas as séries que continuam valendo, como aniversários (recomendado). Custo: nenhum a mais.
   - C. Nada do que já existe; só o que for marcado depois de conectar. Custo: nenhum; os aniversários antigos ficam de fora, o que confunde.
   - Valor provisório: B.
4. **Quem "entra" no Google?** A decisão registrada é uma pessoa conectar a própria conta. Existe um caminho mais simples de manter, usado no app-familia.
   - A. Uma pessoa entra com a conta Google dela (decisão atual, recomendado manter). Custo: as missões 8, 9, 18 e parte da 16; a autorização pode ser retirada e pedir para reconectar; a agenda é daquela pessoa.
   - B. "Agenda do robô": o app usa uma conta de serviço, como a que já envia o push do Android (`calendario-web/backend/src/services/fcmService.js:14-18`). Ninguém entra, nada vence; um de vocês cria a agenda "Casal" à mão no Google, compartilha com o par e com o e-mail do robô, e cola o endereço dela no app. Custo: cerca de 3 missões a menos; uns 10 minutos de configuração manual.
   - C. Cada um conecta a própria conta e o app escreve nas duas agendas. Custo: mais que o dobro (dois envios, duas autorizações que vencem, dobro de falhas).
   - Valor provisório: A. A opção B é o corte previsto se a pesquisa da missão 1 mostrar que a A não se sustenta.

5. **O compromisso que é só de uma pessoa vai para a agenda "Casal" do Google?** Pergunta nova (17/12/2026), depois que o convite deu lugar a "de quem é".
   - A. Vai, com o nome da pessoa na frente do título ("Victor: Festa da mãe") (recomendado). Custo: nenhum; os dois veem tudo num lugar só, como no calendário do app.
   - B. Não vai; a agenda "Casal" fica só com o que é dos dois. Custo: nenhum; quem olha só o Google não vê os compromissos pessoais do par.
   - C. Vai para uma segunda agenda, uma por pessoa. Custo: 2 a 3 missões; três agendas para criar, compartilhar e manter.
   - Valor provisório: A.

### resumo-no-grupo

Plano: [progress-tracker.md](../../tasks/resumo-no-grupo/progress-tracker.md)

1. **O que conta como "assunto do casal" e vai ao grupo?**
   - A. Só o resumo da manhã e o resumo da semana. Custo: o menor; no máximo uma mensagem por dia e uma por semana; a conta que vence hoje aparece só de manhã.
   - B. Resumo da manhã, resumo da semana e uma cobrança às 18h se uma conta do casal que vence hoje continua aberta (recomendado). Custo: 1 missão a mais; até duas mensagens num dia comum.
   - C. Também o fechamento do dia e os marcos (sequência dos hábitos de casal, meta batida). Custo: 2 a 3 missões; quatro ou mais mensagens automáticas em alguns dias, encostando no teto.
   - Valor provisório: B.
2. **Quem não é o dono do número recebe o resumo duas vezes?**
   - A. Sim: o push com o dia dela e o grupo com o dia do casal (recomendado). Custo: nenhum; os dois recebem o mesmo tratamento e nada depende do WhatsApp.
   - B. Não: ela recebe só o do grupo. Custo: 1 a 2 missões; se o WhatsApp estiver fora ou o grupo silenciado, ela fica sem resumo, e as coisas pessoais dela precisariam de outro aviso.
   - C. O grupo só recebe resumo em dia com assunto dos dois (compromisso marcado para os dois ou conta); nos outros dias só o push. Custo: 1 missão; menos mensagens no grupo. Desde a Entrega 1 todo compromisso é dos dois, salvo o marcado como de uma pessoa só; como quase todo dia terá um, esta opção fica parecida com a A.
   - Valor provisório: A.
3. **As tarefas e os hábitos de cada um aparecem no resumo do grupo?**
   - A. Não aparecem (recomendado): o grupo fica com agenda e contas. Custo: nenhum.
   - B. Aparecem só como contagem ("Victor: 5 tarefas · Maria: 3"). Custo: quase nenhum; expõe um ao outro um número que hoje já é visível no app.
   - C. Aparecem por nome. Custo: nenhum de código; o resumo fica longo e traz o que o roadmap chamou de pessoal.
   - Valor provisório: A.

### robo-no-grupo

Plano: [progress-tracker.md](../../tasks/robo-no-grupo/progress-tracker.md)

1. **Áudio entra?** Ninguém pediu; no WhatsApp é comum.
   - A. Não: áudio é ignorado em silêncio (recomendado para esta entrega). Custo: nenhum. Quem manda áudio não vê o ✅ e entende que não entrou.
   - B. Sim: o áudio é transcrito por IA e o texto entra no motor. Custo: 3 a 4 missões, um gasto de IA por áudio, baixar o arquivo pela Evolution na máquina de um núcleo, e erros de transcrição em nomes e números.
   - C. Não, mas o robô reage com ❓ no áudio, para deixar claro que não ouviu. Custo: 1 missão pequena; uma reação automática a mais no número pessoal para cada áudio do grupo.
   - Valor provisório: A.
2. **Qual é o prefixo visível do robô?** Aparece em toda linha dele, para vocês dois e para sempre.
   - A. Só o emoji 🤖 (recomendado). Custo: nenhum; curto e fácil de reconhecer.
   - B. Um nome, como "Robô:" em negrito. Custo: nenhum; ocupa mais da linha curta.
   - C. Um nome escolhido por vocês, trocável em Configurações. Custo: 1 missão de tela; trocar o nome não pode quebrar a trava de reconhecer a própria fala.
   - Valor provisório: A. Em mensagem de várias linhas, o prefixo vai uma vez, na primeira.
3. **O par pode responder à pergunta que o robô fez ao outro?**
   - A. Sim, quando responde citando a pergunta do robô (recomendado). Custo: 1 missão e uma entrada a mais em `receive`.
   - B. Não: só quem escreveu a mensagem original responde. Custo: nenhum; no grupo vai parecer que o robô ignorou a resposta do par.
   - C. Sim, qualquer "sim" de qualquer um dos dois vale para a pergunta mais recente do grupo. Custo: nenhum de código; um "sim" de outra conversa pode confirmar coisa errada.
   - Valor provisório: A.
4. **Quando alguém edita uma mensagem que o robô já tratou, o que ele faz?**
   - A. Desfaz e refaz com o texto novo, se ninguém mexeu no item; senão marca "confira" (recomendado). Custo: 1 missão.
   - B. Não mexe; marca o item "confira" e avisa o autor. Custo: quase nenhum; corrigir um erro de digitação no grupo não corrige o item.
   - C. Ignora edições. Custo: nenhum; o item fica com o texto antigo sem ninguém saber.
   - Valor provisório: A, com B como corte se a Evolution não entregar o texto editado.

5. **No grupo, o que o robô faz com a mensagem que não entendeu ou que deu erro?** Pergunta nova (17/12/2026). No app a decisão foi: só um X, sem texto.
   - A. Não entendeu: nenhuma reação. Deu erro em algo que ele ia tratar: reação ❌ (recomendado). Custo: nenhum; a conversa normal do casal no grupo não ganha marcas.
   - B. Reação ❌ nos dois casos, como no app. Custo: nenhum; toda conversa que não é para o robô ganharia um ❌.
   - C. Nenhuma reação nos dois casos. Custo: nenhum; quando dá erro, ninguém fica sabendo que o pedido não entrou.
   - Valor provisório: A.

### whatsapp-na-vps

Plano: [progress-tracker.md](../../tasks/whatsapp-na-vps/progress-tracker.md)

1. **Como o grupo do casal é cadastrado?**
   - A. Código no grupo (recomendado): o app mostra um código para cada um, cada um manda o seu no grupo, e o robô aprende o grupo e quem é quem. Custo: 1 missão; durante os 10 minutos do cadastro o robô confere o texto das mensagens que chegam só para achar o código, sem guardar nada.
   - B. Escolher numa lista: o app mostra os grupos do número e o usuário toca no certo. Custo: 1 missão; listar todos os grupos de um número pessoal é uma consulta pesada para um núcleo só, e não resolve quem é o par (ele teria de ser identificado pelo número).
   - C. Colar o identificador do grupo à mão. Custo: quase nenhum de código; exige achar um identificador técnico, o que não é tarefa para quem não programa.
   - Valor provisório: A.
2. **O aviso "robô sem sinal" faz som?** Pela regra do roadmap, avisos de uso do sistema chegam em silêncio; mas sem sinal o que se escreve no grupo se perde.
   - A. Em silêncio, grupo `sistema`, mais a faixa na tela inicial (recomendado). Custo: nenhum; quem não abrir o app pode demorar a notar.
   - B. Com som, grupo `atencao`, uma vez por queda. Custo: nenhum de código; um toque a mais em dia de internet ruim.
   - C. Só a faixa na tela inicial, sem aviso. Custo: menos uma missão; a queda só é vista ao abrir o app.
   - Valor provisório: A. Cada pessoa pode mudar depois em Configurações (`ajustes-de-avisos`).
3. **Se um núcleo não bastar com a Evolution ligada, o que se faz?**
   - A. Subir a VPS para o plano de 2 núcleos (recomendado). Custo: mensalidade maior; nenhuma mudança de código.
   - B. Pôr a Evolution numa segunda VPS pequena. Custo: duas máquinas para cuidar e um endereço protegido entre elas.
   - C. Manter um núcleo e aceitar avisos com alguns minutos de atraso nos picos. Custo: zero em dinheiro; fere a precisão de minuto que as notificações pedem.
   - Valor provisório: A, só se a medição de 48 horas mostrar atraso no relógio.

## Entrega 4

### consultas-do-robo

Plano: [progress-tracker.md](../../tasks/consultas-do-robo/progress-tracker.md)

1. **No app, o que o robô escreve quando não entende uma mensagem?** Em 17/12/2026 a resposta foi "só o X, sem texto" (cerebro-do-robo, 2).
   - A. Continua só o X. Custo: nenhum; quem pergunta algo que o robô não sabe fica sem saber o que pode pedir.
   - B. X com frase de ajuda só quando a mensagem parece pedido ou pergunta; conversa solta continua só com o X (recomendado). Custo: parte da Missão 1; às vezes uma conversa com "?" ganha a ajuda sem precisar.
   - C. Ajuda em todo "não entendi". Custo: o mesmo; aparece também em "kkk" e cansa.
   - **Resposta (21/12/2026): B.** X com frase de ajuda só quando parece pedido ou pergunta; conversa solta continua só o X; no grupo nada muda.
2. **No grupo, o robô responde qualquer pergunta sobre o app ou só quando é chamado?**
   - A. Toda pergunta clara sobre os dados do app; pergunta de um para o outro continua ignorada (recomendado). Custo: nenhum; às vezes responde algo que era para o par.
   - B. Só quando chamado (nome do robô, "robô" ou 🤖). Custo: meia missão; quem esquece de chamar fica sem resposta.
   - C. Consulta só no app. Custo: tira a Missão 9; o grupo perde o recurso.
   - **Resposta (21/12/2026): A.** Responde toda pergunta clara sobre os dados do app; pergunta de um para o outro continua ignorada.
3. **"Quanto gastamos este mês?": o que entra na conta?**
   - A. Só o que foi pago. Custo: nenhum; o número fica menor que o da tela do Financeiro.
   - B. Tudo o que está lançado como despesa no mês, como a tela. Custo: nenhum; não diz quanto já saiu de fato.
   - C. Os dois numa linha ("R$ 2.300 pagos de R$ 3.100 lançados") e as 3 categorias maiores (recomendado). Custo: um pouco mais de frase e teste na Missão 12.
   - **Resposta (21/12/2026): C.** "R$ X pagos de R$ Y lançados" e as 3 maiores categorias.
