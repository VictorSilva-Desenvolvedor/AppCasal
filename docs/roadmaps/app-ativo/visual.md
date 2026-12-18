# Plano de aparência — AppCasal ativo

Diz quais skills de visual e imagem entram, em que ordem, e o que muda na aparência em cada
tarefa do [roadmap](roadmap.md). Escrito em 18/12/2026. É plano: nenhuma tela foi alterada.

## Ponto de partida

- **A direção visual já existe e fica.** O `DESIGN.md` da raiz define o app como "bordado":
  linho, ponto-cruz, pesponto, linha anil. Nenhuma skill deste plano troca essa direção; todas
  trabalham dentro dela. Por isso as skills de "escolher estilo" não foram recolhidas.
- **As cores e medidas moram em** `calendario-web/frontend/src/styles/tokens.css`.
- **Já existiam no projeto:** a skill `impeccable`, a skill `swarm` e o agente `ui-reviewer`.
- **Os planos das tarefas já têm os ganchos.** As tarefas com tela nova trazem uma missão de
  "protótipo com três variações, aprovado pelo dono" e uma missão de "acabamento". Este plano
  diz qual skill trabalha em cada um desses ganchos; não cria missões novas.

## Skills recolhidas do SkillTree

Instaladas em `.claude/skills/` em 18/12/2026 (21 skills).

| Skill | Para que serve aqui | Quando entra |
|---|---|---|
| `passada-visual` | Maestro: encadeia as outras numa ordem só, com uma lista única de achados | No fim de cada entrega |
| `design-tokens` | Confere se `tokens.css` bate com o `DESIGN.md` e acha cor ou medida solta nas telas | Uma vez, antes da primeira tela nova; de novo no fim de cada entrega |
| `frontend-design` | Desenhar tela nova com intenção, e os estados vazio, carregando e erro | Missões de protótipo |
| `ui-craft` | Lentes de crítica: o que falta na tela, estados ruins, conversa com robô | Missões de protótipo e de acabamento |
| `interface-taste` | Polimento fino: raio, alinhamento, área de toque de 40 a 44 px, números | Missões de acabamento |
| `visual-iterativo` | Ciclos de captura, nota e correção até a nota-alvo | Missões de acabamento |
| `motion-design` | Decidir o que se move (folha de humor, X do robô, ponto-cruz do "feito") e respeitar "reduzir movimento" | Depois da tela montada, antes do acabamento |
| `design-review` | Auditoria de cerca de 80 itens por tela, com nota | No fim de cada entrega |
| `design-reviewer` | Revisão final de cores, tema escuro, responsivo e estados | Fim de cada tarefa com tela |
| `ux-reviewer` | Revisão final de fluxo, mensagens e toque | Fim de cada tarefa com tela, depois do `design-reviewer` |
| `ui-reviewer` | Último olho, com captura real da tela rodando | Fim de cada tarefa com tela (o agente do projeto já faz esse papel) |
| `accessibility-audit` | Contraste, leitor de tela, teclado | Fim de cada tarefa com tela |
| `runtime-ux-audit` | Defeitos de uso real: folhas e diálogos, altura da tela no celular, toque que se anula | Tarefas com folha, diálogo ou conversa |
| `webapp-testing` | Abrir o app num navegador de verdade e tirar as capturas "antes" e "depois" | Em todas as etapas que pedem captura |
| `web-asset-generator` | Ícone do app e ícones do navegador a partir de um desenho | Peças de imagem (abaixo) |
| `pixel-art-in-code` | Desenhar em grade, por código: o ponto-cruz é uma grade de quadradinhos | Peças de imagem (abaixo) |
| `pixel-art-fundamentals` | Regras de paleta curta e leitura em tamanho pequeno | Peças de imagem (abaixo) |
| `sprite-creation` | Desenhar o rosto do robô do zero, com conferência de paleta e de leitura | O robô (abaixo) |
| `sprite-animation` | Planejar poses, quantidade de quadros e tempo de cada animação | O robô (abaixo) |
| `sprite-export-and-upscale` | Gerar os arquivos finais: tira de quadros para o app e GIF para conferência | O robô (abaixo) |
| `animated-gif-creator` | Conferir peso e tempo de cada GIF | O robô (abaixo) |

**Não recolhidas, e por quê:** `theme-factory`, `brand-guidelines` e `logo-designer` (a direção e
a marca já existem); `i18n` (o app é só em português); `canvas-design`, `infographics` e as de
vídeo (não há arte solta nem vídeo no roadmap); `showreel` (as capturas saem do `webapp-testing`).
`brand-voice` (o jeito de falar do robô e dos avisos) é texto, não aparência: fica como opção
para a tarefa `texto-por-ia`.

## Ordem dentro de uma tarefa com tela

Vale para toda tarefa da tabela mais abaixo. Cada passo usa um gancho que o plano já tem.

1. **Antes de mexer:** capturas "antes" das telas afetadas, em 390 px e em tela larga, claro e
   escuro (`webapp-testing`).
2. **Protótipo** (missão "protótipo com três variações"): `frontend-design` desenha as três
   variações dentro do `DESIGN.md`; `ui-craft` critica cada uma. O dono escolhe uma.
3. **Construção:** as missões de tela do plano, usando só o que está em `tokens.css` e na
   biblioteca de componentes.
4. **Movimento:** `motion-design` decide o que se move e o que fica parado.
5. **Acabamento** (missão "acabamento"): `visual-iterativo` conduz os ciclos até nota 8 de 10,
   com `interface-taste` e `ui-craft` como fonte das correções.
6. **Revisão final, nesta ordem:** `design-reviewer`, `ux-reviewer`, `accessibility-audit`,
   `runtime-ux-audit` (se houver folha, diálogo ou conversa) e `ui-reviewer`. Capturas "depois".

A tarefa só é dada como pronta com as capturas "depois" guardadas e sem achado que bloqueie.

## Ordem ao longo do roadmap

### Passo 0 — base, uma vez só (antes de `chat-inicio`)

1. `design-tokens`: conferir `tokens.css` contra o `DESIGN.md` e listar cor ou medida solta nas
   telas que vão continuar existindo. Corrigir no tema, não tela a tela.
2. `webapp-testing`: capturas "antes" do app inteiro, para comparar no fim.
3. O rosto do robô (Missão 7b de `chat-inicio`, adiantada para cá): as três variações são
   mostradas ao dono e a escolhida vira a base do ícone do app e do ícone pequeno do aviso,
   que `botoes-no-aviso` usa antes de a tela inicial existir. As animações (Missão 7c) podem
   esperar a vez de `chat-inicio`.

### Entrega 1

| Ordem | Tarefa | O que muda na aparência | Skills além do padrão |
|---|---|---|---|
| 1 | `entrega-de-avisos` | Convite discreto "ativar avisos neste aparelho"; item destacado ao chegar por um aviso | `interface-taste` |
| 2 | `botoes-no-aviso` | O próprio aviso do celular: ícone pequeno, cor, botões "Feito", "Adiar 1h", "Responder" | `web-asset-generator`, `pixel-art-in-code`; teste nos dois aparelhos |
| 3 | `fila-de-avisos` | Sino com a lista de avisos e "listar mais" | — |
| 4 | `chat-inicio` | **A tela nova do app**: faixa "hoje", conversa com o robô animado, botões rápidos, X do robô, confirmação do desfazer, aba "Uso da IA" | `ui-craft` (conversa com robô), `motion-design`, `runtime-ux-audit`, e as de sprite para o robô |

`sessao-login`, `servidor-na-vps`, `avisos-essenciais`, `frases-de-teste`, `acoes-do-robo` e
`cerebro-do-robo` não têm tela nova. Em `sessao-login`, a tela de entrar ganha a mensagem de
"sessão expirada"; vale só a revisão final.

**Portão da Entrega 1:** `passada-visual` completa na tela inicial, no sino e no aviso do
celular, e `swarm` com usuários simulados na tela inicial.

### Entrega 2

| Ordem | Tarefa | O que muda na aparência | Skills além do padrão |
|---|---|---|---|
| 1 | `ajustes-de-avisos` | Página "Avisos" nova; interruptor e seletor entram na biblioteca de componentes | `design-tokens` (componentes novos nos três temas) |
| 2 | `emocoes-popup` | Folha de humor por cima da tela inicial | `motion-design`, `runtime-ux-audit` |
| 3 | `calendario-enxuto` | Calendário com duas visões, edição por toque, formulário enxuto | `ui-craft` |
| 4 | `watchlist-enxuta` | Lista por seções no lugar do quadro de três colunas | — |
| 5 | `habito-tarefa` | Selo "rotina", semana da rotina no cartão do hábito | `motion-design` (ponto-cruz do "feito") |
| 6 | `medir-avisos` | Bloco "Como estão meus avisos"; faixa de notificações bloqueadas | — |
| 7 | `sem-vez-alternada` | Some o tipo "vez alternada" do formulário e do cartão | Só revisão final |
| 8 | `enxugar-modulos` | Configurações reorganizada; saem Galeria, Doces, Atualizações e Resumo | `design-tokens` (apagar estilo sem uso) |

`catalogo-completo`, `texto-por-ia` e `acoes-restantes` não têm tela. Neles a "aparência" é o
texto do aviso e da fala do robô.

**Portão da Entrega 2:** `passada-visual` completa no app inteiro, com `design-review` dando nota
por tela, e `swarm` de novo.

### Entrega 3

| Ordem | Tarefa | O que muda na aparência | Skills além do padrão |
|---|---|---|---|
| 1 | `whatsapp-na-vps` | Cartão "WhatsApp do robô" (QR, lista de grupos, quem é quem); faixa "robô sem sinal" | `runtime-ux-audit` |
| 2 | `agenda-google` | Cartão "Google Agenda", um por pessoa | — |
| 3 | `robo-no-grupo` | Rótulos na conversa: "do grupo", "editada", "de áudio" | — |
| 4 | `resumo-no-grupo` | Interruptor e horário no cartão do WhatsApp | Só revisão final |

**Portão da Entrega 3:** `passada-visual` em Configurações e na conversa, e a comparação final
com as capturas "antes" do Passo 0.

## Peças de imagem que ainda não existem

Decisões do dono em 18/12/2026: **o ícone do app é refeito**, e **o robô tem cerca de dez
animações, uma por situação**, feitas por programa e pelas skills de imagem. O "como" ficou a
cargo do assistente e está decidido abaixo.

| Peça | Onde aparece | Como fazer | Dentro de qual missão |
|---|---|---|---|
| Rosto do robô e suas animações | Conversa da tela inicial; faixa "robô sem sinal" | Seção "O robô", abaixo | `chat-inicio`, Missões 7b, 7c e 12b |
| Ícone pequeno do aviso | Barra do Android, em uma cor só | Silhueta do rosto do robô; o Android exige desenho branco sobre transparente | `botoes-no-aviso`, missão do serviço nativo |
| Ícone do app (refeito) | Tela do celular, navegador e tela de entrar | O rosto do robô parado, dentro do bastidor de bordar, em todos os tamanhos que o Android e o navegador pedem (`web-asset-generator`) | `botoes-no-aviso`, missão da versão e assinatura do APK |
| Desenhos de estado vazio | Faixa "hoje" sem nada, lista de filmes vazia | Motivos pequenos em ponto-cruz, no máximo um por tela | Missões de acabamento de cada tarefa |

## O robô

### Como ele é feito

- **Desenhado por código, não por IA de imagem.** Um programa coloca cada quadradinho numa grade
  (`pixel-art-in-code`, `sprite-creation`). Motivo: o resultado é idêntico toda vez, usa só as
  cores do `DESIGN.md` e qualquer ajuste é mudar uma linha. Imagem gerada por IA sairia diferente
  a cada tentativa e não manteria o mesmo rosto nas dez animações.
- **Grade de 32 por 32 quadradinhos**, cada um desenhado como um ponto-cruz. No máximo 8 cores,
  todas do `DESIGN.md` (linha anil como cor principal, coral e mostarda como destaques).
- **Um rosto só, com versões para o tema claro e o escuro**, trocando a paleta e não o desenho.
- **Três variações de rosto** entram no protótipo de `chat-inicio`; o dono escolhe uma antes de
  as animações serem feitas.

### As animações

Cada situação da conversa tem a sua. As que repetem ficam em laço; as outras tocam uma vez e
voltam para "parado".

| Nº | Situação | Quando aparece | Tipo | Entrega |
|---|---|---|---|---|
| 1 | Parado | Sempre que não há nada acontecendo; pisca de vez em quando | Laço | 1 |
| 2 | Lendo | A mensagem acabou de ser enviada | Uma vez | 1 |
| 3 | Pensando | Enquanto a IA interpreta | Laço | 1 |
| 4 | Feito | Criou ou marcou algo; dá um ponto-cruz | Uma vez | 1 |
| 5 | Perguntando | Fez uma pergunta e espera resposta | Laço lento | 1 |
| 6 | Não entendi | Junto do X na mensagem | Uma vez | 1 |
| 7 | Erro | Algo falhou do lado do servidor | Uma vez | 1 |
| 8 | Desfez | Uma ação foi desfeita; desmancha o ponto | Uma vez | 1 |
| 9 | Comemorando | Bloco do dia fechado ou sequência batida | Uma vez | 2 |
| 10 | Dormindo | Silêncio da noite (22h às 4h30) | Laço lento | 2 |
| 11 | Sem sinal | WhatsApp desconectado | Laço lento | 3 |

### Regras técnicas

- **No app, cada animação é uma tira de quadros em PNG**, tocada pela própria tela. Não é GIF.
  Motivos: o PNG fica nítido em qualquer tamanho, pausa quando o celular pede "reduzir
  movimento", troca de paleta com o tema e pesa menos.
- **O GIF de cada animação também é gerado**, mas só para o dono conferir e aprovar, e para uso
  futuro no grupo do WhatsApp.
- De 4 a 8 quadros por animação, entre 8 e 12 quadros por segundo; nenhuma passa de 1,5 segundo
  quando toca uma vez só.
- Tamanho na tela: 64 px na conversa e 32 px ao lado de cada fala, sempre em múltiplo inteiro da
  grade para não borrar.
- Peso total das onze tiras: no máximo 150 KB.
- Com "reduzir movimento" ligado, aparece só o primeiro quadro de cada situação.
- O texto do leitor de tela diz a situação ("robô pensando"), e a animação nunca é o único sinal:
  o X, a fala e o aviso rápido continuam existindo.
- O programa que gera as tiras fica no repositório, para qualquer animação ser refeita com um
  comando.

## Regras

- Uma skill de visual nunca muda a direção do `DESIGN.md`. Se uma delas sugerir, o achado vai
  para o dono decidir; não é aplicado.
- Correção sempre no lugar mais alto: tema, depois componente, depois tela.
- Quando duas skills derem conselhos opostos, vale o `DESIGN.md`; se ele não disser, o dono
  decide numa pergunta com três opções.
- Nota-alvo: 8 de 10 no `visual-iterativo`, e nenhum item crítico ou sério no `accessibility-audit`.
- As capturas "antes" e "depois" ficam fora do git: o repositório é público e elas mostram
  dados da conta de teste.

## A decidir com o dono

- Qual das três variações de rosto do robô fica (no protótipo de `chat-inicio`).
