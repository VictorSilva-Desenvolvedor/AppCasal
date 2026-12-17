# Continuar aqui — AppCasal ativo

Nota de passagem para retomar o trabalho em outro computador. Escrita em 17/12/2026.

## Em que ponto está

- **Fase: só planejamento.** Nenhum código do app foi alterado. Nada foi executado nem testado
  em aparelho.
- As 25 tarefas têm plano escrito em `docs/tasks/<tarefa>/progress-tracker.md`.
- As perguntas da **Entrega 1** foram respondidas pelo usuário. As respostas estão na tabela
  do topo de [perguntas-em-aberto.md](perguntas-em-aberto.md).
- As perguntas das Entregas 2 e 3 (47) ainda valem pelo valor provisório.
- A VPS já existe (Hostinger KVM 1, Ubuntu 24.04 LTS) e a API da Hostinger respondeu num
  teste de leitura. SSH e certificado https ainda **não** foram testados.

## Atenção ao estado dos planos da Entrega 1

No momento do primeiro commit, a atualização dos dez planos da Entrega 1 com as respostas
estava **em andamento**. Veja a seção "Estado da atualização" no fim deste arquivo: ela diz se
a atualização terminou. Se disser "em andamento", confira cada plano contra a tabela de
respostas antes de confiar nele.

## Ordem de leitura

1. [roadmap.md](roadmap.md) — plano geral, decisões e índice das 25 tarefas.
2. [costuras.md](costuras.md) — nomes que mais de uma tarefa usa.
3. [perguntas-em-aberto.md](perguntas-em-aberto.md) — respostas da Entrega 1 e perguntas que faltam.
4. O plano da tarefa em que for trabalhar.

## Próximos passos, em ordem

1. Terminar (ou conferir) a atualização dos dez planos da Entrega 1 com as respostas.
2. Corrigir o plano `catalogo-completo`, que tem cinco referências defasadas.
3. Ajustar os planos das Entregas 2 e 3 afetados pelas respostas. Os principais:
   - compromisso sempre dos dois, sem convite (afeta `agenda-google` e `calendario-enxuto`);
   - aviso "foi?" passou para a Entrega 2, completo, junto com a rotina (`catalogo-completo`, `habito-tarefa`);
   - aba de uso da IA em Configurações (`medir-avisos` ou `ajustes-de-avisos`).
4. Fazer ao usuário as perguntas das Entregas 2 e 3, pela ferramenta de perguntas, um bloco
   de até quatro por vez, com a explicação dentro da própria pergunta.
5. O usuário valida os planos da Entrega 1. Só então começa a execução, por `sessao-login`,
   que não depende de nada.

## Pendências com o usuário

- Confirmar três suposições do roadmap: rotina com um dono só na primeira versão; contagem
  regressiva em 5, 3 e 1 dia; marcação atrasada só dentro da semana atual.
- Decidir quem pode responder uma pergunta do robô (dois planos discordam).
- Informar marca e versão do Android dos dois celulares e como o app atual foi instalado.
- Revisar a lista de frases de teste (cerca de 10 frases do jeito do casal).
- Liberar o IP da VPS no MongoDB Atlas, quando a tarefa `servidor-na-vps` começar.

## O que não veio pelo git e precisa ser refeito no outro computador

- **`.env.vps`** (raiz do repositório, ignorado pelo git): criar de novo com
  `HOSTINGER_API_TOKEN`, `VPS_IP`, `VPS_HOSTNAME` e `VPS_SSH_PORT=22`. O token é gerado no
  painel da Hostinger; IP e nome saem da própria API.
- **`calendario-web/backend/.env`**: também ignorado; copiar do computador original.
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
- Perguntas ao usuário pela ferramenta de perguntas: 3 opções, custo e 1 recomendação.
- Foco em qualidade e uso; segurança só a mínima.
- **Nunca rodar o backend sem sobrescrever `MONGO_URI`**: o `.env` aponta para o banco de produção.
- A porta 3000 é disputada pelo programa Hermes do usuário; usar outra porta nos testes. Não mexer no Hermes.
- Commits sem linha de coautoria nem atribuição ao assistente. Commit e push só quando o usuário pedir.
- O `gh` tem duas contas; este repositório exige o token da conta `VictorSilva-Desenvolvedor`.
- As skills usadas estão em `.claude/skills/` (vieram do repositório SkillTree do usuário).
  "Grillme" é o modo Grill da skill `brainstorming`.
- O app de referência `felipebrazds/app-familia` é só consulta; não é modificado.

## Estado da atualização

**Interrompida de propósito em 17/12/2026, às 17h34**, a pedido do usuário, para o trabalho
seguir em outro computador. O agente que aplicava as respostas foi parado no meio.

| Plano da Entrega 1 | Estado |
|---|---|
| `sessao-login` | Mexido pelo agente; a conferir contra a tabela de respostas |
| `servidor-na-vps` | Mexido pelo agente; a conferir |
| `entrega-de-avisos` | Mexido pelo agente; a conferir |
| `fila-de-avisos` | Mexido pelo agente; a conferir |
| `botoes-no-aviso` | Mexido pelo agente; a conferir |
| `avisos-essenciais` | **Parado no meio da edição**; pode estar incoerente. Reler inteiro |
| `frases-de-teste` | Não atualizado |
| `acoes-do-robo` | Não atualizado |
| `cerebro-do-robo` | Não atualizado |
| `chat-inicio` | Não atualizado |

Também **não** foram atualizados: `roadmap.md`, `costuras.md` e a subseção de perguntas novas
em `perguntas-em-aberto.md`. O agente não entregou relatório, então nada do que ele mexeu foi
conferido por ninguém.

### Como retomar este passo

Peça ao assistente, com um subagente só:

1. Ler a tabela "Respostas da Entrega 1" em `perguntas-em-aberto.md`.
2. Conferir os cinco planos "mexidos" contra a tabela e corrigir o que faltar.
3. Reler `avisos-essenciais` inteiro e terminar a atualização (o aviso "foi?" sai dele e vai
   para a Entrega 2; fechamento do dia às 21h45; compromisso sempre dos dois, sem convite;
   hábito sem horário aprende a hora habitual).
4. Atualizar os quatro planos que faltam.
5. Levar as decisões para `roadmap.md` e `costuras.md`, e registrar as perguntas novas que
   surgirem (por exemplo: como uma tarefa pertence ao bloco da manhã, tarde ou noite).
6. Listar o que muda nos planos das Entregas 2 e 3.

Para ver exatamente o que o agente alterou: compare os planos com o commit `796f2d3..06d09db`
(estado antes das respostas não existe no git; o primeiro commit já pegou três planos
mexidos). Na dúvida, a tabela de respostas é a fonte.
