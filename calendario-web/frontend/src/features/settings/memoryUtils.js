// A memória do robô (robo-autonomo): o que o cartão de Configurações mostra.

// "aprendido em 28/12" (o dia de São Paulo).
export function learnedOnLabel(iso) {
  if (!iso) return '';
  const day = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(new Date(iso));
  return `aprendido em ${day}`;
}

// A lista sem a anotação apagada.
export function withoutNote(notes, id) {
  return (notes || []).filter((n) => n.id !== id);
}

// A frase de cima do cartão, com a quantidade.
export function memoryCountLabel(count) {
  if (!count) return 'O robô ainda não anotou nada sobre vocês.';
  return count === 1 ? '1 coisa que o robô aprendeu sobre vocês.' : `${count} coisas que o robô aprendeu sobre vocês.`;
}
