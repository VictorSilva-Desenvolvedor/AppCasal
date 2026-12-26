# Tarefa: O robô corrige, apaga, pausa e ajusta (ações completas)

**Status**: Pronta no código (falta deploy e conferência na conta Teste) · **Tipo**: Backend (com um toque no frontend) · **Criada**: 2026-12-26 · **Roadmap**: app-ativo · **Entrega**: 4 (pedidos do uso real) · **Depende de**: acoes-restantes, consultas-do-robo

## Problema

O robô já cria, marca e consulta, mas não mexe no que já existe. O Victor pediu, com todas as letras: "editar ou apagar tarefa; arquivar, editar ou apagar hábito; corrigir gasto; marcar filme como visto; mexer em veículo (km, manutenção); mudar configurações. esses tem que ter". A ideia é "faça tal coisa" e o robô faz, sem abrir a tela.

## Resultado

Cada pedido passa pelo motor inteiro: a IA entende, `validate` confere, a ação roda, o robô responde e o "Desfazer" volta tudo.

| Pedido | Tipo | Campos | Exemplo |
|---|---|---|---|
| Corrigir tarefa | `updateTask` | `itemId`, `title`, `taskKind`, `period`, `owner` | "muda a tarefa pegar marmita pra tarde" |
| Apagar tarefa | `deleteTask` | `itemId` | "apaga a tarefa ir dormir" |
| Corrigir hábito | `updateHabit` | `itemId`, `title`, `daysOfWeek`, `quantity` | "a meta da água agora é 10 copos" |
| Arquivar hábito | `archiveHabit` | `itemId` | "não quero mais o hábito da água, pode arquivar" |
| Apagar hábito | `deleteHabit` | `itemId` | "apaga meu hábito de academia" |
| Pausar hábito ou tarefa | `pauseItem` | `itemId`, `date` (início), `until` (fim) | "sem academia essa semana", "tira o levar blusa de frio da lista até domingo" |
| Corrigir gasto | `updateFinanceEntry` | `itemId` (G ou B), `description`, `amount`, `date`, `financeCategory`, `paidBy` | "corrige o último gasto pra 45 reais", "o mercado de ontem foi 80" |
| Marcar visto | `markWatched` | `itemId` (W) | "já assistimos interestelar" |
| Km do veículo | `updateOdometer` | `itemId` (V), `odometer` | "a moto tá com 32.400 km" |
| Manutenção | `registerMaintenance` | `itemId` (V), `title`, `amount`, `odometer`, `date` | "troquei o óleo da moto hoje, 180 reais, com 32 mil km" |
| Avisos | `updateNoticeSettings` | `noticeFamily` + `enabled`, `noticeLevel`, `tone`, `quietEnabled`, `quietStart`, `quietEnd` | "para de me mandar aviso de tarefas", "quero menos avisos" |
| Aparência | `updateAppearance` | `themeMode` (claro/escuro), `colorTheme` | "deixa o app no modo escuro" |

O contexto da IA ganhou: veículos com km (`V`), os últimos gastos (`G1` = o mais novo, sem valores, só os de 45 dias para cá, até 10), a watchlist com IDs (`W`, só o que falta ver) e "pausado até" nos hábitos e tarefas pausados.

## Decisões do dono (26/12/2026)

1. **Configurações: só avisos e aparência.** Google Agenda, Drive e WhatsApp ficam fora do robô; o pedido vira recusa com texto.
2. **Apagar: na hora, com Desfazer.** Com confiança alta o robô apaga direto; o Desfazer devolve a tarefa inteira, ou o hábito com as marcações.
3. **Pausa: "sem academia essa semana"** tira o item por um tempo e ele volta sozinho. Sem fim dito, vale até o domingo da semana.

## Notas da execução

### Pausa

- `Habit` e `TaskItem` ganharam `pauses: [{ from, to, createdBy }]`, dias `AAAA-MM-DD`, os dois inclusive (`models/pauseSchema.js`). As contas moram em `utils/pause.js`.
- Num dia pausado o item some de Meu dia, das listas de tarefas, dos avisos (todos os tipos, inclusive as listas da manhã e a parada única), dos resumos, da nota do dia e do resumo no grupo.
- Hábito pausado não conta na sequência: `isDayExpected` devolve falso no dia pausado; a semana de um hábito semanal com dia pausado não quebra a sequência.
- Começo no passado vira hoje; fim antes do começo é recusado; no máximo 92 dias.
- Rotina (ou hábito e tarefa que vêm de uma rotina): a pausa usa o "pular semana" que já existe (`skipRoutineWeek`), uma vez por semana do período.
- Desfazer tira a pausa e recalcula a sequência se a pausa já tinha passado por dias avaliados.
- Na tela de Hábitos: o cartão mostra "pausado até DD/MM" e o histórico marca o dia como "Pausado" (não conta como falta).

### Aparência

O tema e a cor já moravam no servidor (`Settings.theme` e `Settings.colorTheme`) e a tela já os carregava no login. Não precisou migrar nada. A ação grava em `Settings` de quem pediu; no chat do app a tela recarrega as configurações logo depois da resposta e depois do Desfazer (`ThemeContext.reloadSettings`). Pedido feito pelo WhatsApp vale na próxima vez que o app abrir.

### Decisões tomadas na execução

- Avisos: liga e desliga por família (compromissos, hábitos, tarefas, dinheiro, casal, lazer, robô, resumos), não por tipo de aviso. Também nível, jeito de falar e o silêncio da noite (ligado, começo e fim). "Horário da noite" foi lido como o silêncio da noite.
- Corrigir tarefa segue a regra do app (dono da lista, ou quem criou enquanto não está feita); corrigir hábito, só quem criou. Item de rotina se corrige pela rotina.
- Apagar com confiança média pergunta antes ("Apago a tarefa X?").
- Manutenção acha a pendente parecida (pelo nome ou pelo tipo: óleo, revisão, pneus, freios) e conclui; se repete, cria a próxima. Sem pendente parecida, grava uma feita. Não lança gasto no Financeiro.
- Os últimos gastos vão sem valor para a IA, como as contas já iam.
- `pauses` fica fora dos campos vigiados do Desfazer, para não quebrar registros antigos.

### Fora do escopo

- Data de tarefa: `TaskItem` não tem data; dá para mudar nome, período, tipo e dono.
- Liga e desliga por tipo de aviso (só por família).
- Custo da manutenção no Financeiro.
- Google, Drive e WhatsApp (decisão do dono).

## Testes e placar

- Backend: `tests/integration/services/pause.test.js` (13), `tests/integration/services/bot/completas.test.js` (30, pelo `receive` e pelo Desfazer), `tests/unit/services/bot/completas.test.js` (formato, conferência dos IDs e validação). As frases 71 a 85 passam pelo motor inteiro em `phrases.test.js`.
- Frontend: hábito pausado (`habitUtils.test.js`) e a recarga da aparência (`inicioUtils.test.js`).
- Placar com o Gemini (`gemini-3.5-flash-lite`), só as frases novas, 3 rodadas: 44 de 45 certas, sem erro grave. A que errou foi a 77 ("a meta da água agora é 10 copos") numa rodada: a IA recusou dizendo que não sabia. Depois de uma linha a mais nas instruções, a 77 e a 79 (renomeada para Interestelar, para não bater com a frase 20, que anota Duna) passaram numa rodada de conferência. Total: 47 chamadas.
