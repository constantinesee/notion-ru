'use strict';
// Checks translated batches against the English source.
// Usage: node tools/validate.js 007          -> checks work/out/007.json against work/in/007.json
//        node tools/validate.js --all        -> checks every batch present in work/out
// Exit code 0 = no errors. Errors must be fixed; warnings are worth a look.
const fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..', 'work');

// --- minimal ICU MessageFormat parser: returns {args:Set, plurals:[{arg,type,keys}], tags:[names]} or throws
function parseIcu(msg) {
  const args = new Set(), plurals = [], tags = [];
  let i = 0;
  function text(depth, inPlural) {
    while (i < msg.length) {
      const c = msg[i];
      if (c === "'") {
        if (msg[i + 1] === "'") { i += 2; continue; }
        if (msg[i + 1] === '{' || msg[i + 1] === '}' || (inPlural && msg[i + 1] === '#')) {
          const j = msg.indexOf("'", i + 2);
          i = j < 0 ? msg.length : j + 1; continue;
        }
        i++; continue;
      }
      if (c === '{') { arg(); continue; }
      if (c === '}') { if (depth === 0) throw new Error('unexpected } at ' + i); return; }
      if (c === '<') {
        const m = /^<\/?([A-Za-z][\w-]*)\s*\/?>/.exec(msg.slice(i, i + 60));
        if (m) { tags.push((msg[i + 1] === '/' ? '/' : '') + m[1]); i += m[0].length; continue; }
      }
      i++;
    }
    if (depth > 0) throw new Error('missing }');
  }
  function ws() { while (/\s/.test(msg[i] || '')) i++; }
  function arg() {
    i++; ws();
    const st = i; while (i < msg.length && /[^\s,{}]/.test(msg[i])) i++;
    const name = msg.slice(st, i);
    if (!name) throw new Error('empty argument at ' + st);
    args.add(name); ws();
    if (msg[i] === '}') { i++; return; }
    if (msg[i] !== ',') throw new Error('bad argument {' + name + ' at ' + i);
    i++; ws();
    const ts = i; while (i < msg.length && /[a-zA-Z]/.test(msg[i])) i++;
    const type = msg.slice(ts, i); ws();
    if (type === 'plural' || type === 'select' || type === 'selectordinal') {
      if (msg[i] !== ',') throw new Error('expected , after ' + type);
      i++; ws();
      const keys = [];
      for (;;) {
        ws();
        if (msg[i] === '}') { i++; break; }
        if (i >= msg.length) throw new Error('unterminated ' + type);
        const ks = i; while (i < msg.length && /[^\s{}]/.test(msg[i])) i++;
        const key = msg.slice(ks, i); ws();
        if (key === 'offset:') { continue; }
        if (/^offset:\d+$/.test(key)) continue;
        if (msg[i] !== '{') throw new Error('expected { after option "' + key + '" in ' + type);
        i++; text(1, type !== 'select'); i++;
        keys.push(key);
      }
      if (!keys.includes('other')) throw new Error(type + ' for {' + name + '} has no "other" option');
      plurals.push({ arg: name, type, keys });
    } else {
      // number/date/time with optional style: skip to matching }
      let d = 1;
      while (i < msg.length && d > 0) { if (msg[i] === '{') d++; else if (msg[i] === '}') d--; i++; }
      if (d > 0) throw new Error('unterminated {' + name);
    }
  }
  text(0, false);
  return { args, plurals, tags };
}

const RU_PLURAL = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
function check(id, en, ru) {
  const errs = [], warns = [];
  if (typeof ru !== 'string') return { errs: ['value is not a string'], warns };
  if (!ru.trim() && en.trim()) return { errs: ['empty translation'], warns };
  let E, R;
  try { E = parseIcu(en); } catch (e) { return { errs, warns }; } // source itself is odd: skip
  try { R = parseIcu(ru); } catch (e) { return { errs: ['ICU syntax: ' + e.message], warns }; }
  const miss = [...E.args].filter(a => !R.args.has(a)), extra = [...R.args].filter(a => !E.args.has(a));
  if (extra.length) errs.push('unknown variables: ' + extra.join(', '));
  if (miss.length) errs.push('missing variables: ' + miss.join(', '));
  const cnt = a => { const m = {}; for (const t of a) m[t] = (m[t] || 0) + 1; return m; };
  const et = cnt(E.tags), rt = cnt(R.tags);
  // Russian has more plural branches, so tags inside them repeat more often: with plurals compare
  // only which tags are used and that each one is closed; without plurals compare exact counts.
  const hasPlural = R.plurals.some(p => p.type !== 'select') || E.plurals.some(p => p.type !== 'select');
  for (const t of new Set([...Object.keys(et), ...Object.keys(rt)])) {
    const a = et[t] || 0, b = rt[t] || 0;
    if (hasPlural ? (!a !== !b) : a !== b) errs.push('tag <' + t + '> count differs: en ' + a + ', ru ' + b);
    if (hasPlural && t[0] !== '/' && (et['/' + t] || 0) === a && (rt['/' + t] || 0) !== b) errs.push('tag <' + t + '> is not closed properly');
  }
  for (const p of R.plurals) {
    const src = E.plurals.find(x => x.arg === p.arg && x.type === p.type);
    if (p.type === 'select') {
      if (src) { const a = [...src.keys].sort().join('|'), b = [...p.keys].sort().join('|'); if (a !== b) errs.push('select {' + p.arg + '} options changed: ' + a + ' -> ' + b); }
    } else {
      const bad = p.keys.filter(k => !RU_PLURAL.has(k) && !/^=\d+$/.test(k));
      if (bad.length) errs.push('invalid plural keys: ' + bad.join(', '));
      if (p.type === 'plural' && p.keys.includes('one') && !(p.keys.includes('few') && p.keys.includes('many')))
        warns.push('plural {' + p.arg + '} should have one/few/many/other for Russian');
    }
  }
  if (ru === en && /[A-Za-z]{4,}/.test(en.replace(/\{[^}]*\}|<[^>]*>|https?:\S+/g, '')) && !/^(Notion|[A-Z0-9 _.\-+/]+)$/.test(en.trim()))
    warns.push('identical to English');
  if (/[A-Za-z]{3,}\s+[A-Za-z]{3,}\s+[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(ru.replace(/\{[^}]*\}|<[^>]*>|https?:\S+/g, '')) && !/keywords?$/i.test(id) && ru !== en)
    warns.push('long English fragment left');
  return { errs, warns };
}

function run(name, quiet) {
  const inF = path.join(W, 'in', name + '.json'), outF = path.join(W, 'out', name + '.json');
  if (!fs.existsSync(outF)) { console.log(name + ': NO OUTPUT FILE ' + outF); return { e: 1, w: 0, n: 0 }; }
  let ru;
  try { ru = JSON.parse(fs.readFileSync(outF, 'utf8')); } catch (e) { console.log(name + ': INVALID JSON: ' + e.message); return { e: 1, w: 0, n: 0 }; }
  let en;
  if (fs.existsSync(inF)) en = JSON.parse(fs.readFileSync(inF, 'utf8'));
  else {
    const all = JSON.parse(fs.readFileSync(path.join(W, 'en.json'), 'utf8')).messages;
    en = {}; for (const k of Object.keys(ru)) if (k in all) en[k] = all[k];
  }
  let e = 0, w = 0;
  const missing = Object.keys(en).filter(k => !(k in ru)), extra = Object.keys(ru).filter(k => !(k in en));
  if (missing.length) { e += missing.length; console.log(name + ': ERROR ' + missing.length + ' keys missing, e.g. ' + missing.slice(0, 5).join(', ')); }
  if (extra.length) { e += extra.length; console.log(name + ': ERROR ' + extra.length + ' unknown keys, e.g. ' + extra.slice(0, 5).join(', ')); }
  for (const k of Object.keys(en)) {
    if (!(k in ru)) continue;
    const r = check(k, en[k], ru[k]);
    for (const m of r.errs) { e++; console.log(name + ': ERROR ' + k + ' -> ' + m); }
    for (const m of r.warns) { w++; if (!quiet) console.log(name + ': warn  ' + k + ' -> ' + m); }
  }
  console.log(name + ': ' + Object.keys(en).length + ' strings, ' + e + ' errors, ' + w + ' warnings');
  return { e, w, n: Object.keys(en).length };
}

if (require.main === module) {
  const a = process.argv[2];
  if (!a) { console.log('usage: node tools/validate.js <batch>|--all [--quiet]'); process.exit(64); }
  const quiet = process.argv.includes('--quiet');
  let tot = { e: 0, w: 0, n: 0 };
  const names = a === '--all' ? fs.readdirSync(path.join(W, 'out')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')).sort() : [a];
  for (const n of names) { const r = run(n, quiet); tot.e += r.e; tot.w += r.w; tot.n += r.n; }
  if (names.length > 1) console.log('TOTAL: ' + names.length + ' batches, ' + tot.n + ' strings, ' + tot.e + ' errors, ' + tot.w + ' warnings');
  process.exit(tot.e ? 1 : 0);
}
module.exports = { parseIcu, check };
