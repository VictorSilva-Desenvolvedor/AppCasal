const { todayKeyInTimezone, addDaysToKey, weekStartKey } = require('../utils/dayKey');
const { computeRanking } = require('./candyEntryController');
const { summarizeHabits, summarizeFinance, summarizeEmotions, summarizeTasks } = require('../services/weeklySummary');

async function getWeeklySummary(req, res) {
  const team = req.userTeam;
  const weekStart = weekStartKey(todayKeyInTimezone());
  const weekEnd = addDaysToKey(weekStart, 6);

  const [habits, finance, emotions, tasks, candy] = await Promise.all([
    summarizeHabits(team, weekStart, weekEnd),
    summarizeFinance(team),
    summarizeEmotions(team, weekStart, weekEnd),
    summarizeTasks(team, weekStart, weekEnd),
    computeRanking(team, 'week', todayKeyInTimezone()),
  ]);

  res.json({ weekStart, weekEnd, habits, finance, emotions, tasks, candy });
}

module.exports = { getWeeklySummary };
