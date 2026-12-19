const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const mongoose = require('mongoose');
const ActivityLog = require('../../../src/models/ActivityLog');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../helpers/waitFor');

let me;
let partner;
let stranger;
let meAuth;
let strangerAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function eventFor(user, overrides = {}) {
  return Event.create({
    title: 'Dentista',
    date: new Date('2026-12-22T00:00:00.000Z'),
    creator: user._id,
    team: user.team,
    ...overrides,
  });
}

describe('POST /api/events', () => {
  test('cria com os padrões: lembretes 10, 5, 3 e 1, sem repetição, criador e espaço de quem pediu', async () => {
    const res = await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Dentista');
    expect(res.body.reminderOffsets).toEqual([10, 5, 3, 1]);
    expect(res.body.recurring).toBe(false);
    expect(res.body.hideWhenPast).toBe(false);
    expect(res.body.category).toBeNull();
    expect(res.body.creator.name).toBe('Victor');
    expect(res.body.team).toBe('principal');
  });

  test('marca como repetido quando a regra tem frequência', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Academia', date: '2026-12-22', recurrenceRule: { frequency: 'weekly', daysOfWeek: [1, 3] } });

    expect(res.status).toBe(201);
    expect(res.body.recurring).toBe(true);
    expect(res.body.recurrenceRule.frequency).toBe('weekly');
  });

  test('respeita os lembretes informados', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Prova', date: '2026-12-22', reminderOffsets: [10, 2] });

    expect(res.status).toBe(201);
    expect(res.body.reminderOffsets).toEqual([10, 2]);
  });

  // habito-tarefa (UC4): lista vazia de verdade quer dizer "sem contagem".
  test('lista vazia de lembretes grava vazia; sem informar, continua o padrão', async () => {
    const empty = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Psicólogo', date: '2026-12-16', reminderOffsets: [] });
    const missing = await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista', date: '2026-12-16' });

    expect(empty.body.reminderOffsets).toEqual([]);
    expect(missing.body.reminderOffsets).toEqual([10, 5, 3, 1]);
  });

  test('registra no histórico de atividades', async () => {
    const res = await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    const log = await ActivityLog.findOne({ eventId: res.body._id });
    expect(log).not.toBeNull();
    expect(log.action).toBe('created');
    expect(String(log.actor)).toBe(String(me._id));
  });

  test('recusa sem título', async () => {
    const res = await request(app).post('/api/events').set(meAuth).send({ date: '2026-12-22' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Título e data são obrigatórios');
  });

  test('recusa sem data', async () => {
    const res = await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Título e data são obrigatórios');
  });

  test('sem login, recusa', async () => {
    const res = await request(app).post('/api/events').send({ title: 'Dentista', date: '2026-12-22' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/events', () => {
  test('lista só os compromissos do próprio espaço', async () => {
    await eventFor(me, { title: 'Meu' });
    await eventFor(partner, { title: 'Do par' });
    await eventFor(stranger, { title: 'De fora' });

    const res = await request(app).get('/api/events').set(meAuth);

    expect(res.status).toBe(200);
    expect(res.body.map((e) => e.title).sort()).toEqual(['Do par', 'Meu']);
  });

  test('sem login, recusa', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});

describe('PUT /api/events/:id', () => {
  test('edita um compromisso do próprio espaço', async () => {
    const event = await eventFor(partner);

    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set(meAuth)
      .send({ title: 'Dentista novo', date: '2026-12-23' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Dentista novo');
    expect(res.body.reminderOffsets).toEqual([10, 5, 3, 1]);
  });

  test('recusa o compromisso de outro espaço', async () => {
    const event = await eventFor(me);

    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set(strangerAuth)
      .send({ title: 'Invadido', date: '2026-12-23' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Evento não encontrado');
    const still = await Event.findById(event._id);
    expect(still.title).toBe('Dentista');
  });
});

describe('DELETE /api/events/:id', () => {
  test('apaga o compromisso; um convite antigo no banco não atrapalha (UC11)', async () => {
    const event = await eventFor(me);
    // O convite saiu do app, mas os registros antigos ficam no banco.
    await mongoose.connection.collection('invitations').insertOne({ event: event._id, inviter: me._id, invitee: partner._id, status: 'pending' });

    const res = await request(app).delete(`/api/events/${event._id}`).set(meAuth);

    expect(res.status).toBe(204);
    expect(await Event.findById(event._id)).toBeNull();
  });

  test('recusa o compromisso de outro espaço', async () => {
    const event = await eventFor(me);

    const res = await request(app).delete(`/api/events/${event._id}`).set(strangerAuth);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Evento não encontrado');
    expect(await Event.findById(event._id)).not.toBeNull();
  });
});

describe('aviso ao par nas rotas de compromisso', () => {
  test('criar entra no agrupado do par e não avisa quem criou', async () => {
    await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    const { fact } = await waitForPartnerFact({ recipient: partner._id, kind: 'event-created' });
    expect(fact.name).toBe('Dentista');
    expect(fact.actor).toBe(String(me._id));
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });

  test('editar entra no agrupado do par e não avisa quem editou', async () => {
    const event = await eventFor(me);

    await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Dentista', date: '2026-12-23' });

    await waitForPartnerFact({ recipient: partner._id, kind: 'event-updated' });
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });

  test('apagar entra no agrupado do par e não avisa quem apagou', async () => {
    const event = await eventFor(me);

    await request(app).delete(`/api/events/${event._id}`).set(meAuth);

    await waitForPartnerFact({ recipient: partner._id, kind: 'event-deleted' });
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });
});

describe('"é só de fulano" (onlyFor)', () => {
  test('compromisso novo nasce vazio, isto é, dos dois', async () => {
    const res = await request(app).post('/api/events').set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    expect(res.status).toBe(201);
    expect(res.body.onlyFor).toBeNull();
  });

  test('criar aceita uma pessoa do casal', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: partner._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.onlyFor).toBe(partner._id.toString());
  });

  test('criar recusa alguém de outro espaço ou um identificador inválido', async () => {
    const outro = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: stranger._id.toString() });
    const invalido = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: 'nao-e-um-id' });

    expect(outro.status).toBe(400);
    expect(outro.body.message).toBe('Usuário inválido para essa equipe');
    expect(invalido.status).toBe(400);
    expect(await Event.countDocuments()).toBe(0);
  });

  test('editar aceita uma pessoa do casal e volta a ser dos dois com vazio', async () => {
    const event = await eventFor(me);

    const marca = await request(app)
      .put(`/api/events/${event._id}`)
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: me._id.toString() });
    expect(marca.status).toBe(200);
    expect(marca.body.onlyFor).toBe(me._id.toString());

    const limpa = await request(app)
      .put(`/api/events/${event._id}`)
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: null });
    expect(limpa.body.onlyFor).toBeNull();
  });

  test('editar sem mandar o campo não apaga o que estava marcado', async () => {
    const event = await eventFor(me, { onlyFor: partner._id });

    const res = await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Outro', date: '2026-12-22' });

    expect(res.status).toBe(200);
    expect(res.body.onlyFor).toBe(partner._id.toString());
  });

  test('editar recusa alguém de outro espaço', async () => {
    const event = await eventFor(me);

    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set(meAuth)
      .send({ title: 'Dentista', date: '2026-12-22', onlyFor: stranger._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Usuário inválido para essa equipe');
    expect((await Event.findById(event._id)).onlyFor).toBeNull();
  });

  test('os dois continuam vendo o compromisso na lista', async () => {
    await eventFor(me, { onlyFor: me._id });
    const partnerAuth = { Authorization: `Bearer ${tokenFor(partner)}` };

    const mine = await request(app).get('/api/events').set(meAuth);
    const theirs = await request(app).get('/api/events').set(partnerAuth);

    expect(mine.body).toHaveLength(1);
    expect(theirs.body).toHaveLength(1);
  });
});

describe('sem convite (UC11)', () => {
  test('as rotas de convite não existem mais', async () => {
    const event = await eventFor(me);
    const list = await request(app).get('/api/invitations').set(meAuth);
    const create = await request(app)
      .post('/api/invitations')
      .set(meAuth)
      .send({ eventId: String(event._id), inviteeId: String(partner._id) });

    expect(list.status).toBe(404);
    expect(create.status).toBe(404);
  });

  test('criar, editar e listar compromisso seguem funcionando com convite antigo no banco', async () => {
    const created = await request(app)
      .post('/api/events')
      .set(meAuth)
      .send({ title: 'Cinema', date: '2026-12-22T12:00:00.000Z' });
    await mongoose.connection.collection('invitations').insertOne({ event: new mongoose.Types.ObjectId(created.body._id), inviter: me._id, invitee: partner._id, status: 'accepted' });

    const edited = await request(app).put(`/api/events/${created.body._id}`).set(meAuth).send({ title: 'Cinema com pipoca' });
    const list = await request(app).get('/api/events').set(meAuth);

    expect(created.status).toBe(201);
    expect(edited.status).toBe(200);
    expect(list.body.map((e) => e.title)).toEqual(['Cinema com pipoca']);
  });
});

// UC4 (acoes-restantes): a edição pelas telas substitui tudo, como hoje. A
// mudança parcial é só da ação nova (updateEvent); a rota segue igual.
describe('PUT /api/events/:id substitui todos os campos (UC4)', () => {
  function full(overrides = {}) {
    return eventFor(me, {
      time: '09:00',
      color: '#ff0000',
      category: 'saude',
      description: 'levar exames',
      reminderOffsets: [7, 2],
      hideWhenPast: true,
      attachments: [{ url: 'https://x/a.pdf', name: 'a.pdf', mimetype: 'application/pdf' }],
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
      recurring: true,
      ...overrides,
    });
  }

  test('editar sem mandar a hora apaga a hora; sem a cor, apaga a cor', async () => {
    const event = await full();
    const res = await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    expect(res.status).toBe(200);
    expect(res.body.time).toBe('');
    expect(res.body.color).toBeNull();
    expect(res.body.category).toBeNull();
    expect(res.body.hideWhenPast).toBe(false);
    expect(res.body.recurring).toBe(false);
  });

  test('editar sem lembretes volta para o padrão', async () => {
    const event = await full();
    const res = await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    expect(res.body.reminderOffsets).toEqual([10, 5, 3, 1]);
  });

  test('editar sem mandar onlyFor não muda de quem é', async () => {
    const event = await full({ onlyFor: partner._id });
    const res = await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Dentista', date: '2026-12-22' });

    expect(String(res.body.onlyFor)).toBe(String(partner._id));
  });

  test('editar registra no histórico e devolve com o nome de quem criou', async () => {
    const event = await full();
    const res = await request(app).put(`/api/events/${event._id}`).set(meAuth).send({ title: 'Dentista 2', date: '2026-12-22' });

    expect(res.body.creator.name).toBe('Victor');
    expect(await ActivityLog.findOne({ action: 'updated' })).not.toBeNull();
  });

  test('apagar registra no histórico', async () => {
    const event = await full();
    await request(app).delete(`/api/events/${event._id}`).set(meAuth);

    const log = await ActivityLog.findOne({ action: 'deleted' });
    expect(log.details).toMatch(/^Excluiu o evento de \d{2}\/12\/2026$/);
  });
});

describe('PATCH /api/events/:id muda só o que veio (calendario-enxuto, UC1)', () => {
  function full(overrides = {}) {
    return eventFor(me, {
      time: '09:00',
      color: '#ff0000',
      category: 'saude',
      description: 'levar exames',
      reminderOffsets: [7, 2],
      hideWhenPast: true,
      attachments: [{ url: 'https://x/a.jpg', name: 'a.jpg', mimetype: 'image/jpeg' }],
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
      recurring: true,
      onlyFor: partner._id,
      ...overrides,
    });
  }

  test('mudar só a hora mantém cor, anexos, lembretes, repetição e de quem é', async () => {
    const event = await full();
    const res = await request(app).patch(`/api/events/${event._id}`).set(meAuth).send({ time: '16:00' });

    expect(res.status).toBe(200);
    expect(res.body.time).toBe('16:00');
    const saved = await Event.findById(event._id);
    expect(saved.color).toBe('#ff0000');
    expect(saved.category).toBe('saude');
    expect(saved.description).toBe('levar exames');
    expect(saved.reminderOffsets).toEqual([7, 2]);
    expect(saved.hideWhenPast).toBe(true);
    expect(saved.attachments).toHaveLength(1);
    expect(saved.recurring).toBe(true);
    expect(saved.recurrenceRule.daysOfWeek).toEqual([2]);
    expect(String(saved.onlyFor)).toBe(String(partner._id));
    expect(saved.date.toISOString()).toBe('2026-12-22T00:00:00.000Z');
  });

  test('mudar só o dia mantém a hora', async () => {
    const event = await full({ recurrenceRule: { frequency: 'none' }, recurring: false });
    const res = await request(app).patch(`/api/events/${event._id}`).set(meAuth).send({ date: '2026-12-24' });

    expect(res.status).toBe(200);
    const saved = await Event.findById(event._id);
    expect(saved.date.toISOString()).toBe('2026-12-24T00:00:00.000Z');
    expect(saved.time).toBe('09:00');
    expect(saved.color).toBe('#ff0000');
  });

  test('aceita "de quem é" e devolve para os dois com vazio', async () => {
    const event = await full();
    const res = await request(app).patch(`/api/events/${event._id}`).set(meAuth).send({ onlyFor: '' });

    expect(res.status).toBe(200);
    expect((await Event.findById(event._id)).onlyFor).toBeNull();
  });

  test('ignora campos que não se editam', async () => {
    const event = await full();
    const res = await request(app)
      .patch(`/api/events/${event._id}`)
      .set(meAuth)
      .send({ title: 'Dentista 2', team: 'teste', creator: String(stranger._id), skippedDates: ['2026-12-29'] });

    expect(res.status).toBe(200);
    const saved = await Event.findById(event._id);
    expect(saved.title).toBe('Dentista 2');
    expect(saved.team).toBe('principal');
    expect(String(saved.creator)).toBe(String(me._id));
    expect(saved.skippedDates).toEqual([]);
  });

  test('compromisso de outro espaço não é encontrado', async () => {
    const event = await full();
    const res = await request(app).patch(`/api/events/${event._id}`).set(strangerAuth).send({ time: '16:00' });

    expect(res.status).toBe(404);
    expect((await Event.findById(event._id)).time).toBe('09:00');
  });

  test('sem login é recusado', async () => {
    const event = await full();
    const res = await request(app).patch(`/api/events/${event._id}`).send({ time: '16:00' });

    expect(res.status).toBe(401);
  });
});
