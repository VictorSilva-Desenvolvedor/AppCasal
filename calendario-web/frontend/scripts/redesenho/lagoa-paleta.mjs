#!/usr/bin/env node
// Paleta "Lagoa" (redesenho, opção 3) para os 10 temas de cor × claro/escuro.
//
// O protótipo (docs/tasks/redesenho/opcoes/opcao-3.html) deriva a lagoa da cor
// do tema com `oklch(from var(--p) L c*k h)`. Aqui o mesmo cálculo vira hex
// pronto, gravado em src/styles/tokens.css entre as marcas "lagoa:gerado", e o
// contraste AA é conferido em todas as combinações. Rodar de novo depois de
// mexer numa cor:
//
//   node scripts/redesenho/lagoa-paleta.mjs          (grava e confere)
//   node scripts/redesenho/lagoa-paleta.mjs --check  (só confere)
//
// Sai com código 1 se algum par ficar abaixo do mínimo.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const AQUI = dirname(fileURLToPath(import.meta.url));
const TOKENS = resolve(AQUI, '../../src/styles/tokens.css');

// ---------- cor: sRGB <-> OKLCH ----------
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function rgbToHex(rgb) {
  return `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
}
function rgbToOklch([r, g, b]) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(a, bb), (Math.atan2(bb, a) * 180) / Math.PI];
}
function oklchToRgbRaw(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Fora do sRGB, reduz o croma (como o navegador faz no mapeamento de gama).
function oklch(L, C, H) {
  let c = C;
  for (let i = 0; i < 60; i += 1) {
    const raw = oklchToRgbRaw(L, c, H);
    if (raw.every((v) => v >= -0.0005 && v <= 1.0005)) return rgbToHex(raw.map(gam));
    c *= 0.95;
  }
  return rgbToHex(oklchToRgbRaw(L, 0, H).map(gam));
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Mistura simples em sRGB (para fundos translúcidos sobre a superfície).
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v * (1 - t) + B[i] * t));
}

// ---------- temas (mesmos valores de cor do app) ----------
const TEMAS = {
  indigo: { claro: '#2f3a8f', escuro: '#9aa6f5' },
  rose: { claro: '#db2777', escuro: '#f472b6' },
  blue: { claro: '#2563eb', escuro: '#60a5fa' },
  green: { claro: '#16a34a', escuro: '#4ade80' },
  orange: { claro: '#ea580c', escuro: '#fb923c' },
  red: { claro: '#dc2626', escuro: '#f87171' },
  teal: { claro: '#0d9488', escuro: '#2dd4bf' },
  amber: { claro: '#d97706', escuro: '#fbbf24' },
  miku: { claro: '#0b716c', escuro: '#4dd4cd' },
  'black-green': { escuro: '#39ff6a' },
};

// Miku e Preto & Verde trocam também fundo, cartões e texto (como no app).
const SUPERFICIES = {
  'miku:claro': { creme: '#e2f5f3', cartao: '#f8fdfc', seixo: '#dcedf5', linha: '#bcdcea', tinta: '#001b29', tinta2: '#4d5f8a' },
  'miku:escuro': { creme: '#001b29', cartao: '#0b2740', seixo: '#123350', linha: '#29496b', tinta: '#eaf7f5', tinta2: '#8fb4d6' },
  'black-green:escuro': { creme: '#05080a', cartao: '#0c1512', seixo: '#101d17', linha: '#1f3a2a', tinta: '#d9ffe2', tinta2: '#7fae8c' },
};

// Estados (sucesso, aviso, perigo) e as pessoas não mudam com o tema.
const ESTADOS = {
  claro: {
    success: '#23735b', 'success-bg': '#dcefe6', warning: '#9a4f05', 'warning-bg': '#fbecd2',
    danger: '#b8401f', 'danger-hover': '#9a3418', 'danger-bg': '#fde4da', 'on-danger': '#ffffff',
    accent: '#b8401f', 'accent-2': '#b26d0b',
  },
  escuro: {
    success: '#6fd6ad', 'success-bg': 'rgba(111, 214, 173, 0.16)', warning: '#fbbf24', 'warning-bg': 'rgba(251, 191, 36, 0.16)',
    danger: '#ff8a6e', 'danger-hover': '#ff6f4f', 'danger-bg': 'rgba(255, 138, 110, 0.16)', 'on-danger': '#14171c',
    accent: '#ff8a6e', 'accent-2': '#f4c04e',
  },
};

function paleta(tema, modo) {
  const p = TEMAS[tema][modo];
  const [, c, h] = rgbToOklch(hexToRgb(p));
  const k = (L, f) => oklch(L, c * f, h);
  const escuro = modo === 'escuro';
  const base = escuro
    ? {
        musgo: k(0.3, 0.4),
        musgoTx: k(0.87, 0.45),
        lago: k(0.76, 0.7),
        sobreLago: '#0f1a15',
        vitoria: k(0.76, 0.65),
        broto: k(0.32, 0.28),
        creme: k(0.19, 0.1),
        cartao: k(0.245, 0.12),
        seixo: k(0.31, 0.12),
        linha: k(0.34, 0.1),
        tinta: oklch(0.95, 0.012, h),
        tinta2: oklch(0.79, 0.03, h),
      }
    : {
        musgo: k(0.34, 0.5),
        lago: k(0.46, 0.65),
        sobreLago: '#ffffff',
        vitoria: k(0.8, 0.7),
        broto: k(0.94, 0.2),
        creme: '#f6f2e7',
        cartao: '#fffdf7',
        seixo: '#ebe5d6',
        linha: '#e4ddcb',
        tinta: '#1b2a24',
        tinta2: '#4f5e56',
      };
  if (!escuro) base.musgoTx = base.musgo;
  base.topoTx = oklch(0.97, 0.015, h);
  base.topoMu = k(0.87, 0.28);
  Object.assign(base, SUPERFICIES[`${tema}:${modo}`] || {});

  // Contorno de campo e botão secundário: 3:1 sobre o cartão e o fundo.
  let Lb = escuro ? 0.5 : 0.62;
  let forte = k(Lb, 0.12);
  while (Math.min(contrast(forte, base.cartao), contrast(forte, base.creme)) < 3 && Lb > 0.05 && Lb < 0.95) {
    Lb += escuro ? 0.01 : -0.01;
    forte = k(Lb, 0.12);
  }
  base.forte = forte;

  // Cor de ação: no claro, o próprio musgo (texto branco por cima); no
  // escuro, o lago claro (texto escuro por cima).
  base.primary = escuro ? base.lago : base.musgo;
  base.onPrimary = escuro ? base.sobreLago : '#ffffff';
  base.primaryLight = base.broto;
  return base;
}

function bloco(tema, modo) {
  const t = paleta(tema, modo);
  const e = ESTADOS[modo];
  const linhas = [
    ['color-bg', t.creme],
    ['color-surface', t.cartao],
    ['color-surface-alt', t.seixo],
    ['color-border', t.linha],
    ['color-border-strong', t.forte],
    ['color-text', t.tinta],
    ['color-text-muted', t.tinta2],
    ['color-primary', t.primary],
    ['color-primary-light', t.primaryLight],
    ['color-on-primary', t.onPrimary],
    ...Object.entries(e).map(([n, v]) => [`color-${n}`, v]),
    ['lagoa-musgo', t.musgo],
    ['lagoa-musgo-tx', t.musgoTx],
    ['lagoa-lago', t.lago],
    ['lagoa-sobre-lago', t.sobreLago],
    ['lagoa-vitoria', t.vitoria],
    ['lagoa-broto', t.broto],
    ['lagoa-topo-tx', t.topoTx],
    ['lagoa-topo-mu', t.topoMu],
  ];
  return { t, css: linhas.map(([n, v]) => `  --${n}: ${v};`).join('\n') };
}

function seletor(tema, modo) {
  if (tema === 'black-green') return "[data-color-theme='black-green'],\n[data-theme='dark'][data-color-theme='black-green']";
  if (tema === 'indigo') {
    return modo === 'claro' ? ":root,\n[data-color-theme='indigo']" : "[data-theme='dark'],\n[data-theme='dark'][data-color-theme='indigo']";
  }
  return modo === 'claro' ? `[data-color-theme='${tema}']` : `[data-theme='dark'][data-color-theme='${tema}']`;
}

// ---------- conferência de contraste ----------
const falhas = [];
const relatorio = [];
function conferir(rotulo, a, b, min) {
  const r = contrast(a, b);
  relatorio.push(`${rotulo.padEnd(48)} ${r.toFixed(2).padStart(5)} ${r >= min ? 'ok' : `FALHA (min ${min})`}`);
  if (r < min) falhas.push(`${rotulo}: ${r.toFixed(2)} < ${min}`);
}

const partes = [];
for (const tema of Object.keys(TEMAS)) {
  for (const modo of ['claro', 'escuro']) {
    if (!TEMAS[tema][modo]) continue;
    const { t, css } = bloco(tema, modo);
    const e = ESTADOS[modo];
    const n = `${tema}/${modo}`;
    partes.push(`/* ${tema} · ${modo} */\n${seletor(tema, modo)} {\n${css}\n}`);
    for (const [fundo, nome] of [[t.creme, 'fundo'], [t.cartao, 'cartão'], [t.seixo, 'seixo']]) {
      conferir(`${n} texto sobre ${nome}`, t.tinta, fundo, 4.5);
      conferir(`${n} texto suave sobre ${nome}`, t.tinta2, fundo, 4.5);
      conferir(`${n} ação (primary) sobre ${nome}`, t.primary, fundo, 4.5);
      conferir(`${n} título (musgo-tx) sobre ${nome}`, t.musgoTx, fundo, 4.5);
    }
    conferir(`${n} ação sobre broto`, t.primary, t.broto, 4.5);
    conferir(`${n} musgo-tx sobre broto`, t.musgoTx, t.broto, 4.5);
    conferir(`${n} texto sobre broto`, t.tinta, t.broto, 4.5);
    conferir(`${n} texto sobre botão cheio`, t.onPrimary, t.primary, 4.5);
    conferir(`${n} texto do topo sobre musgo`, t.topoTx, t.musgo, 4.5);
    conferir(`${n} texto suave do topo sobre musgo`, t.topoMu, t.musgo, 4.5);
    conferir(`${n} feito (sobre-lago) sobre lago`, t.sobreLago, t.lago, 4.5);
    conferir(`${n} lago (hora) sobre broto`, t.lago, t.broto, 4.5);
    conferir(`${n} lago (marca) sobre cartão`, t.lago, t.cartao, 3);
    conferir(`${n} vitória-régia sobre musgo`, t.vitoria, t.musgo, 3);
    conferir(`${n} musgo sobre vitória-régia (botão enviar)`, t.musgo, t.vitoria, 4.5);
    // Lateral da web (22/12/2026): a margem da lagoa no musgo. Item em
    // repouso/hover (véu branco de 10%) e contorno do "Sair".
    conferir(`${n} lateral: texto sobre musgo com véu (hover)`, t.topoTx, mix(t.musgo, '#ffffff', 0.1), 4.5);
    conferir(`${n} lateral: texto suave sobre musgo com véu`, t.topoMu, mix(t.musgo, '#ffffff', 0.1), 4.5);
    conferir(`${n} lateral: vitória-régia (foco) sobre musgo com véu`, t.vitoria, mix(t.musgo, '#ffffff', 0.1), 3);
    conferir(`${n} contorno de campo sobre cartão`, t.forte, t.cartao, 3);
    conferir(`${n} contorno de campo sobre fundo`, t.forte, t.creme, 3);
    const sobre = (cor) => (cor.startsWith('rgba') ? mix(t.cartao, '#' + 'ffffff', 0) : cor);
    for (const nome of ['success', 'warning', 'danger']) {
      conferir(`${n} ${nome} sobre cartão`, e[nome], t.cartao, 4.5);
      if (!e[`${nome}-bg`].startsWith('rgba')) conferir(`${n} texto sobre ${nome}-bg`, t.tinta, sobre(e[`${nome}-bg`]), 4.5);
    }
    conferir(`${n} danger sobre fundo`, e.danger, t.creme, 4.5);
    conferir(`${n} texto sobre botão perigo`, e['on-danger'], e.danger, 4.5);
  }
}

const gerado = `/* === lagoa:gerado por scripts/redesenho/lagoa-paleta.mjs — não editar à mão === */\n${partes.join('\n\n')}\n/* === lagoa:fim === */`;

const soConferir = process.argv.includes('--check');
if (!soConferir) {
  const atual = readFileSync(TOKENS, 'utf8');
  const re = /\/\* === lagoa:gerado[\s\S]*?\/\* === lagoa:fim === \*\//;
  if (!re.test(atual)) {
    console.error('tokens.css sem as marcas lagoa:gerado / lagoa:fim');
    process.exit(1);
  }
  writeFileSync(TOKENS, atual.replace(re, gerado));
}

if (process.argv.includes('--verbose')) console.log(relatorio.join('\n'));
console.log(`${relatorio.length} pares conferidos, ${falhas.length} abaixo do mínimo.`);
if (falhas.length) {
  console.log(falhas.join('\n'));
  process.exit(1);
}
