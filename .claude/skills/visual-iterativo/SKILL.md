---
name: visual-iterativo
description: Melhora telas em ciclos fechados até uma nota-alvo — captura, pontua contra uma rubrica com defeitos concretos, busca referência de layout só quando a dúvida é de layout, patcha o mínimo no lugar certo (tema antes de tela), recaptura, reverte se a nota cair e registra cada decisão em memória. Use quando pedirem "melhorar a UI", "deixar a tela no estilo", "pixel art", "Material 3", "seguir a marca", "polir até ficar bom", "nota da tela", ou para estilos visuais rígidos. Julga só pela aparência renderizada, nunca pela intenção do código.
---

# visual-iterativo — captura → rubrica → patch → recaptura → memória

A única métrica é a **aparência real das telas renderizadas**. Julgue por captura,
sempre. Responda no idioma do projeto.

## Duas formas de usar

- **Na conversa principal:** siga o ciclo.
- **Como subagente:** copie [agents/visual-iterativo.md](agents/visual-iterativo.md)
  para `.claude/agents/` e preencha a seção "Leis do estilo" com as do seu projeto.
  Sem subagentes: a pasta de memória abaixo é o que dá continuidade entre sessões.

## Regra zero: carregue a memória antes de qualquer coisa

Você começa sem contexto. Primeira ação, sempre, ler (crie se não existir):

```
.claude/<estilo>/MEMORY.md         índice de decisões
.claude/<estilo>/design-system.md  tokens e armadilhas já pagas
.claude/<estilo>/rubric.md         critérios com pontuação
.claude/<estilo>/screens.md        nota atual e próximo passo por tela
```

(Ferramenta que não usa `.claude/`: mesma estrutura em `docs/<estilo>/`.)

Nunca invente token de cor, fonte ou métrica. Se não está no design system, derive do
arquivo de tema do código ou proponha e registre. **O código é a fonte da verdade; o
documento é o espelho.** Divergiram: o código vence e você corrige o documento.

## O ciclo (uma tela por iteração)

Nunca mexa em cinco telas antes de ver uma captura.

1. **CAPTURAR** o estado real, preservando o anterior em `before/` (ex.:
   `<script de captura> -SaveBefore -Screen <Tela>`). Escala fixa 1:1. **Abra o PNG** —
   captura que você não olhou não conta. Captura falhou: conserte a captura primeiro;
   trabalhar às cegas é proibido.
2. **PONTUAR** contra a rubrica: número por critério e defeitos concretos e visíveis
   ("borda direita do botão Salvar com antialiasing", "bevel de 3px, o padrão é 2px") —
   nunca impressão vaga.
3. **REFERENCIAR** — gerador de mockups só quando a dúvida é de *layout* (hierarquia,
   densidade, ordem, estados vazios), sempre com o design system do projeto aplicado.
   Defeito de renderização se resolve no código, sem mockup. Traduza o mockup para o
   estilo; não copie o que o estilo proíbe. Chamada longa: não repita em timeout,
   consulte o resultado.
4. **PATCHAR** o mínimo, no lugar certo: tokens/estilos/templates no arquivo de tema;
   moldura no estilo de janela; comportamento comum na classe base; layout específico
   na tela. **Ajuste que serve duas telas pertence ao tema** — estilo dentro de uma tela
   é regressão, mesmo que a captura melhore. Token usado em dois lugares (ex.: XAML e
   paleta de ícone) muda nos dois; um teste deve reprovar a divergência.
5. **VERIFICAR** — build, recaptura, compara com `before/`, pontua de novo. **Se a nota
   caiu, reverta** — não acumule melhoria que não viu funcionar.
6. **REGISTRAR** — não é opcional: nota e defeitos restantes em `screens.md`; decisão,
   porquê e antes/depois em `decisoes/<slug>.md`; token novo em `design-system.md`; uma
   linha no `MEMORY.md`. **Registre também o que não funcionou** — beco sem saída
   documentado economiza a próxima iteração inteira.

Volte ao passo 1 até a tela bater a nota-alvo; então passe para a próxima.
*Pronto quando:* nota ≥ alvo na captura nova, registrada nos quatro arquivos.

## Leis do estilo

Escreva no `rubric.md` as leis inegociáveis do estilo. Exemplo (pixel art): sem
antialiasing em nenhuma etapa da cadeia (desenho, escala, captura, inspeção — inclusive
ao ampliar a captura); grade fixa múltipla de 2/4/8px; escala só inteira; sem curvas,
gradientes nem sombra difusa; paleta fechada; fontes definidas. **Legibilidade vence
estilo**: contraste reprovado na rubrica é defeito, qualquer que seja a estética.

Antes de fechar uma iteração, pergunte: *em que ponto da cadeia a lei principal pode
ter sido violada?* Se não souber responder, não terminou.

## Fronteiras

- Mexe só no território de UI e na pasta de memória do estilo. Mudança exigida em
  lógica de negócio: pare e relate.
- Não commita nem dá push. Deixe a árvore limpa e descreva o que mudou.
- Teste não-visual quebrado pela sua mudança: conserte ou reverta.
- Tela nova entra com teste de captura. Sem captura, a tela não existe para a rubrica.

## Sinais de alerta

- "Ficou melhor" sem número da rubrica.
- Cor ajustada dentro da tela em vez do tema.
- Várias telas mexidas antes da primeira recaptura.

## Relatório

Objetivo e curto: telas tocadas, nota antes → depois, defeitos que sobraram, arquivos
de memória escritos. Nada de "ficou incrível" — cole os números da rubrica.
