import { useEffect, useRef } from 'react';
import { backStack } from './backStack.js';

// Enquanto `open`, o botão voltar do Android chama `onClose` em vez de
// trocar de tela ou fechar o app.
export function useCloseOnBack(open, onClose) {
  const latest = useRef(onClose);
  latest.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    return backStack.push(() => latest.current?.());
  }, [open]);
}
