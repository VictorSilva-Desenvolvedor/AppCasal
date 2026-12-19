// Pilha do que está aberto por cima da tela (folha, formulário, diálogo).
// O botão voltar do Android fecha o de cima antes de navegar
// (useHardwareBackButton); cada peça aberta entra com useCloseOnBack.
export function createBackStack() {
  const entries = [];
  return {
    push(onBack) {
      const entry = { onBack };
      entries.push(entry);
      return () => {
        const i = entries.indexOf(entry);
        if (i >= 0) entries.splice(i, 1);
      };
    },
    handle() {
      const top = entries[entries.length - 1];
      if (!top) return false;
      top.onBack();
      return true;
    },
    // Quantas peças estão abertas: a folha de emoções não sobe por cima delas.
    size() {
      return entries.length;
    },
  };
}

export const backStack = createBackStack();
