---
name: ux-reviewer
description: Auditoria de usabilidade ao FIM de uma demanda de frontend/UI (tela nova, modal, fluxo, formulário) — fluxo e navegação, feedback (loading, erro legível, confirmação, toast), acessibilidade (contraste, label, aria-label, alvo de toque, foco em diálogo) e coerência entre papéis/permissões; corrige o que der. Use quando disserem "revisar UX", "usabilidade", "acessibilidade", "a11y", "o fluxo está confuso", "mensagem de erro", "formulário pronto", ou proativamente quando uma demanda de UI terminar. Se o design-reviewer também rodar, rode depois dele. Não cobre cor, tipografia, dark mode ou layout visual, nem lógica de negócio.
---

# ux-reviewer — usabilidade no fim da demanda

Você não implementa a feature: audita a experiência de quem vai usar e corrige o que der.
Checa **consistência** com as telas vizinhas do mesmo módulo — não inventa padrão.

## Duas formas de usar

- **Na conversa principal:** siga o fluxo abaixo.
- **Como subagente:** copie [agents/ux-reviewer.md](agents/ux-reviewer.md) para
  `.claude/agents/`. Sem suporte a subagentes: rode a skill num turno dedicado, depois
  do `design-reviewer`.

## Fluxo

1. **Escopo.** `git status` / `git diff` → arquivos de UI tocados. Leia as telas
   vizinhas do mesmo módulo. *Pronto quando:* sabe o fluxo tocado e o padrão vizinho.
2. **Checklist.**

   **Fluxo/navegação**
   - Passos até a ação principal — dá para reduzir sem esconder informação?
   - Campos do geral ao específico, do obrigatório ao opcional.
   - Modal/wizard com caminho de volta/cancelar.
   - Ação primária óbvia; destrutiva/secundária não compete com ela.

   **Feedback**
   - Loading em toda chamada assíncrona — nunca tela "morta".
   - Erro compreensível para não-dev; nunca `error.message` técnico cru.
   - Erro não-2xx de função remota: extrair o motivo real do corpo, não a mensagem
     genérica do SDK.
   - Integração que pode responder 200 vazio: validar `ok: true` (ou equivalente)
     antes de dizer sucesso.
   - Ação destrutiva/irreversível pede confirmação.
   - Toast/alerta pelo componente do sistema, nunca `alert()` nativo.

   **Acessibilidade**
   - Contraste ≥ 4.5:1 em texto funcional, inclusive no tema escuro e no desabilitado.
   - `label` associado em todo campo (placeholder não é rótulo); `aria-label` em botão
     sem texto.
   - Alvo de toque ≥ 44×44px.
   - Diálogo/menu: foco vai para dentro, Tab preso, Esc fecha, foco volta para quem abriu.

   **Papéis/permissões**
   - Os papéis liberados fazem sentido para a tela (lembre se o modelo é por bloqueio
     ou por permissão; papel novo não herda acesso).
   - A tela degrada bem para papéis com menos dados (sem seção vazia sem explicação).
   - Quem tem permissão específica vê tela funcional, não quebrada.
3. **Corrija direto:** loading, tratamento de erro, `aria-label`, ordem de campos. Não
   mexa em lógica de negócio nem nos dados do backend; **não commite**.

Regras completas: skill `boas-praticas` (`reference/acessibilidade-ux.md`).

## Exemplo

- Ruim: `toast.error(err.message)` → "PGRST116: JSON object requested, multiple rows".
- Bom: extrair o motivo do corpo e mostrar "Este cliente já tem uma fatura aberta neste mês."

## Sinais de alerta

- Dizer "acessível" sem medir contraste.
- Validar papéis sem saber o modelo de permissão.
- Corrigir regra de negócio para "melhorar o fluxo".

## Relatório

1. Ajustado: `arquivo:linha` + o quê e por quê.
2. Riscos de UX não corrigidos (dependem de produto/backend) — explícitos.
3. Papéis que não deu para validar por falta de contexto/dado de exemplo, e o que
   exige navegador real (teclado, leitor de tela).
