const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// Saída de Doces e Atualizações (enxugar-modulos): exportar para arquivo,
// apagar do banco e conferir. Tudo lê e grava direto nas coleções, sem modelo:
// os modelos já saíram do código, e os registros antigos continuam no banco
// até o dono rodar o comando (src/limparModulos.js).
//
// As simulações do Financeiro ficam no banco (decisão do usuário): só são
// contadas, para a conferência mostrar que não foram tocadas.

const { EJSON } = mongoose.mongo.BSON;

const COLLECTIONS = { doces: 'candyentries', atualizacoes: 'updaterequests' };
const SIMULATIONS = 'financesimulations';
const MAX_EXPORT_AGE_MS = 24 * 60 * 60 * 1000;
const FILE_PREFIX = 'modulos-';

async function collectModules(db) {
  const data = {};
  for (const [key, name] of Object.entries(COLLECTIONS)) {
    data[key] = await db.collection(name).find({}).sort({ _id: 1 }).toArray();
  }
  return data;
}

async function countModules(db) {
  const counts = {};
  for (const [key, name] of Object.entries(COLLECTIONS)) {
    counts[key] = await db.collection(name).countDocuments();
  }
  counts.simulacoes = await db.collection(SIMULATIONS).countDocuments();
  return counts;
}

function buildExport({ banco, now, data }) {
  const contagens = {};
  for (const key of Object.keys(COLLECTIONS)) contagens[key] = (data[key] || []).length;
  return { banco, criadoEm: new Date(now), contagens, doces: data.doces || [], atualizacoes: data.atualizacoes || [] };
}

// ---------- Planilha (CSV com ";" para abrir direto no Excel em português) ----------

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows, columns) {
  const lines = [columns.map((c) => csvCell(c.header)).join(';')];
  for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(';'));
  return lines.join('\r\n');
}

function brDate(date) {
  if (!date) return '';
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(date));
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
}

function brDay(dayKey) {
  if (!dayKey) return '';
  const [y, m, d] = String(dayKey).split('-');
  return `${d}/${m}/${y}`;
}

const STATUS_LABELS = { todo: 'A fazer', in_progress: 'Fazendo', done: 'Feito' };

function docesCsv(docs, names) {
  const nameOf = (id) => names.get(String(id)) || (id ? String(id) : '');
  return toCsv(docs, [
    { header: 'Dia', value: (d) => brDay(d.day) },
    { header: 'Pessoa', value: (d) => nameOf(d.user) },
    { header: 'Segundos', value: (d) => String((d.durationMs || 0) / 1000).replace('.', ',') },
    { header: 'Criado em', value: (d) => brDate(d.createdAt) },
  ]);
}

function atualizacoesCsv(docs, names) {
  const nameOf = (id) => names.get(String(id)) || (id ? String(id) : '');
  return toCsv(docs, [
    { header: 'Título', value: (d) => d.title },
    { header: 'Descrição', value: (d) => d.description },
    { header: 'Estado', value: (d) => STATUS_LABELS[d.status] || d.status },
    { header: 'Quem pediu', value: (d) => nameOf(d.creator) },
    { header: 'Criado em', value: (d) => brDate(d.createdAt) },
    { header: 'Anotações', value: (d) => (d.notes || []).map((n) => `${nameOf(n.author)}: ${n.text}`).join('\n') },
  ]);
}

// ---------- Arquivos em backups/ ----------

function stampOf(date) {
  return new Date(date).toISOString().replace(/[:.]/g, '-');
}

async function userNames(db, exp) {
  const ids = [
    ...exp.doces.map((d) => d.user),
    ...exp.atualizacoes.flatMap((d) => [d.creator, ...(d.notes || []).map((n) => n.author)]),
  ].filter(Boolean);
  if (ids.length === 0) return new Map();
  const users = await db.collection('users').find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray();
  return new Map(users.map((u) => [String(u._id), u.name]));
}

// Grava a cópia fiel (EJSON: volta com os mesmos tipos) e uma planilha por
// módulo. Devolve os caminhos dos arquivos.
async function writeExport(db, dir, exp) {
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, `${FILE_PREFIX}${exp.banco}-${stampOf(exp.criadoEm)}`);
  const names = await userNames(db, exp);
  const json = `${base}.json`;
  fs.writeFileSync(json, EJSON.stringify(exp, null, 2, { relaxed: false }));
  const doces = `${base}-doces.csv`;
  // BOM: o Excel só lê acentos de CSV em UTF-8 com ele.
  fs.writeFileSync(doces, `\uFEFF${docesCsv(exp.doces, names)}`);
  const atualizacoes = `${base}-atualizacoes.csv`;
  fs.writeFileSync(atualizacoes, `\uFEFF${atualizacoesCsv(exp.atualizacoes, names)}`);
  return [json, doces, atualizacoes];
}

function readExport(file) {
  // relaxed na leitura: números voltam como número do JS; ObjectId e datas, com o tipo.
  return EJSON.parse(fs.readFileSync(file, 'utf8'), { relaxed: true });
}

// A cópia mais recente deste banco em dir (o nome do arquivo leva a data em
// ISO, então a ordem alfabética é a do tempo), ou null.
function findLatestExport(dir, banco) {
  if (!fs.existsSync(dir)) return null;
  const prefix = `${FILE_PREFIX}${banco}-`;
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.json') && /^\d{4}-/.test(f.slice(prefix.length)))
    .sort();
  return files.length ? path.join(dir, files[files.length - 1]) : null;
}

// ---------- A trava do apagar ----------

// Só deixa apagar com uma cópia recente (24 horas), do mesmo banco, com as
// mesmas contagens e com todo registro do banco dentro dela.
function checkExport(exp, { banco, now, current, maxAgeMs = MAX_EXPORT_AGE_MS }) {
  if (!exp) return { ok: false, problems: ['Nenhuma cópia encontrada: rode "exportar" antes.'] };
  const problems = [];
  if (exp.banco !== banco) problems.push(`A cópia é do banco "${exp.banco}", não de "${banco}".`);
  const age = new Date(now) - new Date(exp.criadoEm);
  if (!(age >= 0 && age <= maxAgeMs)) problems.push('A cópia tem mais de 24 horas (ou data inválida): rode "exportar" de novo.');
  for (const key of Object.keys(COLLECTIONS)) {
    const inFile = (exp[key] || []).length;
    const inDb = (current[key] || []).length;
    if (inFile !== inDb) problems.push(`${key}: ${inFile} na cópia, ${inDb} no banco.`);
    const ids = new Set((exp[key] || []).map((d) => String(d._id)));
    const missing = (current[key] || []).filter((d) => !ids.has(String(d._id)));
    if (missing.length) problems.push(`${key}: fora da cópia: ${missing.map((d) => String(d._id)).join(', ')}.`);
  }
  return { ok: problems.length === 0, problems };
}

// Apaga só os registros que estão na cópia.
async function deleteExported(db, exp) {
  const removed = {};
  for (const [key, name] of Object.entries(COLLECTIONS)) {
    const ids = (exp[key] || []).map((d) => d._id);
    removed[key] = ids.length ? (await db.collection(name).deleteMany({ _id: { $in: ids } })).deletedCount : 0;
  }
  return removed;
}

module.exports = {
  COLLECTIONS,
  collectModules,
  countModules,
  buildExport,
  toCsv,
  docesCsv,
  atualizacoesCsv,
  writeExport,
  readExport,
  findLatestExport,
  checkExport,
  deleteExported,
};
