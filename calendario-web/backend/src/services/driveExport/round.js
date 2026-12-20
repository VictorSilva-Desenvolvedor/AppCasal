// A rodada do Drive (contexto-no-drive), no relógio da VPS:
// - a cada 10 minutos (`runRound`): se alguma mensagem do robô nasceu ou mudou
//   desde a última ida, reescreve o arquivo do dia dela e o `contexto.md`. Sem
//   novidade, não chama o Google (nem para renovar o acesso). Na primeira ida,
//   escreve também o `LEIA-ME.md`.
// - à noite (`writeContext`): reescreve o `contexto.md`, com o dia novo.
// Falha do Google não lança: fica registrada no DriveLink (o cartão mostra) e a
// próxima rodada tenta de novo, porque o marcador só anda quando tudo foi.
// Autorização retirada: "precisa reconectar" e para de tentar.
const BotMessage = require('../../models/BotMessage');
const DriveLink = require('../../models/DriveLink');
const { dayKeyFromDate } = require('../../utils/dayKey');
const { driveConfig } = require('./config');
const client = require('./driveClient');
const { buildDayMarkdown } = require('./dayFile');
const { buildContextMarkdown, buildReadmeMarkdown } = require('./contextFile');

// Uma de cada vez (a rodada e a reescrita da noite não se cruzam).
let chain = Promise.resolve();
function exclusive(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

async function activeLink() {
  const config = driveConfig();
  if (!config) return { skipped: 'desligado' };
  const link = await DriveLink.findOne({ team: config.team });
  if (!link || link.status !== 'connected') return { skipped: 'desconectado' };
  return { config, link };
}

async function recordFailure(link, err) {
  const reason = err.message || String(err);
  console.error('[drive] rodada falhou:', reason);
  // GOOGLE_RECONNECT já foi marcado pela renovação do acesso, com o motivo
  // que o Google deu: não troca por um texto genérico.
  const set = err.code === 'GOOGLE_RECONNECT' ? {} : { lastError: reason, lastErrorAt: new Date() };
  if (err.reconnect) set.status = 'needs-reconnect';
  await DriveLink.updateOne({ _id: link._id }, { $set: set, $inc: { failures: 1 } });
  return { error: reason };
}

async function writeContextFile(team, folderId, now) {
  await client.writeFile(team, { parentId: folderId, path: 'contexto.md', content: await buildContextMarkdown({ team, now }) });
}

// Os dias (de São Paulo) das mensagens que nasceram ou mudaram desde a última ida.
async function changedDays(team, since, now) {
  const filter = { team, updatedAt: { $lte: now } };
  if (since) filter.updatedAt.$gt = since;
  const changed = await BotMessage.find(filter, 'createdAt').lean();
  return [...new Set(changed.map((m) => dayKeyFromDate(m.createdAt)))].sort();
}

function runRound({ now = new Date() } = {}) {
  return exclusive(async () => {
    const found = await activeLink();
    if (found.skipped) return found;
    const { config, link } = found;
    const team = config.team;
    const days = await changedDays(team, link.sentUntil, now);
    const needReadme = !link.readmeWrittenAt;
    const needContext = !link.contextWrittenAt;
    if (!days.length && !needReadme && !needContext) return { skipped: 'sem novidade' };

    try {
      const { folderId, conversationsFolderId } = await client.ensureFolders(team);
      const set = { sentUntil: now, lastSentAt: new Date(), lastError: '', lastErrorAt: null, failures: 0 };
      if (needReadme) {
        await client.writeFile(team, { parentId: folderId, path: 'LEIA-ME.md', content: buildReadmeMarkdown() });
        set.readmeWrittenAt = new Date();
      }
      for (const day of days) {
        const content = await buildDayMarkdown({ team, dayKey: day });
        await client.writeFile(team, { parentId: conversationsFolderId, path: `conversas/${day}.md`, content });
      }
      // O que o robô fez nas mensagens muda o contexto: vai junto.
      if (days.length || needContext) {
        await writeContextFile(team, folderId, now);
        set.contextWrittenAt = new Date();
      }
      await DriveLink.updateOne({ _id: link._id }, { $set: set });
      return { days };
    } catch (err) {
      return recordFailure(link, err);
    }
  });
}

function writeContext({ now = new Date() } = {}) {
  return exclusive(async () => {
    const found = await activeLink();
    if (found.skipped) return found;
    const { config, link } = found;
    try {
      const { folderId } = await client.ensureFolders(config.team);
      await writeContextFile(config.team, folderId, now);
      await DriveLink.updateOne(
        { _id: link._id },
        { $set: { contextWrittenAt: new Date(), lastSentAt: new Date(), lastError: '', lastErrorAt: null, failures: 0 } }
      );
      return { written: true };
    } catch (err) {
      return recordFailure(link, err);
    }
  });
}

module.exports = { runRound, writeContext, changedDays };
