import { describe, expect, it } from 'vitest';
import { ACTIVITY_MODULE_LABELS, activityModuleLabel } from './activityLabels.js';

// enxugar-modulos (UC9): toda chave de módulo que o servidor aceita
// (backend/src/models/ActivityLog.js) tem rótulo, inclusive as dos módulos
// que saíram, para as linhas antigas do registro não ficarem sem nome.
const SERVER_MODULES = ['evento', 'financeiro', 'habito', 'emocao', 'watchlist', 'convite', 'doce', 'tarefa', 'veiculo'];

describe('rótulos do registro de atividades', () => {
  it('toda chave do servidor tem rótulo', () => {
    for (const key of SERVER_MODULES) {
      expect(ACTIVITY_MODULE_LABELS[key]).toBeTruthy();
    }
  });

  it('linhas antigas de Doces e Convites continuam com nome', () => {
    expect(activityModuleLabel('doce')).toBe('Doces');
    expect(activityModuleLabel('convite')).toBe('Convites');
  });

  it('chave desconhecida aparece como veio', () => {
    expect(activityModuleLabel('outra')).toBe('outra');
  });
});
