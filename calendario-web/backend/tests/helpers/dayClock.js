// Relógio fixo num horário de dia, para teste que usa "agora" (rotas, fila)
// não depender da hora em que roda: depois das 22h o silêncio padrão
// seguraria os avisos. Só o Date é falso; os timers do driver do MongoDB
// continuam de verdade.
const DAY_NOON = '2026-12-18T15:00:00.000Z'; // 12h em São Paulo

function fixDayClock(iso = DAY_NOON) {
  jest
    .useFakeTimers({
      // O relógio anda a partir da hora fixa (as esperas dos testes contam).
      advanceTimers: true,
      doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'queueMicrotask', 'nextTick', 'hrtime', 'performance'],
    })
    .setSystemTime(new Date(iso));
}

function releaseClock() {
  jest.useRealTimers();
}

module.exports = { DAY_NOON, fixDayClock, releaseClock };
