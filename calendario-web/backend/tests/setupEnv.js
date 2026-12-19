process.env.JWT_SECRET = 'test-jwt-secret-fixo-nao-usar-em-producao';
process.env.NODE_ENV = 'test';
// A IA dos avisos (texto-por-ia) fica desligada nos testes; quem testa a
// escrita liga e troca a rede por uma resposta de mentira (helpers/fakeNotifyAi.js).
process.env.NOTIFY_AI_ENABLED = 'false';
