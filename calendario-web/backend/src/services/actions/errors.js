// As ações lançam o mesmo código e o mesmo texto que as rotas devolviam antes
// da extração. O tratador geral de erros (app.js) responde { message } com o
// status do erro, então a rota não precisa traduzir nada.
function actionError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { actionError };
