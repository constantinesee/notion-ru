'use strict';
// Builds ru.json from every valid translated batch in work/out.
// Strings that fail validation are left out (Notion then shows the English original for them).
// Usage: node tools/merge.js
const fs = require('fs'), path = require('path');
const { check } = require('./validate.js');
const ROOT = path.join(__dirname, '..'), W = path.join(ROOT, 'work');
const ru = {}; let dropped = 0, batches = 0;
if (!fs.existsSync(path.join(W, 'en.json'))) { console.log('Нет work/en.json. Сначала выполните: node tools/fetch-en.js'); process.exit(1); }
const enAll = JSON.parse(fs.readFileSync(path.join(W, 'en.json'), 'utf8')).messages;
for (const f of fs.readdirSync(path.join(W, 'out')).filter(n => n.endsWith('.json')).sort()) {
  let tr;
  try { tr = JSON.parse(fs.readFileSync(path.join(W, 'out', f), 'utf8')); } catch (e) { console.log('skip', f, e.message); continue; }
  batches++;
  for (const [k, v] of Object.entries(tr)) {
    // ids Notion has removed, and strings that fail the technical check, are left out
    if (!(k in enAll) || check(k, enAll[k], v).errs.length) { dropped++; continue; }
    ru[k] = v;
  }
}
// Consistency pass: one spelling for terms the batches rendered differently.
const UNIFY = [
  [/Источники данных XL/g, 'XL-источники данных'], [/источники данных XL/g, 'XL-источники данных'],
  [/Базы данных XL/g, 'XL-базы данных'], [/базы данных XL/g, 'XL-базы данных'],
  [/База данных XL/g, 'XL-база данных'], [/база данных XL/g, 'XL-база данных'],
  [/Регулярные задачи/g, 'Сценарии'], [/регулярные задачи/g, 'сценарии'],
];
for (const k of Object.keys(ru)) {
  let v = ru[k];
  for (const [a, b] of UNIFY) v = v.replace(a, b);
  if (v !== ru[k] && !check(k, enAll[k], v).errs.length) ru[k] = v;
}
// Hand-made corrections (tools/overrides.json) win over everything; ids outside the core set are allowed.
let applied = 0;
try {
  const ov = JSON.parse(fs.readFileSync(path.join(__dirname, 'overrides.json'), 'utf8'));
  for (const [k, v] of Object.entries(ov)) {
    if (!(k in enAll)) { console.log('override skipped (unknown id):', k); continue; }
    const r = check(k, enAll[k], v);
    if (r.errs.length) { console.log('override skipped:', k, r.errs[0]); continue; }
    ru[k] = v; applied++;
  }
} catch (e) { if (e.code !== 'ENOENT') console.log('overrides.json:', e.message); }
console.log('overrides applied:', applied);
const sorted =Object.fromEntries(Object.keys(ru).sort().map(k => [k, ru[k]]));
const body = '{\n' + Object.entries(sorted).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n';
JSON.parse(body); // must stay valid JSON
fs.writeFileSync(path.join(ROOT, 'ru.json'), body);
console.log('ru.json:', Object.keys(sorted).length, 'strings from', batches, 'batches;', dropped, 'left in English');
