// Sair da conta desregistra o aparelho: o celular (token do Firebase) e a
// inscrição do navegador, no servidor e no próprio aparelho. Função pura com
// os passos injetados, para testar sem aparelho.
//
// Nunca impede a saída: cada passo pode falhar sozinho, e o conjunto tem um
// limite de tempo (sem internet, a pessoa sai do mesmo jeito; o servidor apaga
// o registro velho quando o Firebase disser que o token não existe mais).
export async function releaseDevice({
  token,
  unregisterToken,
  deleteNativeToken,
  unsubscribeBrowser,
  timeoutMs = 4000,
}) {
  const steps = [];
  if (token && unregisterToken) {
    // Primeiro avisa o servidor (precisa da sessão e do token), depois apaga
    // o token no celular.
    steps.push(
      Promise.resolve()
        .then(() => unregisterToken(token))
        .catch(() => {})
        .then(() => deleteNativeToken?.())
    );
  } else if (deleteNativeToken) {
    steps.push(Promise.resolve().then(() => deleteNativeToken()));
  }
  if (unsubscribeBrowser) steps.push(Promise.resolve().then(() => unsubscribeBrowser()));

  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs);
  });
  const result = await Promise.race([Promise.allSettled(steps).then(() => 'done'), timeout]);
  clearTimeout(timer);
  return result;
}
