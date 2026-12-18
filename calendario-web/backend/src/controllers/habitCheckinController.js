const HabitCheckin = require('../models/HabitCheckin');
const Habit = require('../models/Habit');
const { notifyPartner } = require('../services/notificationService');
const { checkinHabit, CHECKIN_POPULATE: POPULATE } = require('../services/actions/checkinHabit');
const { appActor } = require('../services/actions/actor');
const { announceItemChanged } = require('../services/actions/announce');
const { recalcRoutineStreak } = require('../services/routineStreakRecalc');

async function list(req, res) {
  const { habit, user, day } = req.query;
  const filter = { team: req.userTeam };
  if (habit) filter.habit = habit;
  if (user) filter.user = user;
  if (day) filter.day = day;

  const checkins = await HabitCheckin.find(filter).populate(POPULATE).sort({ day: 1 });
  res.json(checkins);
}

async function create(req, res) {
  const { checkin } = await checkinHabit(appActor(req), req.body);
  res.status(201).json(checkin);
}

async function remove(req, res) {
  const checkin = await HabitCheckin.findById(req.params.id);
  if (!checkin || String(checkin.team) !== req.userTeam) return res.status(404).json({ message: 'Check-in não encontrado' });
  if (String(checkin.user) !== req.userId) {
    const err = new Error('Você só pode excluir seus próprios check-ins');
    err.status = 403;
    throw err;
  }

  await HabitCheckin.findByIdAndDelete(checkin._id);
  // Rotina: a sequência é refeita sem a marcação (habito-tarefa).
  await recalcRoutineStreak(checkin.habit);
  // Desfazer a marcação: o aviso do hábito pode voltar a valer hoje.
  await announceItemChanged(appActor(req), { itemType: 'HabitCheckin', itemId: checkin._id, change: 'deleted' });
  res.status(204).send();

  Habit.findById(checkin.habit, 'name')
    .then((habit) =>
      notifyPartner({
        actorId: req.userId,
        title: 'Check-in removido',
        body: `🎯 Um check-in do hábito "${habit?.name || ''}" foi removido.`,
        link: '/app/habitos',
        category: 'habit',
      })
    )
    .catch((err) => console.error('Falha ao notificar remoção de check-in:', err.message));
}

async function setReaction(req, res) {
  const { emoji } = req.body;
  if (!emoji) return res.status(400).json({ message: 'Emoji é obrigatório' });

  const checkin = await HabitCheckin.findById(req.params.id);
  if (!checkin || String(checkin.team) !== req.userTeam) return res.status(404).json({ message: 'Check-in não encontrado' });
  if (String(checkin.user) === req.userId) {
    const err = new Error('Você não pode reagir ao seu próprio check-in');
    err.status = 403;
    throw err;
  }

  const checkinUserId = checkin.user;
  checkin.reactions = checkin.reactions.filter((r) => String(r.user) !== req.userId);
  checkin.reactions.push({ user: req.userId, emoji });
  await checkin.save();
  const populated = await checkin.populate(POPULATE);
  res.json(populated);

  notifyPartner({
    actorId: req.userId,
    recipientId: checkinUserId,
    title: 'Nova reação',
    body: `${emoji} Seu parceiro reagiu ao seu check-in.`,
    link: '/app/habitos',
    category: 'habit',
  }).catch((err) => console.error('Falha ao notificar reação:', err.message));
}

async function removeReaction(req, res) {
  const checkin = await HabitCheckin.findById(req.params.id);
  if (!checkin || String(checkin.team) !== req.userTeam) return res.status(404).json({ message: 'Check-in não encontrado' });

  const checkinUserId = checkin.user;
  checkin.reactions = checkin.reactions.filter((r) => String(r.user) !== req.userId);
  await checkin.save();
  const populated = await checkin.populate(POPULATE);
  res.json(populated);

  notifyPartner({
    actorId: req.userId,
    recipientId: checkinUserId,
    title: 'Reação removida',
    body: 'Seu parceiro removeu a reação de um check-in.',
    link: '/app/habitos',
    category: 'habit',
  }).catch((err) => console.error('Falha ao notificar remoção de reação:', err.message));
}

module.exports = { list, create, remove, setReaction, removeReaction };
