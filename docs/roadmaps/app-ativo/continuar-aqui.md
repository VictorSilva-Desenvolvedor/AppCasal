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

**Em andamento** no momento deste commit: a atualização dos dez planos da Entrega 1, do
roadmap e de `costuras.md` com as respostas do usuário não tinha terminado.
