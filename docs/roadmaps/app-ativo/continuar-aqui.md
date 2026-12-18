# Continuar aqui — AppCasal ativo

Nota de passagem para retomar o trabalho em outro computador. Escrita em 17/12/2026.

## Em que ponto está

- **Fase: só planejamento.** Nenhum código do app foi alterado. Nada foi executado nem testado
  em aparelho.
- As 25 tarefas têm plano escrito em `docs/tasks/<tarefa>/progress-tracker.md`.
- As perguntas da **Entrega 1** foram respondidas pelo usuário. As respostas estão na tabela
  do topo de [perguntas-em-aberto.md](perguntas-em-aberto.md), e os dez planos da Entrega 1, o
  roadmap e `costuras.md` já foram atualizados com elas.
- Dessa atualização saíram 5 perguntas novas, na subseção "Perguntas novas depois das
  respostas" do mesmo arquivo. Os planos seguem pelo valor provisório.
- Os planos das Entregas 2 e 3 também já foram ajustados às respostas da Entrega 1 (ver o fim
  deste arquivo). As perguntas dessas entregas (49: três novas entraram e uma foi respondida
  pela decisão "sem teto de gasto") ainda valem pelo valor provisório.
- A VPS já existe (Hostinger KVM 1, Ubuntu 24.04 LTS) e a API da Hostinger respondeu num
  teste de leitura. SSH e certificado https ainda **não** foram testados.


## Ordem de leitura

1. [roadmap.md](roadmap.md) — plano geral, decisões e índice das 25 tarefas.
2. [costuras.md](costuras.md) — nomes que mais de uma tarefa usa.
3. [perguntas-em-aberto.md](perguntas-em-aberto.md) — respostas da Entrega 1 e perguntas que faltam.
4. [visual.md](visual.md) — quais skills de aparência entram em cada tarefa, e em que ordem.
5. O plano da tarefa em que for trabalhar.

## Próximos passos, em ordem

1. ~~Terminar a atualização dos dez planos da Entrega 1 com as respostas.~~ Feito em 17/12/2026.
2. ~~Corrigir o plano `catalogo-completo`, que tinha cinco referências defasadas.~~ Feito em 17/12/2026.
3. ~~Ajustar os planos das Entregas 2 e 3 afetados pelas respostas.~~ Feito em 17/12/2026; o
   que mudou em cada um está na seção "O que mudou nos planos das Entregas 2 e 3", no fim
   deste arquivo.
4. ~~Fazer ao usuário as perguntas das Entregas 2 e 3 e as novas da Entrega 1.~~ Feito em
   17/12/2026. As respostas estão em "Respostas da segunda rodada", em
   [perguntas-em-aberto.md](perguntas-em-aberto.md), e num bloco no começo da seção "Perguntas
   em aberto" de cada plano afetado.
4b. ~~Refazer as missões dos planos onde a resposta não foi a que o plano supunha.~~ Feito em
   17/12/2026: o roadmap ficou com 452 missões. **O que sobrou deste passo:** os seis planos mais
   mexidos (`agenda-google`, `whatsapp-na-vps`, `emocoes-popup`, `resumo-no-grupo`,
   `robo-no-grupo` e `enxugar-modulos`) já foram relidos nas seções principais; os outros
   afetados tiveram só as missões, os casos de teste e os trechos achados por busca
   corrigidos. Falta testar a enquete no grupo real; a pesquisa em papel está em
   `docs/tasks/resumo-no-grupo/pesquisa.md`. Os casos de teste
   novos já estão escritos, e `chat-inicio` ganhou a Missão 16b (tocar na pergunta do robô). Texto antigo do passo:
   refazer os planos onde a resposta não foi a que o plano supunha. Cada
   bloco de respostas termina com "Falta no plano". Os maiores: `agenda-google` (duas contas
   Google), `robo-no-grupo` (áudio transcrito e nome do robô), `resumo-no-grupo` (tarefas em
   enquete, que depende de pesquisa na Evolution), `emocoes-popup` e `enxugar-modulos` (a
   tela de Emoções continua, escondida), `whatsapp-na-vps` (grupo escolhido numa lista),
   `habito-tarefa` (duas rotinas), `avisos-essenciais` (tarefa sem bloco avisa; contagem de
   10, 5, 3 e 1 dia), `cerebro-do-robo` (o par responde a pergunta). Depois, recontar as
   missões no roadmap e atualizar `costuras.md`.
5. O usuário valida os planos da Entrega 1. Só então começa a execução, por `sessao-login`,
   que não depende de nada.

## Pendências com o usuário

- ~~Decidir a enquete de tarefas.~~ Respondido em 18/12/2026: guarda por 24 horas, enquete nova
  a cada dia. Aplicado em `whatsapp-na-vps` e `resumo-no-grupo`.
- ~~Marca dos celulares e instalação.~~ Respondido em 18/12/2026: um Xiaomi e um Samsung; o
  assistente gera o APK e o usuário manda por WhatsApp ou e-mail. Aplicado em `botoes-no-aviso`.
- **Validar os planos da Entrega 1** (passo 5 acima): é o que falta para a execução começar.
- Revisar a lista de frases de teste (cerca de 10 frases do jeito do casal).
- ~~Liberar o IP da VPS no MongoDB Atlas.~~ Não precisa: conferido em 17/12/2026, o Atlas já aceita qualquer endereço (`0.0.0.0/0`).

## O que não veio pelo git e precisa ser refeito no outro computador

- **`.env.vps`** (raiz do repositório, ignorado pelo git): criar de novo com
  `HOSTINGER_API_TOKEN`, `VPS_IP`, `VPS_HOSTNAME` e `VPS_SSH_PORT=22`. O token é gerado no
  painel da Hostinger; IP e nome saem da própria API.
- **`calendario-web/backend/.env`**: também ignorado; copiar do computador original.
- **Cuidado com o nome**: o arquivo precisa começar com ponto (`.env...`). Um arquivo chamado
  `env` ou `env.vps`, sem o ponto, não é ignorado pelo git e pode ir parar num commit.
- **Chave SSH da VPS**: ainda não foi criada. Será gerada no computador que for fazer a instalação.
- **Memória do assistente**: uma cópia veio pelo git, em
  [memoria-assistente/](memoria-assistente/). Para o assistente usá-la no outro computador,
  copie os arquivos dessa pasta para a pasta de memória do projeto, que fica em
  `<pasta do usuário>/.claude/projects/<caminho do repositório com hífens>/memory/`
  (ou peça ao assistente: "restaure a memória da pasta memoria-assistente"). Os caminhos
  citados dentro dela (SkillTree, Hermes) são do computador original.

## Regras de trabalho combinadas

- Responder em português, em linguagem simples.
- Planejamento primeiro; código só quando o usuário mandar começar.
- Um subagente por vez.
- Perguntas ao usuário pela ferramenta de perguntas: 3 opções, custo e 1 recomendação. **Não
  enquadrar a escolha por entrega**: o usuário decide como o produto final se comporta; em que
  entrega cada peça entra é decisão do assistente.
- Foco em qualidade e uso; segurança só a mínima.
- **Nunca rodar o backend sem sobrescrever `MONGO_URI`**: o `.env` aponta para o banco de produção.
- A porta 3000 é disputada pelo programa Hermes do usuário; usar outra porta nos testes. Não mexer no Hermes.
- Commits sem linha de coautoria nem atribuição ao assistente. Commit e push só quando o usuário pedir.
- O `gh` tem duas contas; este repositório exige o token da conta `VictorSilva-Desenvolvedor`.
- As skills usadas estão em `.claude/skills/` (vieram do repositório SkillTree do usuário).
  "Grillme" é o modo Grill da skill `brainstorming`.
- O app de referência `felipebrazds/app-familia` é só consulta; não é modificado.

## Estado da atualização

**Concluída em 17/12/2026**, no segundo computador.

| Plano da Entrega 1 | Estado |
|---|---|
| `sessao-login` | Conferido contra a tabela de respostas; nada a corrigir |
| `servidor-na-vps` | Conferido; nada a corrigir |
| `entrega-de-avisos` | Conferido; nada a corrigir |
| `fila-de-avisos` | Conferido; nada a corrigir |
| `botoes-no-aviso` | Conferido; nada a corrigir |
| `avisos-essenciais` | Relido inteiro: estava completo e coerente. Só mudou onde o convite é tirado (era `acoes-do-robo`, ficou `chat-inicio`) |
| `frases-de-teste` | Atualizado: frase 36 ("só pra mim"), revisão do usuário antes da Missão 3, sem teto de gasto |
| `acoes-do-robo` | Atualizado: campo `onlyFor`, desfazer de 3 dias com confirmação depois, fim do aviso de tarefa concluída uma a uma (16 → 18 missões) |
| `cerebro-do-robo` | Atualizado: pergunta vale 1 hora, X no lugar do texto, qualquer um desfaz, contador de uso da IA (19 → 20 missões) |
| `chat-inicio` | Atualizado: X na conversa, confirmação do desfazer antigo, "de quem é" no lugar do convite, retirada do convite, aba "Uso da IA" (19 → 22 missões) |

`roadmap.md` e `costuras.md` receberam as decisões, e as perguntas novas estão em
`perguntas-em-aberto.md`.

Foi conferência de leitura: os planos foram comparados com a tabela de respostas e entre si.
Nenhum código foi escrito nem executado.

## O que mudou nos planos das Entregas 2 e 3

Todos estes planos já foram alterados em 17/12/2026. O total do roadmap passou a 442 missões
(`habito-tarefa` foi de 27 para 32; os outros mantiveram a contagem).

| Plano | O que mudou |
|---|---|
| `catalogo-completo` | As cinco referências defasadas. O "foi?" não é mais dele nem da Entrega 1: vem de `habito-tarefa`. Manter `E.bloco-fechado` e não recriar o aviso de tarefa concluída uma a uma. Fechamento às 21h45; silêncio até 4h30. Compromisso dos dois nos resumos. Pergunta do robô vale 1 hora (o aviso de 30 minutos antes continua cabendo) |
| `habito-tarefa` | Passa a criar o aviso "foi?" completo (`A.foi`, botão `no`, "não fui" pergunta se remarca). Recebe o desfazer de marcação de hábito depois que o dia virou (3 dias, com o recálculo da sequência). O compromisso da rotina nasce só do dono (`onlyFor`), já que a rotina é de uma pessoa |
| `acoes-restantes` | Sem convites na "foto de antes" ao apagar compromisso. Desfazer de 3 dias com confirmação. Corrigir compromisso aceita mudar "de quem é". As frases "ainda não faço isso" deixam de existir para os tipos que ele liga |
| `calendario-enxuto` | A edição simples ganha "de quem é"; nada de convite. `PATCH /api/events/:id` aceita `onlyFor` |
| `enxugar-modulos` | Convites já saiu em `chat-inicio`: a Missão 4 virou conferência e limpeza do que sobrou; o endereço `/app/configuracoes/convites` não existe |
| `ajustes-de-avisos` | Silêncio padrão 22h–4h30. A chave "avisar sobre convites" não existe mais. `E.bloco-fechado` e `A.na-hora` entram nas famílias. A página divide Configurações com a aba "Uso da IA" |
| `medir-avisos` | Conversar com a hora de costume do hábito (os dois movem horário). Um "feito" pode chegar minutos depois do toque (nova tentativa sem internet). O tempo de guarda dos avisos limita o "listar mais" do sino |
| `texto-por-ia` | Sem teto de gasto: a pergunta 3 do plano muda. Somar as chamadas no contador `AiUsage` |
| `sem-vez-alternada` | Conferido: as referências a `acoes-do-robo` são por caso de teste (UC), que não mudou de número |
| `emocoes-popup`, `watchlist-enxuta` | Conferidos; `emocoes-popup` não cita convite nem silêncio e ficou como estava |
| `agenda-google` | Sem convite. O compromisso "só de fulano" vai para a agenda "Casal" com o nome na frente, por valor provisório (pergunta 5, nova) |
| `resumo-no-grupo` | "Compromisso dos dois" agora existe: a opção C da pergunta 2 deixou de ser inviável. O que é `onlyFor` fica fora do grupo |
| `robo-no-grupo` | No grupo, mensagem não entendida fica sem reação e erro ganha ❌, por valor provisório (pergunta 5, nova). Desfazer por qualquer um dos dois. Quem responde a pergunta do robô continua em aberto |
| `whatsapp-na-vps` | Endereço `srv2286044.hstgr.cloud`; silêncio até 4h30 para os avisos de sinal |