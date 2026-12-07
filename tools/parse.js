// Parses a Notion localeSetup file as DATA (no code execution) into JSON.
// Usage: node parse.js <localeSetup.txt> <out.json>
const fs = require('fs');
let s = fs.readFileSync(process.argv[2], 'utf8').trim();
const pre = 'window.LOCALE_SETUP=', suf = ',window.LOCALE_SETUP_RES();';
if (!s.startsWith(pre) || !s.endsWith(suf)) throw new Error('unexpected wrapper');
s = s.slice(pre.length, -suf.length);

let i = 0;
const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
function str() {
  const q = s[i++]; let out = '', start = i;
  for (;;) {
    const c = s[i];
    if (c === undefined) throw new Error('unterminated string');
    if (c === q) { out += s.slice(start, i); i++; return out; }
    if (c === '\\') {
      out += s.slice(start, i); const e = s[i + 1];
      if (e === 'u') {
        if (s[i + 2] === '{') { const j = s.indexOf('}', i); out += String.fromCodePoint(parseInt(s.slice(i + 3, j), 16)); i = j + 1; }
        else { out += String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16)); i += 6; }
      } else if (e === 'x') { out += String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16)); i += 4; }
      else { out += e in ESC ? ESC[e] : e; i += 2; }
      start = i; continue;
    }
    i++;
  }
}
function value() {
  const c = s[i];
  if (c === '"' || c === "'") return str();
  if (c === '{') return obj();
  if (c === '!') { i += 2; return s[i - 1] === '0'; }
  throw new Error('unexpected value at ' + i + ': ' + JSON.stringify(s.slice(i, i + 60)));
}
function obj() {
  const o = {}; i++;
  if (s[i] === '}') { i++; return o; }
  for (;;) {
    let k;
    if (s[i] === '"' || s[i] === "'") k = str();
    else { const st = i; while (/[\w$]/.test(s[i])) i++; k = s.slice(st, i); }
    if (s[i] !== ':') throw new Error('expected : at ' + i + ': ' + JSON.stringify(s.slice(i - 40, i + 40)));
    i++; o[k] = value();
    if (s[i] === ',') { i++; continue; }
    if (s[i] === '}') { i++; return o; }
    throw new Error('expected , or } at ' + i + ': ' + JSON.stringify(s.slice(i - 40, i + 40)));
  }
}
let o;
try { o = obj(); } catch (e) { console.log('PARSE FAIL', e.message.slice(0, 300)); process.exit(2); }
if (i !== s.length) console.log('WARN trailing', s.length - i);

const ids = Object.keys(o.messages);
let chars = 0, icu = 0, tags = 0, words = 0; const types = {};
for (const k of ids) {
  const v = o.messages[k]; types[typeof v] = (types[typeof v] || 0) + 1;
  if (typeof v !== 'string') continue;
  chars += v.length; words += v.split(/\s+/).length;
  if (/\{[^}]*,\s*(plural|select)/.test(v)) icu++;
  if (/<[a-zA-Z]/.test(v)) tags++;
}
console.log('locale', o.locale, '| messages', ids.length, '| routes', Object.keys(o.routes || {}).length);
console.log('types', JSON.stringify(types), '| chars', chars, '| words', words, '| plural/select', icu, '| with tags', tags);
for (const k of [0, 500, 5000, 12000, 20000, 30000].map(n => ids[n]).filter(Boolean)) console.log(JSON.stringify([k, o.messages[k]]).slice(0, 300));
const top = {};
for (const k of ids) { const p = k.split('.')[0]; top[p] = (top[p] || 0) + 1; }
const sorted = Object.entries(top).sort((a, b) => b[1] - a[1]);
console.log('prefixes', sorted.length, '| top:', sorted.slice(0, 30).map(e => e.join(':')).join(' '));
const emails = ids.filter(k => /email/i.test(k.split('.')[0])).length;
console.log('email-template ids', emails);
fs.writeFileSync(process.argv[3], JSON.stringify(o));
