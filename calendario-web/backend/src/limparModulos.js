const path = require('path');
const mongoose = require('mongoose');
const {
  collectModules,
  countModules,
  buildExport,
  writeExport,
  readExport,
  findLatestExport,
  checkExport,
  deleteExported,
} = require('./services/moduleCleanup');

// Comando único da saída de Doces e Atualizações (enxugar-modulos).
// De propósito NÃO lê o .env: o endereço do banco é informado na hora, para
// nunca rodar no banco errado em silêncio.
//
//   node src/limparModulos.js exportar --banco=<endereço>
//   node src/limparModulos.js apagar   --banco=<endereço> [--confirmar]
//   node src/limparModulos.js conferir --banco=<endereço>
//
// "exportar" grava em backups/ a cópia fiel (modulos-<banco>-<data>.json) e
// uma planilha por módulo (.csv), e mostra as contagens.
// "apagar" pega a cópia mais recente deste banco em backups/ e recusa se ela
// tiver mais de 24 horas, se as contagens não baterem com o banco ou se algum
// registro do banco não estiver nela. Sem --confirmar só mostra o que faria;
// com --confirmar apaga só os registros que estão na cópia.
// "conferir" mostra as contagens (Doces e Atualizações devem dar 0; as
// simulações do Financeiro ficam) e termina com erro se sobrou algo.

const BACKUPS = path.join(__dirname, '..', 'backups');

function arg(name) {
  const found = process.argv.find((a) => a.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : null;
}

const command = process.argv[2];
const uri = arg('banco');
const confirmed = process.argv.includes('--confirmar');

function usage() {
  console.log('Uso: node src/limparModulos.js <exportar|apagar|conferir> --banco=<endereço> [--confirmar]');
}

function db() {
  return mongoose.connection.db;
}

async function exportModules() {
  const data = await collectModules(db());
  const exp = buildExport({ banco: mongoose.connection.name, now: new Date(), data });
  const files = await writeExport(db(), BACKUPS, exp);
  console.table(exp.contagens);
  console.log('Cópia gravada em:');
  files.forEach((f) => console.log(`  ${f}`));
}

async function deleteModules() {
  const banco = mongoose.connection.name;
  const file = findLatestExport(BACKUPS, banco);
  const exp = file ? readExport(file) : null;
  const current = await collectModules(db());
  console.log(`Banco: ${banco}. Cópia: ${file || 'nenhuma'}.`);
  console.table({
    doces: { 'na cópia': exp ? exp.doces.length : '-', 'no banco': current.doces.length },
    atualizacoes: { 'na cópia': exp ? exp.atualizacoes.length : '-', 'no banco': current.atualizacoes.length },
  });

  const check = checkExport(exp, { banco, now: new Date(), current });
  if (!check.ok) {
    check.problems.forEach((p) => console.log(`- ${p}`));
    console.log('Nada foi apagado.');
    process.exitCode = 1;
    return;
  }
  if (!confirmed) {
    console.log(
      `${current.doces.length} registro(s) de Doces e ${current.atualizacoes.length} de Atualizações seriam apagados. ` +
        'Nada foi apagado. Rode de novo com --confirmar.'
    );
    return;
  }
  const removed = await deleteExported(db(), exp);
  console.log(`Apagados: ${removed.doces} de Doces e ${removed.atualizacoes} de Atualizações.`);
  await checkModules();
}

async function checkModules() {
  const counts = await countModules(db());
  const ok = counts.doces === 0 && counts.atualizacoes === 0;
  console.log(
    `Conferência (${mongoose.connection.name}): Doces ${counts.doces}, Atualizações ${counts.atualizacoes}, ` +
      `simulações do Financeiro ${counts.simulacoes} (ficam). ${ok ? 'OK' : 'FALTA APAGAR'}`
  );
  if (!ok) process.exitCode = 1;
}

const COMMANDS = { exportar: exportModules, apagar: deleteModules, conferir: checkModules };

async function main() {
  if (!COMMANDS[command] || !uri) {
    usage();
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(uri);
  console.log(`Conectado ao banco: ${mongoose.connection.name}`);
  await COMMANDS[command]();
}

main()
  .catch((err) => {
    console.error('Falha:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
