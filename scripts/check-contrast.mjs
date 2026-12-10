#!/usr/bin/env node
// WCAG 2.x contrast audit for the garden palette.
// Reads the real token values from style.css (light :root and [data-theme="dark"]),
// so this report can never drift from the shipped CSS.
// Usage: node scripts/check-contrast.mjs   (exits 1 if any pair fails)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../style.css', import.meta.url)), 'utf8');

function readBlock(selector) {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`Missing ${selector} block in style.css`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  const tokens = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{6})\b/gi)) tokens[name] = value;
  return tokens;
}

const light = readBlock(':root {');
const dark = { ...light, ...readBlock('[data-theme="dark"] {') };

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground token, background token, minimum, what it is]
const TEXT = 4.5;   // WCAG 1.4.3 normal text
const UI = 3;       // WCAG 1.4.11 / 2.4.13 non-text (focus rings, borders)
const petals = ['blush', 'butter', 'sage', 'lavender'];
const surfaces = ['bg', 'surface', 'hero-bg-1', 'hero-bg-2'];

const checks = [
  ...surfaces.flatMap((bg) => [
    ['text', bg, TEXT, 'Body / heading text'],
    ['text-dim', bg, TEXT, 'Muted text'],
    ['accent', bg, TEXT, 'Accent text & links'],
  ]),
  ['control-accent-text', 'accent', TEXT, 'Primary button label'],
  ['accent', 'accent-bg', TEXT, 'Accent text on accent pill'],
  ...petals.flatMap((p) => [
    ['on-petal', p, TEXT, `Text on ${p} petal fill`],
    ['text-dim', p, TEXT, `Muted text on ${p} petal fill`],
  ]),
  ...[...surfaces, ...petals, 'accent-bg'].map((bg) => ['focus', bg, UI, `Focus ring on ${bg}`]),
  ...surfaces.map((bg) => ['border-strong', bg, UI, `Ghost button outline on ${bg}`]),
];

let failures = 0;
for (const [label, tokens] of [['LIGHT', light], ['DARK (moonlit)', dark]]) {
  console.log(`\n${label}`);
  console.log(`${'Pair'.padEnd(36)} ${'FG'.padEnd(8)} ${'BG'.padEnd(8)} ${'Ratio'.padStart(6)}  Need  Result`);
  for (const [fg, bg, min, what] of checks) {
    const a = tokens[fg];
    const b = tokens[bg];
    if (!a || !b) throw new Error(`Token missing: --${fg} or --${bg}`);
    const r = ratio(a, b);
    const ok = r >= min;
    if (!ok) failures++;
    console.log(`${what.padEnd(36)} ${a.padEnd(8)} ${b.padEnd(8)} ${r.toFixed(2).padStart(6)}  ${String(min).padEnd(4)}  ${ok ? 'PASS' : 'FAIL'}`);
  }
}
console.log(failures ? `\n${failures} pair(s) FAIL` : '\nAll pairs pass WCAG AA.');
process.exit(failures ? 1 : 0);
