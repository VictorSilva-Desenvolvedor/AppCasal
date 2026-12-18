const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { collectAlternado, convertAlternado } = require('./services/habitAlternadoMigration');

// Comando único da saída do tipo "vez alternada" (sem-vez-alternada).
// De propósito NÃO lê o .env: o endereço do banco é informado na hora, para
// nunca rodar no banco errado em silêncio.
//
//   node src/migrateAlternado.js copiar    --banco=<endereço>
//   node src/migrateAlternado.js converter --banco=<endereço> [--confirmar]
//
// "copiar" grava em backups/ um arquivo com os hábitos alternados e as
// marcações deles e mostra o resumo. "converter" sem --confirmar só mostra o
// que faria; com --confirmar, troca o tipo para Sincronizado. Opcional:
// --espaco=<team> limita a um espaço do casal.

function arg(name) {
  const found = process.argv.find((a) => a.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : null;
}

const command = process.argv[2];
const uri = arg('banco');
const team = arg('espaco') || undefined;
const confirmed = process.argv.includes('--confirmar');

function usage() {
  console.log('Uso: node src/migrateAlternado.js <copiar|converter> --banco=<endereço> [--espaco=<team>] [--confirmar]');
}

async function copy() {
  const data = await collectAlternado({ team });
  const dir = path.join(__dirname, '..', 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `habitos-alternados-${mongoose.connection.name}-${stamp}.json`);
  fs.writeFileSync(file, JSON.stringify({ banco: mongoose.connection.name, criadoEm: new Date(), ...data }, null, 2));
  console.table(data.summary);
  console.log(`${data.habits.length} hábito(s), ${data.checkins.length} marcação(ões). Cópia em: ${file}`);
}

async function convert() {
  const { summary } = await collectAlternado({ team });
  console.table(summary);
  console.log(`Banco: ${mongoose.connection.name}. ${summary.length} hábito(s) alternado(s) virariam Sincronizado.`);
  if (!confirmed) {
    console.log('Nada foi gravado. Rode de novo com --confirmar para converter.');
    return;
  }
  const changed = await convertAlternado({ team });
  const left = (await collectAlternado({ team })).habits.length;
  console.log(`${changed} hábito(s) convertido(s). Alternados restantes: ${left}.`);
}

async function main() {
  if (!['copiar', 'converter'].includes(command) || !uri) {
    usage();
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(uri);
  console.log(`Conectado ao banco: ${mongoose.connection.name}`);
  if (command === 'copiar') await copy();
  else await convert();
}

main()
  .catch((err) => {
    console.error('Falha:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
